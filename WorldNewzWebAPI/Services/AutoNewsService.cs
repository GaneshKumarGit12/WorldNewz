using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;

namespace WorldNewzWebAPI.Services
{
    public sealed class AutoNewsStatusSnapshot
    {
        public bool IsRunning { get; init; }
        public DateTime? LastRunAtUtc { get; init; }
        public DateTime? NextScheduledRunAtUtc { get; init; }
        public AutoNewsConfig Config { get; init; } = new();
        public int TotalRecords { get; init; }
        public int TotalAccepted { get; init; }
        public int LiveAccepted { get; init; }
        public int DryRunRunsCount { get; init; }
        public int TotalDuplicates { get; init; }
        public int TotalClustered { get; init; }
        public int TotalRejected { get; init; }
        public int TotalErrors { get; init; }
        public AutoNewsRunLog? LastRun { get; init; }
    }

    public sealed class AutoNewsClusterDto
    {
        public string EventClusterKey { get; init; } = string.Empty;
        public string Category { get; init; } = string.Empty;
        public string LeadHeadline { get; init; } = string.Empty;
        public double BestQualityScore { get; init; }
        public int ArticleCount { get; init; }
        public int PublisherCount { get; init; }
        public DateTime LatestProcessedAtUtc { get; init; }
        public List<AutoNewsRecord> Articles { get; init; } = new();
    }

    /// <summary>
    /// Pluggable image fingerprinting abstraction. Default implementation computes canonical URL
    /// hashes and bounded SHA-256 content hashes without native image dependencies.
    /// A decoded-pixel dHash/pHash provider can be plugged in via DI if SkiaSharp/ImageSharp is added later.
    /// </summary>
    public interface IImageHasher
    {
        string NormalizeImageUrl(string? url);
        string ComputeUrlHash(string normalizedUrl);
        Task<string?> TryComputeContentHashAsync(string imageUrl, CancellationToken ct);
    }

    public class ManagedImageHasher : IImageHasher
    {
        private const int MaxImageBytesToHash = 512 * 1024; // 512 KB cap to protect Render 512 MB RAM tier
        private static readonly HashSet<string> ResizeParams = new(StringComparer.OrdinalIgnoreCase)
        {
            "w", "h", "width", "height", "q", "quality", "fit", "crop", "auto", "dpr", "fm",
            "format", "resize", "s", "sig", "utm_source", "utm_medium", "utm_campaign"
        };

        private readonly IHttpClientFactory _httpClientFactory;

        public ManagedImageHasher(IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
        }

        public string NormalizeImageUrl(string? url)
        {
            if (string.IsNullOrWhiteSpace(url)) return string.Empty;
            var trimmed = url.Trim();
            if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri)) return trimmed.ToLowerInvariant();
            if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps) return string.Empty;

            var host = uri.Host.ToLowerInvariant();
            if (host.StartsWith("www.")) host = host.Substring(4);

            // Strip common CDN resize/quality query parameters so identical images hash together
            var query = uri.Query;
            var keptParams = new List<string>();
            if (!string.IsNullOrEmpty(query))
            {
                var pairs = query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries);
                foreach (var pair in pairs)
                {
                    var key = pair.Split('=')[0];
                    if (!ResizeParams.Contains(key))
                    {
                        keptParams.Add(pair);
                    }
                }
                keptParams.Sort(StringComparer.OrdinalIgnoreCase);
            }

            var path = Regex.Replace(uri.AbsolutePath.TrimEnd('/'), @"\._SL\d+_|\._SX\d+_|\._SY\d+_", "", RegexOptions.IgnoreCase);
            var qs = keptParams.Count > 0 ? "?" + string.Join("&", keptParams) : string.Empty;
            return $"{host}{path}{qs}".ToLowerInvariant();
        }

        public string ComputeUrlHash(string normalizedUrl)
        {
            if (string.IsNullOrWhiteSpace(normalizedUrl)) return string.Empty;
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(normalizedUrl));
            return Convert.ToHexString(bytes).ToLowerInvariant();
        }

        public async Task<string?> TryComputeContentHashAsync(string imageUrl, CancellationToken ct)
        {
            if (string.IsNullOrWhiteSpace(imageUrl)) return null;
            if (!Uri.TryCreate(imageUrl, UriKind.Absolute, out var uri)) return null;
            if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps) return null;

            try
            {
                var client = _httpClientFactory.CreateClient("ImageProbe");
                using var req = new HttpRequestMessage(HttpMethod.Get, uri);
                using var resp = await client.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, ct);
                if (!resp.IsSuccessStatusCode) return null;

                var contentType = resp.Content.Headers.ContentType?.MediaType ?? string.Empty;
                if (!contentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase)) return null;

                await using var stream = await resp.Content.ReadAsStreamAsync(ct);
                var buffer = new byte[Math.Min(MaxImageBytesToHash, 16384)];
                using var sha = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
                int totalRead = 0;
                int read;
                while (totalRead < MaxImageBytesToHash && (read = await stream.ReadAsync(buffer.AsMemory(0, Math.Min(buffer.Length, MaxImageBytesToHash - totalRead)), ct)) > 0)
                {
                    sha.AppendData(buffer, 0, read);
                    totalRead += read;
                }

                if (totalRead < 256) return null; // Tiny tracking pixel or broken stub
                return Convert.ToHexString(sha.GetHashAndReset()).ToLowerInvariant();
            }
            catch
            {
                return null;
            }
        }
    }

    /// <summary>
    /// Thread-safe singleton configuration store for AutoNewsService.
    /// Defaults to Enabled=false and DryRunMode=true for safe staged rollout.
    /// </summary>
    public class AutoNewsConfigStore
    {
        private readonly object _lock = new();
        private AutoNewsConfig _config;
        public DateTime? LastRunAtUtc { get; set; }

        public AutoNewsConfigStore(IConfiguration configuration)
        {
            bool ParseBool(string key, bool fallback)
            {
                var raw = configuration[key] ?? Environment.GetEnvironmentVariable(key);
                return bool.TryParse(raw, out var val) ? val : fallback;
            }

            int ParseInt(string key, int fallback, int min, int max)
            {
                var raw = configuration[key] ?? Environment.GetEnvironmentVariable(key);
                return int.TryParse(raw, out var val) ? Math.Clamp(val, min, max) : fallback;
            }

            _config = new AutoNewsConfig
            {
                Enabled = ParseBool("AUTO_NEWS_ENABLED", false),
                DryRunMode = ParseBool("AUTO_NEWS_DRY_RUN", true),
                RefreshIntervalHours = ParseInt("AUTO_NEWS_INTERVAL_HOURS", 6, 1, 48),
                MaxArticlesPerCycle = ParseInt("AUTO_NEWS_MAX_PER_CYCLE", 80, 10, 300),
                MaxArticlesPerCategory = ParseInt("AUTO_NEWS_MAX_PER_CATEGORY", 10, 1, 25),
                MaxArticleAgeDays = ParseInt("AUTO_NEWS_MAX_AGE_DAYS", 14, 1, 90),
                MinQualityScore = ParseInt("AUTO_NEWS_MIN_QUALITY_SCORE", 45, 0, 100),
                MaxImageProbesPerRun = ParseInt("AUTO_NEWS_MAX_IMAGE_PROBES", 20, 0, 60),
                EnableImageByteHashing = ParseBool("AUTO_NEWS_IMAGE_BYTE_HASH", true)
            };

            var countriesEnv = configuration["AUTO_NEWS_COUNTRIES"] ?? Environment.GetEnvironmentVariable("AUTO_NEWS_COUNTRIES");
            if (!string.IsNullOrWhiteSpace(countriesEnv))
            {
                var parsed = countriesEnv.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .Select(c => c.ToLowerInvariant())
                    .Distinct()
                    .ToList();
                if (parsed.Count > 0) _config.Countries = parsed;
            }
        }

        public AutoNewsConfig GetSnapshot()
        {
            lock (_lock)
            {
                return new AutoNewsConfig
                {
                    Enabled = _config.Enabled,
                    DryRunMode = _config.DryRunMode,
                    RefreshIntervalHours = _config.RefreshIntervalHours,
                    MaxArticlesPerCycle = _config.MaxArticlesPerCycle,
                    MaxArticlesPerCategory = _config.MaxArticlesPerCategory,
                    MaxArticleAgeDays = _config.MaxArticleAgeDays,
                    MinQualityScore = _config.MinQualityScore,
                    MaxImageProbesPerRun = _config.MaxImageProbesPerRun,
                    EnableImageByteHashing = _config.EnableImageByteHashing,
                    DuplicateSimilarityThreshold = _config.DuplicateSimilarityThreshold,
                    ClusterSimilarityThreshold = _config.ClusterSimilarityThreshold,
                    RetryCount = _config.RetryCount,
                    Countries = new List<string>(_config.Countries),
                    Categories = new List<string>(_config.Categories)
                };
            }
        }

        public AutoNewsConfig Update(AutoNewsConfig updated)
        {
            lock (_lock)
            {
                _config.Enabled = updated.Enabled;
                _config.DryRunMode = updated.DryRunMode;
                _config.RefreshIntervalHours = Math.Clamp(updated.RefreshIntervalHours, 1, 48);
                _config.MaxArticlesPerCycle = Math.Clamp(updated.MaxArticlesPerCycle, 10, 300);
                _config.MaxArticlesPerCategory = Math.Clamp(updated.MaxArticlesPerCategory, 1, 25);
                _config.MaxArticleAgeDays = Math.Clamp(updated.MaxArticleAgeDays, 1, 90);
                _config.MinQualityScore = Math.Clamp(updated.MinQualityScore, 0, 100);
                _config.MaxImageProbesPerRun = Math.Clamp(updated.MaxImageProbesPerRun, 0, 60);
                _config.EnableImageByteHashing = updated.EnableImageByteHashing;
                _config.DuplicateSimilarityThreshold = Math.Clamp(updated.DuplicateSimilarityThreshold, 0.5, 0.98);
                _config.ClusterSimilarityThreshold = Math.Clamp(updated.ClusterSimilarityThreshold, 0.25, 0.75);
                _config.RetryCount = Math.Clamp(updated.RetryCount, 0, 4);

                if (updated.Countries != null && updated.Countries.Count > 0)
                {
                    _config.Countries = updated.Countries
                        .Where(c => !string.IsNullOrWhiteSpace(c))
                        .Select(c => c.Trim().ToLowerInvariant())
                        .Distinct()
                        .Take(10)
                        .ToList();
                }

                if (updated.Categories != null && updated.Categories.Count > 0)
                {
                    _config.Categories = updated.Categories
                        .Where(c => !string.IsNullOrWhiteSpace(c))
                        .Select(c => c.Trim())
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .Take(20)
                        .ToList();
                }

                return GetSnapshot();
            }
        }
    }

    public interface IAutoNewsService
    {
        bool IsRunInProgress { get; }
        Task<AutoNewsRunLog> RunCollectionCycleAsync(string triggerSource = "Manual", bool? overrideDryRun = null, CancellationToken ct = default);
        Task<AutoNewsStatusSnapshot> GetStatusAsync();
        Task<List<AutoNewsRunLog>> GetRecentRunsAsync(int limit = 20);
        Task<List<AutoNewsRecord>> GetRecordsAsync(string? status = null, string? category = null, string? search = null, int limit = 50);
        Task<List<AutoNewsClusterDto>> GetEventClustersAsync(int hours = 72, int limit = 25);
        Task<(int DeletedRuns, int DeletedRecords)> ClearDryRunHistoryAsync();
        AutoNewsConfig UpdateConfig(AutoNewsConfig config);
    }

    /// <summary>
    /// Modular automated worldwide news collection, validation, quality scoring,
    /// multi-signal deduplication, event clustering, and safe DB synchronization service.
    /// Reuses INewsApiService (inheriting circuit breaker, caching, and WorldNewzs Data IO)
    /// without altering public controllers, NewsCard UI, AdSense, or SEO infrastructure.
    /// </summary>
    public class AutoNewsService : IAutoNewsService
    {
        private static readonly SemaphoreSlim _runLock = new(1, 1);

        private static readonly HashSet<string> StopWords = new(StringComparer.OrdinalIgnoreCase)
        {
            "the", "and", "for", "with", "that", "this", "from", "are", "was", "were", "has", "have",
            "had", "will", "would", "could", "should", "into", "over", "after", "about", "more", "than",
            "its", "their", "your", "our", "his", "her", "new", "says", "said", "out", "now", "how", "why",
            "what", "when", "where", "who", "all", "can", "not", "but", "you", "they", "amid", "as"
        };

        private static readonly HashSet<string> TrustedDomains = new(StringComparer.OrdinalIgnoreCase)
        {
            "bbc.com", "bbc.co.uk", "reuters.com", "apnews.com", "nytimes.com", "bloomberg.com",
            "wsj.com", "theguardian.com", "cnbc.com", "techcrunch.com", "wired.com", "nature.com",
            "washingtonpost.com", "economist.com", "thehindu.com", "indianexpress.com", "ndtv.com",
            "livemint.com", "timesofindia.indiatimes.com", "hindustantimes.com", "forbes.com",
            "scientificamerican.com", "nationalgeographic.com", "cnn.com", "npr.org", "aljazeera.com"
        };

        private static readonly string[] ClickbaitMarkers =
        {
            "you won't believe", "shocking truth", "doctors hate", "click here", "one weird trick",
            "what happens next will", "must watch viral", "guaranteed profit", "get rich quick",
            "secret revealed", "[removed]", "sponsored post", "advertisement"
        };

        private static readonly HashSet<string> TrackingQueryParams = new(StringComparer.OrdinalIgnoreCase)
        {
            "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
            "fbclid", "gclid", "mc_cid", "mc_eid", "ref", "source", "cmpid", "ocid"
        };

        private readonly WorldNewsDbContext _db;
        private readonly INewsApiService _newsApiService;
        private readonly IImageHasher _imageHasher;
        private readonly AutoNewsConfigStore _configStore;
        private readonly ILogger<AutoNewsService> _logger;

        public AutoNewsService(
            WorldNewsDbContext db,
            INewsApiService newsApiService,
            IImageHasher imageHasher,
            AutoNewsConfigStore configStore,
            ILogger<AutoNewsService> logger)
        {
            _db = db;
            _newsApiService = newsApiService;
            _imageHasher = imageHasher;
            _configStore = configStore;
            _logger = logger;
        }

        public bool IsRunInProgress => _runLock.CurrentCount == 0;

        public async Task<(int DeletedRuns, int DeletedRecords)> ClearDryRunHistoryAsync()
        {
            var dryRuns = await _db.AutoNewsRunLogs.Where(r => r.DryRun).ToListAsync();
            if (dryRuns.Count == 0) return (0, 0);

            var dryRunIds = dryRuns.Select(r => r.Id).ToList();
            var dryRecords = await _db.AutoNewsRecords
                .Where(r => r.RunLogId.HasValue && dryRunIds.Contains(r.RunLogId.Value))
                .ToListAsync();

            _db.AutoNewsRecords.RemoveRange(dryRecords);
            _db.AutoNewsRunLogs.RemoveRange(dryRuns);
            await _db.SaveChangesAsync();
            return (dryRuns.Count, dryRecords.Count);
        }

        public AutoNewsConfig UpdateConfig(AutoNewsConfig config) => _configStore.Update(config);

        public async Task<AutoNewsRunLog> RunCollectionCycleAsync(string triggerSource = "Manual", bool? overrideDryRun = null, CancellationToken ct = default)
        {
            if (!await _runLock.WaitAsync(0, ct))
            {
                return new AutoNewsRunLog
                {
                    StartedAtUtc = DateTime.UtcNow,
                    CompletedAtUtc = DateTime.UtcNow,
                    TriggerSource = triggerSource,
                    Status = "Skipped",
                    SummaryMessage = "An AutoNews collection cycle is already running; overlapping execution prevented."
                };
            }

            var sw = Stopwatch.StartNew();
            var config = _configStore.GetSnapshot();
            var dryRun = overrideDryRun ?? config.DryRunMode;
            var errors = new List<string>();

            var runLog = new AutoNewsRunLog
            {
                StartedAtUtc = DateTime.UtcNow,
                TriggerSource = triggerSource,
                DryRun = dryRun,
                Status = "Running",
                SummaryMessage = "Cycle started."
            };

            try
            {
                _db.AutoNewsRunLogs.Add(runLog);
                await _db.SaveChangesAsync(ct);

                // Load recent processed history (last 14 days) into memory for fast dedupe & clustering
                var historyCutoff = DateTime.UtcNow.AddDays(-Math.Max(7, config.MaxArticleAgeDays));
                var recentHistory = await _db.AutoNewsRecords
                    .AsNoTracking()
                    .Where(r => r.ProcessedAtUtc >= historyCutoff)
                    .OrderByDescending(r => r.ProcessedAtUtc)
                    .Take(1000)
                    .ToListAsync(ct);

                var seenUrls = new HashSet<string>(recentHistory.Select(r => r.NormalizedUrl), StringComparer.OrdinalIgnoreCase);
                var seenHeadlines = new HashSet<string>(recentHistory.Where(r => r.NormalizedHeadline.Length > 10).Select(r => r.NormalizedHeadline), StringComparer.OrdinalIgnoreCase);
                var seenImageUrlHashes = new HashSet<string>(recentHistory.Where(r => !string.IsNullOrEmpty(r.ImageUrlHash)).Select(r => r.ImageUrlHash!), StringComparer.OrdinalIgnoreCase);
                var seenImageContentHashes = new HashSet<string>(recentHistory.Where(r => !string.IsNullOrEmpty(r.ImageContentHash)).Select(r => r.ImageContentHash!), StringComparer.OrdinalIgnoreCase);

                // Also seed existing NewsArticles URLs so we never duplicate rows already synced by legacy NewsService
                var existingNewsUrls = await _db.NewsArticles
                    .AsNoTracking()
                    .Where(a => a.Url != null)
                    .OrderByDescending(a => a.CachedAt)
                    .Select(a => a.Url!)
                    .Take(1000)
                    .ToListAsync(ct);
                var existingNormalizedNewsUrls = new HashSet<string>(existingNewsUrls.Select(NormalizeArticleUrl), StringComparer.OrdinalIgnoreCase);

                var categoryEntities = await _db.Categories.AsNoTracking().ToListAsync(ct);
                var defaultCategoryId = categoryEntities.FirstOrDefault()?.Id ?? 1;

                var activePool = recentHistory
                    .Where(r => r.Status is "Accepted" or "Clustered")
                    .ToList();

                var pendingRecords = new List<AutoNewsRecord>();
                var pendingNewsArticles = new List<NewsArticle>();
                int imageProbesUsed = 0;

                // Build smart region/category pairs (limit Local-News to "in" when present to avoid leaking non-India stories)
                var regions = config.Countries.Count > 0 ? config.Countries : new List<string> { "in", "us" };
                var categories = config.Categories.Count > 0 ? config.Categories : new List<string> { "Discover", "Technology", "Business" };

                var targets = new List<(string Country, string Category)>();
                foreach (var cat in categories)
                {
                    if (cat.Equals("Local-News", StringComparison.OrdinalIgnoreCase))
                    {
                        var localCountry = regions.Contains("in") ? "in" : regions[0];
                        targets.Add((localCountry, cat));
                    }
                    else
                    {
                        // Rotate primary region per category to cover worldwide news efficiently within free-tier quotas
                        var country = regions[(targets.Count) % regions.Count];
                        targets.Add((country, cat));
                    }
                }

                runLog.RegionsProcessed = targets.Select(t => t.Country).Distinct(StringComparer.OrdinalIgnoreCase).Count();
                runLog.CategoriesProcessed = targets.Select(t => t.Category).Distinct(StringComparer.OrdinalIgnoreCase).Count();

                foreach (var (country, category) in targets)
                {
                    if (ct.IsCancellationRequested || runLog.AcceptedCount >= config.MaxArticlesPerCycle)
                        break;

                    try
                    {
                        var queryContext = BuildQueryContext(category, country, config.MaxArticlesPerCategory);
                        var fetchResult = await FetchWithRetryAsync(queryContext, config.RetryCount, ct);
                        if (!fetchResult.Success || string.IsNullOrWhiteSpace(fetchResult.Body))
                        {
                            runLog.ErrorCount++;
                            errors.Add($"{country}/{category}: fetch failed (HTTP {fetchResult.StatusCode?.ToString() ?? "N/A"}).");
                            continue;
                        }

                        var rawArticles = ParseArticles(fetchResult.Body);
                        runLog.CollectedCount += rawArticles.Count;

                        foreach (var article in rawArticles)
                        {
                            if (runLog.AcceptedCount >= config.MaxArticlesPerCycle) break;

                            var record = await EvaluateArticleAsync(
                                article,
                                category,
                                country,
                                config,
                                runLog.Id,
                                seenUrls,
                                seenHeadlines,
                                seenImageUrlHashes,
                                seenImageContentHashes,
                                activePool,
                                () => imageProbesUsed < config.MaxImageProbesPerRun && config.EnableImageByteHashing,
                                () => imageProbesUsed++,
                                ct);

                            pendingRecords.Add(record);

                            switch (record.Status)
                            {
                                case "Accepted":
                                    runLog.AcceptedCount++;
                                    seenUrls.Add(record.NormalizedUrl);
                                    if (record.NormalizedHeadline.Length > 10) seenHeadlines.Add(record.NormalizedHeadline);
                                    if (!string.IsNullOrEmpty(record.ImageUrlHash) && !record.ImageIsFallback) seenImageUrlHashes.Add(record.ImageUrlHash);
                                    if (!string.IsNullOrEmpty(record.ImageContentHash)) seenImageContentHashes.Add(record.ImageContentHash);
                                    activePool.Add(record);

                                    if (!dryRun && !existingNormalizedNewsUrls.Contains(record.NormalizedUrl))
                                    {
                                        var catId = ResolveCategoryId(categoryEntities, category, defaultCategoryId);
                                        pendingNewsArticles.Add(new NewsArticle
                                        {
                                            Title = record.Headline,
                                            Description = record.Description,
                                            Url = record.OriginalUrl,
                                            ImageUrl = record.ImageIsFallback ? null : record.ImageUrl,
                                            PublishedAt = record.PublishedAtUtc,
                                            CachedAt = DateTime.UtcNow,
                                            CategoryId = catId
                                        });
                                        existingNormalizedNewsUrls.Add(record.NormalizedUrl);
                                    }
                                    break;

                                case "Duplicate":
                                    runLog.DuplicateCount++;
                                    break;

                                case "Clustered":
                                    runLog.ClusteredCount++;
                                    seenUrls.Add(record.NormalizedUrl);
                                    activePool.Add(record);
                                    break;

                                default:
                                    runLog.RejectedCount++;
                                    break;
                            }
                        }
                    }
                    catch (Exception ex)
                    {
                        runLog.ErrorCount++;
                        errors.Add($"{country}/{category}: {ex.Message}");
                        _logger.LogWarning(ex, "[AutoNewsService] Error processing {Country}/{Category}", country, category);
                    }
                }

                // Atomic save: commit new records & synced NewsArticles together (never corrupting existing articles on error)
                if (pendingRecords.Count > 0)
                {
                    await using var tx = await _db.Database.BeginTransactionAsync(ct);
                    try
                    {
                        _db.AutoNewsRecords.AddRange(pendingRecords);
                        if (!dryRun && pendingNewsArticles.Count > 0)
                        {
                            _db.NewsArticles.AddRange(pendingNewsArticles);
                        }
                        await _db.SaveChangesAsync(ct);
                        await tx.CommitAsync(ct);
                    }
                    catch (Exception txEx)
                    {
                        await tx.RollbackAsync(ct);
                        runLog.ErrorCount++;
                        errors.Add($"Atomic DB sync rolled back: {txEx.Message}");
                        _logger.LogError(txEx, "[AutoNewsService] Transaction rolled back; existing news data untouched.");
                    }
                }

                sw.Stop();
                runLog.CompletedAtUtc = DateTime.UtcNow;
                runLog.DurationMs = sw.ElapsedMilliseconds;
                runLog.Status = runLog.ErrorCount == 0
                    ? "Completed"
                    : (runLog.AcceptedCount > 0 || runLog.CollectedCount > 0) ? "Partial" : "Failed";
                runLog.SummaryMessage =
                    $"{(dryRun ? "[Dry Run] " : "")}Collected {runLog.CollectedCount}, accepted {runLog.AcceptedCount}, " +
                    $"clustered {runLog.ClusteredCount}, duplicates {runLog.DuplicateCount}, rejected {runLog.RejectedCount}, " +
                    $"errors {runLog.ErrorCount} in {runLog.DurationMs} ms.";
                runLog.ErrorDetailsJson = errors.Count > 0 ? JsonSerializer.Serialize(errors.Take(25)) : null;

                _configStore.LastRunAtUtc = runLog.CompletedAtUtc;
                await _db.SaveChangesAsync(CancellationToken.None);
                return runLog;
            }
            catch (Exception ex)
            {
                sw.Stop();
                runLog.CompletedAtUtc = DateTime.UtcNow;
                runLog.DurationMs = sw.ElapsedMilliseconds;
                runLog.Status = "Failed";
                runLog.ErrorCount++;
                runLog.SummaryMessage = $"AutoNews cycle failed: {ex.Message}";
                runLog.ErrorDetailsJson = JsonSerializer.Serialize(new[] { ex.Message });
                try { await _db.SaveChangesAsync(CancellationToken.None); } catch { /* ignore */ }
                _logger.LogError(ex, "[AutoNewsService] Unhandled failure during collection cycle.");
                return runLog;
            }
            finally
            {
                _runLock.Release();
            }
        }

        private async Task<NewsApiFetchResult> FetchWithRetryAsync(NewsQueryContext context, int maxRetries, CancellationToken ct)
        {
            NewsApiFetchResult last = new(false, "", null);
            for (int attempt = 0; attempt <= maxRetries; attempt++)
            {
                last = await _newsApiService.FetchNewsAsync(context);
                if (last.Success) return last;

                // Do not retry non-transient auth/quota errors (handled by INewsApiService circuit breaker)
                if (last.StatusCode is 401 or 402 or 403 or 429) return last;

                if (attempt < maxRetries)
                {
                    await Task.Delay(TimeSpan.FromMilliseconds(400 * (attempt + 1)), ct);
                }
            }
            return last;
        }

        private async Task<AutoNewsRecord> EvaluateArticleAsync(
            Article article,
            string category,
            string country,
            AutoNewsConfig config,
            int runLogId,
            HashSet<string> seenUrls,
            HashSet<string> seenHeadlines,
            HashSet<string> seenImageUrlHashes,
            HashSet<string> seenImageContentHashes,
            List<AutoNewsRecord> activePool,
            Func<bool> canProbeImage,
            Action recordImageProbe,
            CancellationToken ct)
        {
            var rawUrl = (article.Url ?? string.Empty).Trim();
            var normUrl = NormalizeArticleUrl(rawUrl);
            var rawTitle = (article.Title ?? string.Empty).Trim();
            var normHeadline = NormalizeHeadline(rawTitle);
            var tokens = ExtractMeaningfulTokens(normHeadline);
            var tokenSig = string.Join(" ", tokens.OrderBy(t => t));
            var desc = string.IsNullOrWhiteSpace(article.Description) ? null : article.Description.Trim();
            var sourceName = string.IsNullOrWhiteSpace(article.Source?.Name) ? "Unknown Source" : article.Source!.Name!.Trim();
            var sourceDomain = ExtractDomain(rawUrl);
            var pubUtc = article.PublishedAt?.ToUniversalTime();

            var record = new AutoNewsRecord
            {
                OriginalUrl = Truncate(rawUrl, 1024),
                NormalizedUrl = Truncate(normUrl, 1024),
                Headline = Truncate(rawTitle, 500),
                NormalizedHeadline = Truncate(normHeadline, 500),
                HeadlineTokenSignature = Truncate(tokenSig, 600),
                Description = desc,
                Category = category,
                Country = country,
                SourceName = Truncate(sourceName, 200),
                SourceDomain = Truncate(sourceDomain, 200),
                PublishedAtUtc = pubUtc,
                ProcessedAtUtc = DateTime.UtcNow,
                RunLogId = runLogId
            };

            // 1. Structural & content validation (AdSense / Discover / SEO protection)
            var rejection = ValidateArticle(rawUrl, rawTitle, desc, pubUtc, config.MaxArticleAgeDays);
            if (rejection != null)
            {
                record.Status = "Rejected";
                record.RejectionReason = rejection;
                record.QualityScore = 0;
                return record;
            }

            // 2. Exact canonical URL & normalized headline deduplication
            if (seenUrls.Contains(normUrl))
            {
                record.Status = "Duplicate";
                record.DuplicateOfUrl = record.OriginalUrl;
                record.SimilarityScore = 1.0;
                record.RejectionReason = "Exact canonical URL duplicate.";
                return record;
            }

            if (normHeadline.Length > 10 && seenHeadlines.Contains(normHeadline))
            {
                record.Status = "Duplicate";
                record.SimilarityScore = 1.0;
                record.RejectionReason = "Identical normalized headline.";
                return record;
            }

            // 3. Fuzzy headline/content similarity & cross-publisher event clustering
            AutoNewsRecord? bestMatch = null;
            double bestSim = 0;
            var candidateWindowCutoff = DateTime.UtcNow.AddHours(-72);
            foreach (var existing in activePool)
            {
                if (existing.ProcessedAtUtc < candidateWindowCutoff) continue;
                var sim = ComputeSimilarity(tokens, normHeadline, existing.HeadlineTokenSignature, existing.NormalizedHeadline);
                if (sim > bestSim)
                {
                    bestSim = sim;
                    bestMatch = existing;
                }
            }

            if (bestMatch != null && bestSim >= config.DuplicateSimilarityThreshold)
            {
                record.Status = "Duplicate";
                record.DuplicateOfUrl = bestMatch.OriginalUrl;
                record.SimilarityScore = Math.Round(bestSim, 3);
                record.EventClusterKey = bestMatch.EventClusterKey ?? ComputeClusterKey(category, bestMatch.HeadlineTokenSignature);
                record.RejectionReason = $"Near-duplicate coverage (similarity {bestSim:P0}).";
                return record;
            }

            // 4. Image validation, attribution tracking, and duplicate image prevention
            //    Does NOT substitute unrelated stock photos to artificially make cards unique.
            var imgUrl = (article.UrlToImage ?? string.Empty).Trim();
            if (!string.IsNullOrWhiteSpace(imgUrl) && !imgUrl.Equals("null", StringComparison.OrdinalIgnoreCase))
            {
                var normImg = _imageHasher.NormalizeImageUrl(imgUrl);
                var urlHash = _imageHasher.ComputeUrlHash(normImg);
                record.ImageUrl = Truncate(imgUrl, 1024);
                record.NormalizedImageUrl = Truncate(normImg, 1024);
                record.ImageUrlHash = urlHash;

                if (string.IsNullOrEmpty(normImg))
                {
                    record.ImageIsFallback = true;
                    record.ImageAttribution = "Invalid image URL — fallback required";
                }
                else if (seenImageUrlHashes.Contains(urlHash))
                {
                    record.ImageIsFallback = true;
                    record.ImageAttribution = $"Duplicate image URL skipped (original source: {sourceName})";
                }
                else
                {
                    record.ImageAttribution = $"Publisher hotlink ({sourceName}) — attribution required";
                    if (canProbeImage())
                    {
                        recordImageProbe();
                        var contentHash = await _imageHasher.TryComputeContentHashAsync(imgUrl, ct);
                        if (!string.IsNullOrEmpty(contentHash))
                        {
                            record.ImageContentHash = contentHash;
                            if (seenImageContentHashes.Contains(contentHash))
                            {
                                record.ImageIsFallback = true;
                                record.ImageAttribution = $"Duplicate image content hash detected (source: {sourceName})";
                            }
                        }
                    }
                }
            }
            else
            {
                record.ImageIsFallback = true;
                record.ImageAttribution = "No publisher image provided — fallback required";
            }

            // 5. Composite quality score (0-100)
            record.QualityScore = ComputeQualityScore(sourceDomain, pubUtc, rawTitle, desc, !record.ImageIsFallback, sourceName);
            if (record.QualityScore < config.MinQualityScore)
            {
                record.Status = "Rejected";
                record.RejectionReason = $"Quality score {record.QualityScore:0.0} below threshold {config.MinQualityScore}.";
                return record;
            }

            // 6. Event clustering (group related multi-publisher coverage of the same event)
            if (bestMatch != null && bestSim >= config.ClusterSimilarityThreshold)
            {
                var clusterKey = bestMatch.EventClusterKey ?? ComputeClusterKey(category, bestMatch.HeadlineTokenSignature);
                record.EventClusterKey = clusterKey;
                record.DuplicateOfUrl = bestMatch.OriginalUrl;
                record.SimilarityScore = Math.Round(bestSim, 3);
                record.Status = "Clustered";
                record.RejectionReason = $"Grouped into event cluster (similarity {bestSim:P0}).";
                return record;
            }

            record.EventClusterKey = ComputeClusterKey(category, tokenSig);
            record.Status = "Accepted";
            return record;
        }

        public static string? ValidateArticle(string url, string title, string? description, DateTime? publishedAtUtc, int maxAgeDays)
        {
            if (string.IsNullOrWhiteSpace(url) || !Uri.TryCreate(url, UriKind.Absolute, out var uri) ||
                (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
            {
                return "Missing or invalid HTTP(S) article URL.";
            }

            if (string.IsNullOrWhiteSpace(title) || title.Length < 15)
            {
                return "Headline missing or too short (< 15 chars).";
            }

            var lowerTitle = title.ToLowerInvariant();
            if (ClickbaitMarkers.Any(m => lowerTitle.Contains(m)))
            {
                return "Filtered low-quality, removed, or clickbait headline.";
            }

            var letters = title.Where(char.IsLetter).ToList();
            if (letters.Count >= 12)
            {
                var upperRatio = (double)letters.Count(char.IsUpper) / letters.Count;
                if (upperRatio > 0.75) return "Excessive uppercase clickbait formatting.";
            }

            if (!string.IsNullOrWhiteSpace(description))
            {
                var lowerDesc = description.ToLowerInvariant();
                if (lowerDesc.Contains("only available in paid plans") || lowerDesc.Contains("[removed]"))
                {
                    return "Placeholder/unavailable provider description.";
                }
            }
            else
            {
                return "Missing article description (thin content prevention).";
            }

            if (publishedAtUtc.HasValue)
            {
                if (publishedAtUtc.Value > DateTime.UtcNow.AddHours(2))
                    return "Invalid future publication timestamp.";
                if (publishedAtUtc.Value < DateTime.UtcNow.AddDays(-maxAgeDays))
                    return $"Stale article (> {maxAgeDays} days old).";
            }

            return null;
        }

        public static double ComputeQualityScore(string domain, DateTime? pubUtc, string title, string? description, bool hasUniqueImage, string sourceName)
        {
            double score = 0;

            // Source reliability (0-30)
            if (TrustedDomains.Any(td => domain.Equals(td, StringComparison.OrdinalIgnoreCase) || domain.EndsWith("." + td, StringComparison.OrdinalIgnoreCase)))
                score += 30;
            else if (!string.IsNullOrWhiteSpace(domain) && !sourceName.Equals("Unknown Source", StringComparison.OrdinalIgnoreCase))
                score += 18;

            // Freshness (0-30)
            if (pubUtc.HasValue)
            {
                var ageHours = Math.Max(0, (DateTime.UtcNow - pubUtc.Value).TotalHours);
                if (ageHours <= 6) score += 30;
                else if (ageHours <= 24) score += 25;
                else if (ageHours <= 72) score += 18;
                else if (ageHours <= 168) score += 10;
                else score += 4;
            }
            else
            {
                score += 8;
            }

            // Completeness (0-25)
            if (title.Length is >= 35 and <= 115) score += 10;
            else if (title.Length >= 20) score += 6;

            var descLen = description?.Length ?? 0;
            if (descLen >= 120) score += 15;
            else if (descLen >= 60) score += 10;
            else if (descLen >= 25) score += 5;

            // Unique valid publisher image (0-15)
            if (hasUniqueImage) score += 15;

            return Math.Clamp(Math.Round(score, 1), 0, 100);
        }

        public static string NormalizeArticleUrl(string url)
        {
            if (string.IsNullOrWhiteSpace(url)) return string.Empty;
            if (!Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri)) return url.Trim().ToLowerInvariant();

            var host = uri.Host.ToLowerInvariant();
            if (host.StartsWith("www.")) host = host.Substring(4);

            var kept = new List<string>();
            if (!string.IsNullOrEmpty(uri.Query))
            {
                foreach (var pair in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
                {
                    var key = pair.Split('=')[0];
                    if (!TrackingQueryParams.Contains(key))
                        kept.Add(pair);
                }
                kept.Sort(StringComparer.OrdinalIgnoreCase);
            }

            var path = uri.AbsolutePath.TrimEnd('/');
            var qs = kept.Count > 0 ? "?" + string.Join("&", kept) : string.Empty;
            return $"{host}{path}{qs}".ToLowerInvariant();
        }

        public static string NormalizeHeadline(string headline)
        {
            if (string.IsNullOrWhiteSpace(headline)) return string.Empty;
            // Remove trailing " - Publisher" or " | Publisher" suffix
            var cleaned = Regex.Replace(headline, @"\s+[-|—]\s+[^-|—]{2,40}$", "");
            cleaned = Regex.Replace(cleaned.ToLowerInvariant(), @"[^a-z0-9\s]", " ");
            cleaned = Regex.Replace(cleaned, @"\s+", " ").Trim();
            return cleaned;
        }

        public static HashSet<string> ExtractMeaningfulTokens(string normalizedHeadline)
        {
            if (string.IsNullOrWhiteSpace(normalizedHeadline)) return new HashSet<string>();
            return normalizedHeadline
                .Split(' ', StringSplitOptions.RemoveEmptyEntries)
                .Where(t => t.Length > 2 && !StopWords.Contains(t))
                .ToHashSet(StringComparer.OrdinalIgnoreCase);
        }

        public static double ComputeSimilarity(HashSet<string> tokensA, string normA, string signatureB, string normB)
        {
            if (tokensA.Count == 0 || string.IsNullOrWhiteSpace(signatureB)) return 0;
            var tokensB = signatureB.Split(' ', StringSplitOptions.RemoveEmptyEntries).ToHashSet(StringComparer.OrdinalIgnoreCase);
            if (tokensB.Count == 0) return 0;

            int intersect = tokensA.Count(t => tokensB.Contains(t));
            int union = tokensA.Count + tokensB.Count - intersect;
            double jaccard = union > 0 ? (double)intersect / union : 0;

            // Blend with word-bigram Dice coefficient for phrasing sensitivity
            double bigramDice = ComputeWordBigramDice(normA, normB);
            return Math.Max(jaccard, (jaccard * 0.65) + (bigramDice * 0.35));
        }

        private static double ComputeWordBigramDice(string a, string b)
        {
            var wordsA = a.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            var wordsB = b.Split(' ', StringSplitOptions.RemoveEmptyEntries);
            if (wordsA.Length < 2 || wordsB.Length < 2) return 0;

            var bgA = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            for (int i = 0; i < wordsA.Length - 1; i++) bgA.Add($"{wordsA[i]}_{wordsA[i + 1]}");

            var bgB = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            for (int i = 0; i < wordsB.Length - 1; i++) bgB.Add($"{wordsB[i]}_{wordsB[i + 1]}");

            int common = bgA.Count(x => bgB.Contains(x));
            return (2.0 * common) / (bgA.Count + bgB.Count);
        }

        private static string ComputeClusterKey(string category, string tokenSignature)
        {
            var topTokens = tokenSignature
                .Split(' ', StringSplitOptions.RemoveEmptyEntries)
                .Take(5);
            var seed = $"{category.ToLowerInvariant()}:{string.Join("-", topTokens)}";
            var hash = SHA256.HashData(Encoding.UTF8.GetBytes(seed));
            return $"{category.ToLowerInvariant().Replace(' ', '-')}-{Convert.ToHexString(hash).Substring(0, 10).ToLowerInvariant()}";
        }

        private static string ExtractDomain(string url)
        {
            if (!Uri.TryCreate(url, UriKind.Absolute, out var uri)) return string.Empty;
            var host = uri.Host.ToLowerInvariant();
            return host.StartsWith("www.") ? host.Substring(4) : host;
        }

        private static NewsQueryContext BuildQueryContext(string category, string country, int pageSize)
        {
            var norm = category.Trim().ToLowerInvariant();
            var standardCategory = norm switch
            {
                "discover" or "general" => "general",
                "sports" => "sports",
                "business" or "money" => "business",
                "technology" => "technology",
                "entertainment" => "entertainment",
                "science-health" => "science",
                _ => null
            };

            var query = standardCategory == null ? norm switch
            {
                "politics" => "election OR parliament OR senate OR government OR diplomacy",
                "local-news" => "India OR Hyderabad OR Telangana OR Delhi OR Mumbai OR Bengaluru",
                "weather" => "weather OR forecast OR climate",
                "shopping" => "retail OR ecommerce OR consumer",
                "food" => "food OR nutrition OR dining",
                "travel" => "travel OR airline OR tourism",
                "gaming" => "gaming OR esports OR playstation OR xbox",
                _ => norm
            } : null;

            return new NewsQueryContext
            {
                Category = standardCategory,
                Query = query,
                Country = country,
                Language = "en",
                IsTopHeadlines = standardCategory != null,
                Page = 1,
                PageSize = Math.Clamp(pageSize, 1, 20)
            };
        }

        private static List<Article> ParseArticles(string body)
        {
            try
            {
                var parsed = JsonSerializer.Deserialize<NewsApiResponse>(body, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
                return parsed?.Articles ?? new List<Article>();
            }
            catch
            {
                return new List<Article>();
            }
        }

        private static int ResolveCategoryId(List<Category> categories, string targetCategory, int fallbackId)
        {
            var match = categories.FirstOrDefault(c => c.Name.Equals(targetCategory, StringComparison.OrdinalIgnoreCase))
                        ?? categories.FirstOrDefault(c => c.Name.Contains(targetCategory, StringComparison.OrdinalIgnoreCase));
            return match?.Id ?? fallbackId;
        }

        private static string Truncate(string input, int maxLen) =>
            string.IsNullOrEmpty(input) || input.Length <= maxLen ? input : input.Substring(0, maxLen);

        public async Task<AutoNewsStatusSnapshot> GetStatusAsync()
        {
            var config = _configStore.GetSnapshot();
            var totalRecords = await _db.AutoNewsRecords.CountAsync();
            var totalAccepted = await _db.AutoNewsRecords.CountAsync(r => r.Status == "Accepted");
            var totalDuplicates = await _db.AutoNewsRecords.CountAsync(r => r.Status == "Duplicate");
            var totalClustered = await _db.AutoNewsRecords.CountAsync(r => r.Status == "Clustered");
            var totalRejected = await _db.AutoNewsRecords.CountAsync(r => r.Status == "Rejected");
            var lastRun = await _db.AutoNewsRunLogs.AsNoTracking().OrderByDescending(r => r.StartedAtUtc).FirstOrDefaultAsync();
            var totalErrors = await _db.AutoNewsRunLogs.SumAsync(r => (int?)r.ErrorCount) ?? 0;

            var dryRunIds = await _db.AutoNewsRunLogs
                .AsNoTracking()
                .Where(r => r.DryRun)
                .Select(r => r.Id)
                .ToListAsync();
            var liveAccepted = await _db.AutoNewsRecords
                .AsNoTracking()
                .CountAsync(r => r.Status == "Accepted" && (!r.RunLogId.HasValue || !dryRunIds.Contains(r.RunLogId.Value)));

            var lastRunTime = _configStore.LastRunAtUtc ?? lastRun?.CompletedAtUtc ?? lastRun?.StartedAtUtc;
            DateTime? nextRun = config.Enabled && lastRunTime.HasValue
                ? lastRunTime.Value.AddHours(config.RefreshIntervalHours)
                : config.Enabled
                    ? DateTime.UtcNow.AddHours(config.RefreshIntervalHours)
                    : null;

            return new AutoNewsStatusSnapshot
            {
                IsRunning = IsRunInProgress,
                LastRunAtUtc = lastRunTime,
                NextScheduledRunAtUtc = nextRun,
                Config = config,
                TotalRecords = totalRecords,
                TotalAccepted = totalAccepted,
                LiveAccepted = liveAccepted,
                DryRunRunsCount = dryRunIds.Count,
                TotalDuplicates = totalDuplicates,
                TotalClustered = totalClustered,
                TotalRejected = totalRejected,
                TotalErrors = totalErrors,
                LastRun = lastRun
            };
        }

        public async Task<List<AutoNewsRunLog>> GetRecentRunsAsync(int limit = 20)
        {
            return await _db.AutoNewsRunLogs
                .AsNoTracking()
                .OrderByDescending(r => r.StartedAtUtc)
                .Take(Math.Clamp(limit, 1, 100))
                .ToListAsync();
        }

        public async Task<List<AutoNewsRecord>> GetRecordsAsync(string? status = null, string? category = null, string? search = null, int limit = 50)
        {
            var query = _db.AutoNewsRecords.AsNoTracking().AsQueryable();

            if (!string.IsNullOrWhiteSpace(status) && !status.Equals("all", StringComparison.OrdinalIgnoreCase))
                query = query.Where(r => r.Status.ToLower() == status.Trim().ToLower());

            if (!string.IsNullOrWhiteSpace(category) && !category.Equals("all", StringComparison.OrdinalIgnoreCase))
                query = query.Where(r => r.Category.ToLower() == category.Trim().ToLower());

            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(r => r.Headline.ToLower().Contains(term) || r.SourceName.ToLower().Contains(term));
            }

            return await query
                .OrderByDescending(r => r.ProcessedAtUtc)
                .Take(Math.Clamp(limit, 1, 200))
                .ToListAsync();
        }

        public async Task<List<AutoNewsClusterDto>> GetEventClustersAsync(int hours = 72, int limit = 25)
        {
            var cutoff = DateTime.UtcNow.AddHours(-Math.Clamp(hours, 6, 336));
            var items = await _db.AutoNewsRecords
                .AsNoTracking()
                .Where(r => r.ProcessedAtUtc >= cutoff && r.EventClusterKey != null && r.Status != "Rejected")
                .OrderByDescending(r => r.ProcessedAtUtc)
                .Take(500)
                .ToListAsync();

            return items
                .GroupBy(r => r.EventClusterKey!)
                .Where(g => g.Count() >= 2)
                .Select(g =>
                {
                    var ordered = g.OrderByDescending(x => x.QualityScore).ThenByDescending(x => x.ProcessedAtUtc).ToList();
                    var lead = ordered.First();
                    return new AutoNewsClusterDto
                    {
                        EventClusterKey = g.Key,
                        Category = lead.Category,
                        LeadHeadline = lead.Headline,
                        BestQualityScore = lead.QualityScore,
                        ArticleCount = ordered.Count,
                        PublisherCount = ordered.Select(x => x.SourceName).Distinct(StringComparer.OrdinalIgnoreCase).Count(),
                        LatestProcessedAtUtc = ordered.Max(x => x.ProcessedAtUtc),
                        Articles = ordered.Take(8).ToList()
                    };
                })
                .OrderByDescending(c => c.ArticleCount)
                .ThenByDescending(c => c.LatestProcessedAtUtc)
                .Take(Math.Clamp(limit, 1, 50))
                .ToList();
        }
    }
}
