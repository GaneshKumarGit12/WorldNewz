using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Controllers
{
    [ApiController]
    [Route("api/admin/analytics")]
    [AdminAuthorize]
    public class AdminAnalyticsController : ControllerBase
    {
        private readonly WorldNewsDbContext _db;
        private readonly UserPollsDbContext _userDb;
        private readonly ApiTelemetryService _telemetry;
        private readonly GoogleAnalyticsService _ga;
        private readonly SeoKeywordService _seoKeywords;
        private readonly ArticleLifecycleService _lifecycle;
        private readonly INewsDataIoService _newsDataIo;
        private readonly INewsApiService _newsApiService;

        private static readonly string[] NonIndiaMarkers = { "arkansas", "nhs ", "england's", "maryland", "chicago", "california", "texas", "florida", "nyc", "new york", "london", "uk ", "garbage collector" };

        public AdminAnalyticsController(
            WorldNewsDbContext db,
            UserPollsDbContext userDb,
            ApiTelemetryService telemetry,
            GoogleAnalyticsService ga,
            SeoKeywordService seoKeywords,
            ArticleLifecycleService lifecycle,
            INewsDataIoService newsDataIo,
            INewsApiService newsApiService)
        {
            _db = db;
            _userDb = userDb;
            _telemetry = telemetry;
            _ga = ga;
            _seoKeywords = seoKeywords;
            _lifecycle = lifecycle;
            _newsDataIo = newsDataIo;
            _newsApiService = newsApiService;
        }

        private DateTime GetCutoff(int days) =>
            days <= 1 ? DateTime.UtcNow.AddHours(-24) : DateTime.UtcNow.AddDays(-Math.Clamp(days, 1, 90));

        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview([FromQuery] int days = 7)
        {
            var cutoff = GetCutoff(days);
            var reqs = _telemetry.GetRequestsSince(cutoff);
            var providers = _telemetry.GetProviderSnapshots();

            var totalNewsArticles = await _db.NewsArticles.CountAsync();
            var totalEnriched = await _db.EnrichedArticles.CountAsync();
            var totalSubscribers = await _userDb.NewsletterSubscribers.CountAsync();
            var verifiedSubscribers = await _userDb.NewsletterSubscribers.CountAsync(s => s.IsVerified);
            var totalPolls = await _userDb.PollSubmissions.CountAsync();
            var totalQuizzes = await _userDb.QuizSubmissions.CountAsync();
            var seoKeywordsCount = await _db.SeoKeywords.CountAsync();

            var errorReqs = reqs.Count(r => r.StatusCode >= 400);
            var avgLatency = reqs.Count > 0 ? Math.Round(reqs.Average(r => r.DurationMs), 1) : 0;
            var healthyProviders = providers.Count(p => p.Status == "Healthy");
            var activeProviders = providers.Count(p => p.TotalCalls > 0);

            var dailySeries = reqs
                .GroupBy(r => r.TimestampUtc.ToString("yyyy-MM-dd"))
                .OrderBy(g => g.Key)
                .Select(g => new
                {
                    date = g.Key,
                    requests = g.Count(),
                    errors = g.Count(x => x.StatusCode >= 400),
                    avgLatencyMs = Math.Round(g.Average(x => x.DurationMs), 1)
                })
                .ToList();

            var byCategory = reqs
                .Where(r => !string.IsNullOrWhiteSpace(r.Category))
                .GroupBy(r => r.Category!)
                .OrderByDescending(g => g.Count())
                .Take(12)
                .Select(g => new { category = g.Key, requests = g.Count(), avgLatencyMs = Math.Round(g.Average(x => x.DurationMs), 1) })
                .ToList();

            var ga4 = await _ga.GetGa4ReportAsync(days);
            var gsc = await _ga.GetGscReportAsync(days);

            return Ok(new
            {
                telemetryStartedAtUtc = _telemetry.StartedAtUtc.ToString("o"),
                days,
                kpis = new
                {
                    totalRequests = reqs.Count,
                    errorCount = errorReqs,
                    errorRate = reqs.Count > 0 ? Math.Round((double)errorReqs / reqs.Count * 100, 2) : 0,
                    avgLatencyMs = avgLatency,
                    totalNewsArticles,
                    totalEnriched,
                    totalSubscribers,
                    verifiedSubscribers,
                    totalPolls,
                    totalQuizzes,
                    seoKeywordsCount,
                    healthyProviders,
                    activeProviders
                },
                dailySeries,
                byCategory,
                ga4,
                gsc
            });
        }

        [HttpGet("audience")]
        public async Task<IActionResult> GetAudience([FromQuery] int days = 7)
        {
            var reqs = _telemetry.GetRequestsSince(GetCutoff(days));
            var deviceBreakdown = reqs
                .GroupBy(r => r.DeviceClass)
                .Select(g => new { name = g.Key, value = g.Count() })
                .OrderByDescending(x => x.value)
                .ToList();

            var ga4 = await _ga.GetGa4ReportAsync(days);

            return Ok(new
            {
                telemetryStartedAtUtc = _telemetry.StartedAtUtc.ToString("o"),
                deviceBreakdownFromServer = deviceBreakdown,
                ga4
            });
        }

        [HttpGet("seo")]
        public async Task<IActionResult> GetSeo([FromQuery] int days = 28, [FromQuery] string searchType = "web")
        {
            var gsc = await _ga.GetGscReportAsync(days, searchType);
            var today = DateTime.UtcNow.Date;

            var rawKeywords = await _db.SeoKeywords
                .AsNoTracking()
                .GroupBy(k => k.Category)
                .Select(g => new
                {
                    category = g.Key,
                    lastUpdated = g.Max(x => x.Date),
                    entries = g.Count(),
                    isFreshToday = g.Max(x => x.Date) >= today
                })
                .OrderBy(x => x.category)
                .ToListAsync();

            var keywords = rawKeywords.Select(k =>
            {
                var isEvergreen = SeoKeywordService.IsEvergreenCategory(k.category);
                return new
                {
                    k.category,
                    k.lastUpdated,
                    k.entries,
                    isFreshToday = k.isFreshToday,
                    isEvergreen,
                    status = isEvergreen ? "Evergreen" : (k.isFreshToday ? "Fresh Today" : "Stale")
                };
            }).ToList();

            var enrichedTotal = await _db.EnrichedArticles.CountAsync();
            var missingSummary = await _db.EnrichedArticles.CountAsync(e => string.IsNullOrEmpty(e.Summary));
            var missingImage = await _db.NewsArticles.CountAsync(a => string.IsNullOrEmpty(a.ImageUrl));

            var lifecycle = await _lifecycle.GetLifecycleSummaryAsync();

            return Ok(new
            {
                gsc,
                keywordsCoverage = keywords,
                lifecycle,
                metadataAudit = new
                {
                    enrichedTotal,
                    missingSummary,
                    missingImage,
                    sitemapEndpoints = new[]
                    {
                        new { name = "sitemap.xml", url = "/sitemap.xml", status = "Configured" },
                        new { name = "news-sitemap.xml", url = "/news-sitemap.xml", status = "Configured (48h window)" },
                        new { name = "robots.txt", url = "/robots.txt", status = "Configured (RFC 9309)" },
                        new { name = "llms.txt", url = "/llms.txt", status = "Configured" }
                    }
                }
            });
        }

        [HttpPost("seo/refresh-keywords")]
        public async Task<IActionResult> RefreshSeoKeywords()
        {
            var generated = await _seoKeywords.RefreshAllKeywordsAsync();
            return Ok(new
            {
                success = true,
                generated,
                message = generated > 0
                    ? $"Refreshed {generated} missing or stale SEO keyword categories."
                    : "All dynamic SEO keyword categories are already fresh today."
            });
        }

        [HttpPost("seo/run-lifecycle")]
        public async Task<IActionResult> RunArticleLifecycle([FromQuery] bool dryRun = true, [FromQuery] int backfillBatchSize = 1000)
        {
            var result = await _lifecycle.RunLifecycleAsync(dryRun, backfillBatchSize);
            return Ok(result);
        }

        [HttpGet("social")]
        public async Task<IActionResult> GetSocial([FromQuery] int days = 7)
        {
            var reqs = _telemetry.GetRequestsSince(GetCutoff(days));
            var referrers = reqs
                .GroupBy(r => r.ReferrerHost)
                .Select(g => new { source = g.Key, requests = g.Count() })
                .OrderByDescending(x => x.requests)
                .Take(12)
                .ToList();

            var utcToday = DateTime.UtcNow.Date;
            var fbCountsToday = await _db.FacebookPostLogs
                .AsNoTracking()
                .Where(l => l.Status == "Posted" && l.PostedAtUtc >= utcToday)
                .GroupBy(l => l.PageId)
                .Select(g => new { PageId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.PageId, x => x.Count);

            var fbPagesRaw = await _db.FacebookPageSettings
                .AsNoTracking()
                .ToListAsync();

            var fbPages = fbPagesRaw.Select(p => new
            {
                pageId = p.PageId,
                pageName = p.PageName,
                isActive = p.IsActive,
                lastPostTime = p.LastPostTime,
                assignedCategories = string.IsNullOrWhiteSpace(p.AssignedCategories) ? "*" : p.AssignedCategories,
                maxPostsPerDay = p.MaxPostsPerDay,
                minIntervalMinutes = p.MinIntervalMinutes,
                isLongLivedToken = p.IsLongLivedToken,
                lastError = p.LastError,
                postsToday = fbCountsToday.TryGetValue(p.PageId, out var c) ? c : 0
            }).ToList();

            var fbPostedToday = fbCountsToday.Values.Sum();
            var fbFailedToday = await _db.FacebookPostLogs
                .AsNoTracking()
                .CountAsync(l => l.Status == "Failed" && l.PostedAtUtc >= utcToday);

            // Independent Instagram status & counts (never impacts Facebook)
            var igCountsToday = await _db.InstagramPostLogs
                .AsNoTracking()
                .Where(l => l.Status == "Posted" && l.PostedAtUtc >= utcToday)
                .GroupBy(l => l.IgUserId)
                .Select(g => new { IgUserId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.IgUserId, x => x.Count);

            var igAccountsRaw = await _db.InstagramAccountSettings
                .AsNoTracking()
                .ToListAsync();

            var igAccounts = igAccountsRaw.Select(a => new
            {
                igUserId = a.IgUserId,
                username = a.Username,
                name = a.Name,
                linkedPageId = a.LinkedPageId,
                isActive = a.IsActive,
                lastPostTime = a.LastPostTime,
                assignedCategories = string.IsNullOrWhiteSpace(a.AssignedCategories) ? "*" : a.AssignedCategories,
                maxPostsPerDay = a.MaxPostsPerDay,
                minIntervalMinutes = a.MinIntervalMinutes,
                lastError = a.LastError,
                postsToday = igCountsToday.TryGetValue(a.IgUserId, out var ic) ? ic : 0
            }).ToList();

            var igPostedToday = igCountsToday.Values.Sum();
            var igFailedToday = await _db.InstagramPostLogs
                .AsNoTracking()
                .CountAsync(l => l.Status == "Failed" && l.PostedAtUtc >= utcToday);

            var ga4 = await _ga.GetGa4ReportAsync(days);

            return Ok(new
            {
                telemetryStartedAtUtc = _telemetry.StartedAtUtc.ToString("o"),
                referrers,
                facebookPages = fbPages,
                facebookSummary = new
                {
                    activePages = fbPages.Count(p => p.isActive),
                    totalPages = fbPages.Count,
                    postedToday = fbPostedToday,
                    failedToday = fbFailedToday
                },
                instagramAccounts = igAccounts,
                instagramSummary = new
                {
                    activeAccounts = igAccounts.Count(a => a.isActive),
                    totalAccounts = igAccounts.Count,
                    postedToday = igPostedToday,
                    failedToday = igFailedToday
                },
                ga4
            });
        }

        [HttpGet("pages")]
        public IActionResult GetPages([FromQuery] int days = 7, [FromQuery] string? category = null)
        {
            var reqs = _telemetry.GetRequestsSince(GetCutoff(days));
            if (!string.IsNullOrWhiteSpace(category) && !category.Equals("all", StringComparison.OrdinalIgnoreCase))
            {
                reqs = reqs.Where(r => string.Equals(r.Category, category, StringComparison.OrdinalIgnoreCase)).ToList();
            }

            var pages = reqs
                .GroupBy(r => r.Path)
                .Select(g => new
                {
                    path = g.Key,
                    category = g.FirstOrDefault(x => x.Category != null)?.Category ?? "general",
                    requests = g.Count(),
                    errors = g.Count(x => x.StatusCode >= 400),
                    avgLatencyMs = Math.Round(g.Average(x => x.DurationMs), 1),
                    maxLatencyMs = g.Max(x => x.DurationMs)
                })
                .OrderByDescending(p => p.requests)
                .Take(30)
                .ToList();

            return Ok(new { telemetryStartedAtUtc = _telemetry.StartedAtUtc.ToString("o"), pages });
        }

        [HttpGet("news-api-health")]
        public IActionResult GetNewsApiHealth()
        {
            return Ok(new
            {
                telemetryStartedAtUtc = _telemetry.StartedAtUtc.ToString("o"),
                worldNewzsDataIo = new
                {
                    provider = NewsDataIoService.ProviderName,
                    endpoint = "https://newsdata.io/api/2/news",
                    configured = _newsDataIo.IsConfigured,
                    authMethod = "X-ACCESS-KEY header (NEWSDATA_API_KEY)"
                },
                providers = _telemetry.GetProviderSnapshots()
            });
        }

        [HttpGet("newsdata-io/query")]
        public async Task<IActionResult> QueryWorldNewzsDataIo(
            [FromQuery] string? q = null,
            [FromQuery] string? category = "top",
            [FromQuery] string? country = null,
            [FromQuery] string? language = "en",
            [FromQuery] int size = 5,
            [FromQuery] string? page = null)
        {
            var result = await _newsDataIo.QueryAsync(new NewsDataIoQueryOptions
            {
                Query = q,
                Category = category,
                Country = country,
                Language = string.IsNullOrWhiteSpace(language) ? "en" : language,
                Size = Math.Clamp(size, 1, 10),
                PageCursor = page,
                BypassCache = true
            });

            object? parsedRaw = null;
            if (!string.IsNullOrWhiteSpace(result.RawJson))
            {
                try
                {
                    parsedRaw = System.Text.Json.JsonSerializer.Deserialize<object>(result.RawJson);
                }
                catch
                {
                    parsedRaw = result.RawJson;
                }
            }

            if (!result.Success)
            {
                return StatusCode(result.StatusCode is >= 400 and <= 599 ? result.StatusCode.Value : 502, new
                {
                    success = false,
                    provider = result.Provider,
                    statusCode = result.StatusCode,
                    latencyMs = result.LatencyMs,
                    queryUrl = result.QueryUrl,
                    error = result.ErrorMessage ?? "WorldNewzs Data IO query failed.",
                    rawJson = parsedRaw
                });
            }

            return Ok(new
            {
                success = true,
                provider = result.Provider,
                statusCode = result.StatusCode,
                latencyMs = result.LatencyMs,
                queryUrl = result.QueryUrl,
                totalResults = result.TotalResults,
                nextPage = result.NextPage,
                articles = result.Articles,
                rawJson = parsedRaw
            });
        }

        [HttpPost("newsdata-io/reset")]
        public IActionResult ResetWorldNewzsDataIo()
        {
            _newsDataIo.ResetStatus();
            return Ok(new
            {
                success = true,
                provider = NewsDataIoService.ProviderName,
                message = "WorldNewzs Data IO suspension status has been cleared."
            });
        }

        [HttpPost("providers/reset")]
        public IActionResult ResetProviderSuspension([FromQuery] string provider = "all")
        {
            _newsApiService.ResetProviderSuspension(provider);
            var label = string.IsNullOrWhiteSpace(provider) || provider.Equals("all", StringComparison.OrdinalIgnoreCase)
                ? "All providers"
                : provider;
            return Ok(new
            {
                success = true,
                provider = label,
                message = $"{label} suspension cleared. Next request will retry the provider."
            });
        }

        [HttpGet("content-quality")]
        public async Task<IActionResult> GetContentQuality()
        {
            var newsArticles = await _db.NewsArticles
                .AsNoTracking()
                .Include(a => a.Category)
                .Take(500)
                .ToListAsync();

            var enriched = await _db.EnrichedArticles
                .AsNoTracking()
                .Take(500)
                .ToListAsync();

            var dupTitles = newsArticles
                .GroupBy(a => Regex.Replace((a.Title ?? "").ToLowerInvariant(), @"[^a-z0-9]", ""))
                .Count(g => g.Key.Length > 10 && g.Count() > 1);

            var dupUrls = newsArticles
                .GroupBy(a => (a.Url ?? "").Trim().ToLowerInvariant())
                .Count(g => g.Key.Length > 0 && g.Count() > 1);

            var missingImages = newsArticles.Count(a => string.IsNullOrWhiteSpace(a.ImageUrl));
            var missingDescriptions = newsArticles.Count(a => string.IsNullOrWhiteSpace(a.Description));

            var thinEnriched = enriched.Count(e =>
            {
                var wc = string.IsNullOrWhiteSpace(e.FullContent)
                    ? 0
                    : e.FullContent.Split(new[] { ' ', '\n', '\r', '\t' }, StringSplitOptions.RemoveEmptyEntries).Length;
                return wc < 300;
            });

            var categoryCounts = newsArticles
                .GroupBy(a => a.Category?.Name ?? "Uncategorized")
                .Select(g => new { category = g.Key, count = g.Count() })
                .OrderByDescending(x => x.count)
                .ToList();

            var suspectedMiscategorized = newsArticles
                .Where(a =>
                {
                    var cat = (a.Category?.Name ?? "").ToLowerInvariant();
                    var text = $"{a.Title} {a.Description}".ToLowerInvariant();
                    if (cat.Contains("local"))
                    {
                        return NonIndiaMarkers.Any(m => text.Contains(m));
                    }
                    return false;
                })
                .Take(20)
                .Select(a => new
                {
                    title = a.Title,
                    category = a.Category?.Name ?? "Unknown",
                    url = a.Url,
                    reason = "Contains non-India regional marker inside Local News"
                })
                .ToList();

            return Ok(new
            {
                sampledNewsCount = newsArticles.Count,
                sampledEnrichedCount = enriched.Count,
                duplicateTitleGroups = dupTitles,
                duplicateUrlGroups = dupUrls,
                missingImages,
                missingDescriptions,
                thinEnrichedArticles = thinEnriched,
                categoryCounts,
                suspectedMiscategorized
            });
        }

        [HttpGet("technical-health")]
        public IActionResult GetTechnicalHealth([FromQuery] int days = 7)
        {
            var reqs = _telemetry.GetRequestsSince(GetCutoff(days));
            var failed = reqs
                .Where(r => r.StatusCode >= 400)
                .OrderByDescending(r => r.TimestampUtc)
                .Take(50)
                .Select(r => new
                {
                    timestampUtc = r.TimestampUtc.ToString("o"),
                    r.Method,
                    r.Path,
                    r.StatusCode,
                    r.DurationMs,
                    r.DeviceClass
                })
                .ToList();

            var slow = reqs
                .Where(r => r.DurationMs >= 1000)
                .OrderByDescending(r => r.DurationMs)
                .Take(20)
                .Select(r => new
                {
                    timestampUtc = r.TimestampUtc.ToString("o"),
                    r.Method,
                    r.Path,
                    r.StatusCode,
                    r.DurationMs
                })
                .ToList();

            var proc = Process.GetCurrentProcess();
            return Ok(new
            {
                telemetryStartedAtUtc = _telemetry.StartedAtUtc.ToString("o"),
                uptimeSeconds = Math.Round((DateTime.UtcNow - _telemetry.StartedAtUtc).TotalSeconds, 0),
                workingSetMb = Math.Round(proc.WorkingSet64 / (1024.0 * 1024.0), 1),
                failedRequests = failed,
                slowRequests = slow,
                totalFailed = reqs.Count(r => r.StatusCode >= 400),
                totalSlow = reqs.Count(r => r.DurationMs >= 1000)
            });
        }

        [HttpGet("export")]
        public async Task<IActionResult> ExportReport([FromQuery] string section = "overview", [FromQuery] string format = "csv", [FromQuery] int days = 7)
        {
            var reqs = _telemetry.GetRequestsSince(GetCutoff(days));
            var timestamp = DateTime.UtcNow.ToString("yyyyMMdd-HHmmss");

            if (string.Equals(format, "json", StringComparison.OrdinalIgnoreCase))
            {
                object payload = section.ToLowerInvariant() switch
                {
                    "providers" => _telemetry.GetProviderSnapshots(),
                    "content-quality" => (await GetContentQuality() as OkObjectResult)?.Value ?? new { },
                    _ => reqs.Select(r => new { r.TimestampUtc, r.Method, r.Path, r.StatusCode, r.DurationMs, r.DeviceClass, r.ReferrerHost, r.Category }).ToList()
                };
                var json = System.Text.Json.JsonSerializer.Serialize(payload, new System.Text.Json.JsonSerializerOptions { WriteIndented = true });
                return File(Encoding.UTF8.GetBytes(json), "application/json", $"worldnewzs-{section}-{timestamp}.json");
            }

            var sb = new StringBuilder();
            if (section.Equals("providers", StringComparison.OrdinalIgnoreCase))
            {
                sb.AppendLine("Provider,Status,TotalCalls,SuccessCount,ErrorCount,AvgLatencyMs,LastStatusCode");
                foreach (var p in _telemetry.GetProviderSnapshots())
                {
                    sb.AppendLine($"{CsvEscape(p.Provider)},{CsvEscape(p.Status)},{p.TotalCalls},{p.SuccessCount},{p.ErrorCount},{p.AvgLatencyMs},{p.LastStatusCode}");
                }
            }
            else
            {
                sb.AppendLine("TimestampUtc,Method,Path,StatusCode,DurationMs,DeviceClass,ReferrerHost,Category");
                foreach (var r in reqs)
                {
                    sb.AppendLine($"{r.TimestampUtc:o},{CsvEscape(r.Method)},{CsvEscape(r.Path)},{r.StatusCode},{r.DurationMs},{CsvEscape(r.DeviceClass)},{CsvEscape(r.ReferrerHost)},{CsvEscape(r.Category ?? "")}");
                }
            }

            return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", $"worldnewzs-{section}-{timestamp}.csv");
        }

        private static string CsvEscape(string input)
        {
            if (input.Contains(',') || input.Contains('"') || input.Contains('\n') || input.Contains('\r'))
            {
                return $"\"{input.Replace("\"", "\"\"")}\"";
            }
            return input;
        }
    }
}
