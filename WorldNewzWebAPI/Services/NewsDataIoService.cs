using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Net.Http;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Tasks;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using WorldNewzWebAPI.Models;

namespace WorldNewzWebAPI.Services
{
    public sealed class NewsDataIoQueryOptions
    {
        public string? Query { get; set; }
        public string? Category { get; set; }
        public string? Country { get; set; }
        public string? Language { get; set; } = "en";
        public int Size { get; set; } = 10;
        public string? PageCursor { get; set; }
        public bool BypassCache { get; set; } = false;
    }

    public sealed class NewsDataIoQueryResult
    {
        public bool Success { get; init; }
        public string Provider { get; init; } = NewsDataIoService.ProviderName;
        public int? StatusCode { get; init; }
        public long LatencyMs { get; init; }
        public string QueryUrl { get; init; } = string.Empty;
        public int TotalResults { get; init; }
        public string? NextPage { get; init; }
        public string? ErrorMessage { get; init; }
        public List<JsonObject> Articles { get; init; } = new();
        public string RawJson { get; init; } = string.Empty;
        public string NormalizedJson { get; init; } = string.Empty;
    }

    public interface INewsDataIoService
    {
        bool IsConfigured { get; }
        Task<NewsApiFetchResult> FetchNewsAsync(NewsQueryContext context, bool bypassCache = false);
        Task<NewsDataIoQueryResult> QueryAsync(NewsDataIoQueryOptions options);
        void ResetStatus();
    }

    /// <summary>
    /// Integrates NewsData.io v2 (/api/2/news) under the provider name "WorldNewzs Data IO".
    /// Authenticates via the X-ACCESS-KEY header so the API key never appears in URLs or logs.
    /// </summary>
    public class NewsDataIoService : INewsDataIoService
    {
        public const string ProviderName = "WorldNewzs Data IO";
        private const string BaseEndpoint = "https://newsdata.io/api/2/news";
        private const string PaidPlanMarker = "ONLY AVAILABLE IN PAID PLANS";
        private const string CorporatePlanMarker = "ONLY AVAILABLE IN CORPORATE PLANS";

        private readonly HttpClient _httpClient;
        private readonly IMemoryCache _cache;
        private readonly ApiTelemetryService _telemetry;
        private readonly string? _apiKey;

        private static readonly object _stateLock = new();
        private static DateTime? _suspendedUntilUtc;
        private static bool _hasConfigError;

        private static readonly HashSet<string> SupportedCategories = new(StringComparer.OrdinalIgnoreCase)
        {
            "breaking", "business", "crime", "domestic", "education", "entertainment",
            "environment", "food", "health", "lifestyle", "other", "politics",
            "science", "sports", "technology", "top", "tourism", "world"
        };

        public NewsDataIoService(
            HttpClient httpClient,
            IMemoryCache cache,
            IConfiguration configuration,
            ApiTelemetryService telemetry)
        {
            _httpClient = httpClient;
            _cache = cache;
            _telemetry = telemetry;
            _apiKey = configuration["NEWSDATA_API_KEY"]
                      ?? Environment.GetEnvironmentVariable("NEWSDATA_API_KEY");
        }

        public bool IsConfigured => !string.IsNullOrWhiteSpace(_apiKey);

        public void ResetStatus()
        {
            lock (_stateLock)
            {
                _suspendedUntilUtc = null;
                _hasConfigError = false;
            }
            _telemetry.SetProviderSuspension(ProviderName, null);
        }

        private bool IsSuspended(out DateTime? untilUtc)
        {
            lock (_stateLock)
            {
                if (_suspendedUntilUtc.HasValue && DateTime.UtcNow < _suspendedUntilUtc.Value)
                {
                    untilUtc = _suspendedUntilUtc;
                    return true;
                }
                if (_hasConfigError && !_suspendedUntilUtc.HasValue)
                {
                    untilUtc = null;
                    return true;
                }
                untilUtc = null;
                return false;
            }
        }

        private void SuspendForStatus(int statusCode)
        {
            DateTime until;
            lock (_stateLock)
            {
                if (statusCode == 429 || statusCode == 402)
                {
                    until = DateTime.UtcNow.AddHours(1);
                    _suspendedUntilUtc = until;
                    Console.WriteLine($"[WorldNewzs Data IO] Rate limited (status {statusCode}). Suspended until {until:o}");
                }
                else if (statusCode == 401 || statusCode == 403)
                {
                    until = DateTime.UtcNow.AddHours(24);
                    _suspendedUntilUtc = until;
                    _hasConfigError = true;
                    Console.WriteLine($"[WorldNewzs Data IO] Auth/config error (status {statusCode}). Suspended until {until:o}");
                }
                else
                {
                    return;
                }
            }
            _telemetry.SetProviderSuspension(ProviderName, until);
        }

        public static string? MapCategory(string? category)
        {
            if (string.IsNullOrWhiteSpace(category)) return null;
            var norm = category.Trim().ToLowerInvariant();
            return norm switch
            {
                "general" or "discover" or "trending" or "all" => "top",
                "science-health" => "science,health",
                "money" or "stocks" => "business",
                "local-news" => "domestic",
                "travel" => "tourism",
                "gaming" or "services" => "technology",
                "cartoons" or "movies" => "entertainment",
                "weather" => "environment",
                _ when SupportedCategories.Contains(norm) => norm,
                _ => null
            };
        }

        private static string? SanitizeQuery(string? query)
        {
            if (string.IsNullOrWhiteSpace(query)) return null;
            var trimmed = query.Trim();
            // NewsData.io free tier enforces a max query length (100 chars).
            if (trimmed.Length <= 100) return trimmed;

            // Keep complete OR clauses within the 100-char limit when possible.
            var unwrapped = trimmed.Trim('(', ')');
            var parts = unwrapped.Split(new[] { " OR " }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            if (parts.Length > 1)
            {
                var kept = new List<string>();
                int length = 0;
                foreach (var p in parts)
                {
                    var added = kept.Count == 0 ? p.Length : p.Length + 4;
                    if (length + added > 96) break;
                    kept.Add(p);
                    length += added;
                }
                if (kept.Count > 0) return string.Join(" OR ", kept);
            }

            return unwrapped.Substring(0, 96).Trim();
        }

        private static string BuildQueryUrl(NewsDataIoQueryOptions options, string? pageCursor)
        {
            var queryParams = new List<string>();
            var lang = string.IsNullOrWhiteSpace(options.Language) ? "en" : options.Language.Trim().ToLowerInvariant();
            queryParams.Add($"language={Uri.EscapeDataString(lang)}");

            var mappedCategory = MapCategory(options.Category);
            if (!string.IsNullOrWhiteSpace(mappedCategory))
            {
                queryParams.Add($"category={Uri.EscapeDataString(mappedCategory)}");
            }

            if (!string.IsNullOrWhiteSpace(options.Country))
            {
                var c = options.Country.Trim().ToLowerInvariant();
                if (c.Length == 2 || c.Contains(','))
                {
                    queryParams.Add($"country={Uri.EscapeDataString(c)}");
                }
            }

            var sanitizedQ = SanitizeQuery(options.Query);
            if (!string.IsNullOrWhiteSpace(sanitizedQ))
            {
                queryParams.Add($"q={Uri.EscapeDataString(sanitizedQ)}");
            }

            var size = Math.Clamp(options.Size, 1, 10);
            queryParams.Add($"size={size}");

            if (!string.IsNullOrWhiteSpace(pageCursor))
            {
                queryParams.Add($"page={Uri.EscapeDataString(pageCursor)}");
            }

            return $"{BaseEndpoint}?{string.Join("&", queryParams)}";
        }

        private static string? CleanPlanGatedText(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            var t = value.Trim();
            if (t.Equals(PaidPlanMarker, StringComparison.OrdinalIgnoreCase) ||
                t.Equals(CorporatePlanMarker, StringComparison.OrdinalIgnoreCase) ||
                t.Contains("AVAILABLE IN PAID PLANS", StringComparison.OrdinalIgnoreCase) ||
                t.Contains("AVAILABLE IN CORPORATE PLANS", StringComparison.OrdinalIgnoreCase))
            {
                return null;
            }
            return t;
        }

        private static string? ReadCreator(JsonElement el)
        {
            if (!el.TryGetProperty("creator", out var creatorEl)) return null;
            if (creatorEl.ValueKind == JsonValueKind.String) return creatorEl.GetString();
            if (creatorEl.ValueKind == JsonValueKind.Array && creatorEl.GetArrayLength() > 0)
            {
                var first = creatorEl[0];
                if (first.ValueKind == JsonValueKind.String) return first.GetString();
            }
            return null;
        }

        public async Task<NewsApiFetchResult> FetchNewsAsync(NewsQueryContext context, bool bypassCache = false)
        {
            if (!IsConfigured)
            {
                return new NewsApiFetchResult(false, "{\"status\":\"error\",\"message\":\"Missing NEWSDATA_API_KEY\"}", 500);
            }

            if (!bypassCache && IsSuspended(out _))
            {
                return new NewsApiFetchResult(false, "{\"status\":\"error\",\"message\":\"WorldNewzs Data IO is temporarily suspended.\"}", null);
            }

            var baseCacheKey = $"newsdata_io_{context.Query}_{context.Category}_{context.Country}_{context.Language}_{context.PageSize}";
            var pageCacheKey = $"{baseCacheKey}_p{context.Page}";
            if (!bypassCache && _cache.TryGetValue(pageCacheKey, out NewsApiFetchResult? cached) && cached != null)
            {
                return cached;
            }

            string? cursor = null;
            if (context.Page > 1)
            {
                var prevCursorKey = $"newsdata_io_cursor_{baseCacheKey}_p{context.Page - 1}";
                _cache.TryGetValue(prevCursorKey, out cursor);
                if (string.IsNullOrWhiteSpace(cursor))
                {
                    // Avoid returning page 1 duplicates when cursor is unavailable.
                    return new NewsApiFetchResult(false, "{\"status\":\"error\",\"message\":\"No pagination cursor cached for requested page.\"}", null);
                }
            }

            var options = new NewsDataIoQueryOptions
            {
                Query = context.Query,
                Category = context.Category,
                Country = context.Country,
                Language = context.Language ?? "en",
                Size = Math.Clamp(context.PageSize, 1, 10),
                PageCursor = cursor,
                BypassCache = bypassCache
            };

            var res = await QueryAsync(options);
            if (!res.Success)
            {
                return new NewsApiFetchResult(false, res.RawJson, res.StatusCode);
            }

            if (!string.IsNullOrWhiteSpace(res.NextPage))
            {
                var nextCursorKey = $"newsdata_io_cursor_{baseCacheKey}_p{context.Page}";
                _cache.Set(nextCursorKey, res.NextPage, TimeSpan.FromMinutes(30));
            }

            var fetchResult = new NewsApiFetchResult(true, res.NormalizedJson, res.StatusCode ?? 200);
            _cache.Set(pageCacheKey, fetchResult, TimeSpan.FromMinutes(45));
            return fetchResult;
        }

        public async Task<NewsDataIoQueryResult> QueryAsync(NewsDataIoQueryOptions options)
        {
            if (!IsConfigured)
            {
                return new NewsDataIoQueryResult
                {
                    Success = false,
                    StatusCode = 500,
                    ErrorMessage = "NEWSDATA_API_KEY is not configured in environment variables.",
                    RawJson = "{\"status\":\"error\",\"message\":\"Missing NEWSDATA_API_KEY\"}"
                };
            }

            var url = BuildQueryUrl(options, options.PageCursor);
            var sw = Stopwatch.StartNew();

            try
            {
                using var request = new HttpRequestMessage(HttpMethod.Get, url);
                request.Headers.TryAddWithoutValidation("X-ACCESS-KEY", _apiKey);
                request.Headers.UserAgent.ParseAdd("WorldNewzWebAPI/1.0 (+https://worldnewzs.in)");

                Console.WriteLine($"[WorldNewzs Data IO URL] {url}");
                var response = await _httpClient.SendAsync(request);
                sw.Stop();
                var status = (int)response.StatusCode;
                var body = await response.Content.ReadAsStringAsync();

                _telemetry.RecordProviderCall(ProviderName, response.IsSuccessStatusCode, status, sw.ElapsedMilliseconds);

                if (!response.IsSuccessStatusCode)
                {
                    SuspendForStatus(status);
                    var errorMsg = TryExtractErrorMessage(body) ?? $"NewsData.io returned HTTP {status}.";
                    return new NewsDataIoQueryResult
                    {
                        Success = false,
                        StatusCode = status,
                        LatencyMs = sw.ElapsedMilliseconds,
                        QueryUrl = url,
                        ErrorMessage = errorMsg,
                        RawJson = body
                    };
                }

                ResetStatus();

                using var doc = JsonDocument.Parse(body);
                var root = doc.RootElement;

                var apiStatus = root.TryGetProperty("status", out var statusEl) ? statusEl.GetString() : "success";
                if (string.Equals(apiStatus, "error", StringComparison.OrdinalIgnoreCase))
                {
                    var errorMsg = TryExtractErrorMessage(body) ?? "NewsData.io returned status=error.";
                    return new NewsDataIoQueryResult
                    {
                        Success = false,
                        StatusCode = status,
                        LatencyMs = sw.ElapsedMilliseconds,
                        QueryUrl = url,
                        ErrorMessage = errorMsg,
                        RawJson = body
                    };
                }

                int totalResults = 0;
                if (root.TryGetProperty("total_results", out var tr2) && tr2.ValueKind == JsonValueKind.Number)
                    totalResults = tr2.GetInt32();
                else if (root.TryGetProperty("totalResults", out var tr1) && tr1.ValueKind == JsonValueKind.Number)
                    totalResults = tr1.GetInt32();

                string? nextPage = null;
                if (root.TryGetProperty("next_page", out var np2) && np2.ValueKind == JsonValueKind.String)
                    nextPage = np2.GetString();
                else if (root.TryGetProperty("nextPage", out var np1) && np1.ValueKind == JsonValueKind.String)
                    nextPage = np1.GetString();

                var articles = new List<JsonObject>();
                var articlesArr = new JsonArray();
                var fallbackCategory = options.Category ?? "general";

                if (root.TryGetProperty("results", out var resultsEl) && resultsEl.ValueKind == JsonValueKind.Array)
                {
                    int idx = 0;
                    foreach (var item in resultsEl.EnumerateArray())
                    {
                        if (item.TryGetProperty("duplicate", out var dupEl) && dupEl.ValueKind == JsonValueKind.True)
                            continue;

                        var title = item.TryGetProperty("title", out var tEl) ? tEl.GetString()?.Trim() : null;
                        // v2 uses "url"; v1 uses "link"
                        var artUrl = item.TryGetProperty("url", out var uEl) ? uEl.GetString()
                                     : item.TryGetProperty("link", out var lEl) ? lEl.GetString()
                                     : null;

                        if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(artUrl))
                            continue;

                        // v2 uses "meta_description"; v1 uses "description"
                        var desc = item.TryGetProperty("meta_description", out var mdEl) && mdEl.ValueKind == JsonValueKind.String
                            ? CleanPlanGatedText(mdEl.GetString())
                            : item.TryGetProperty("description", out var dEl) && dEl.ValueKind == JsonValueKind.String
                                ? CleanPlanGatedText(dEl.GetString())
                                : null;

                        // v2 nests image inside "media.image_url"; v1 uses "image_url"
                        string? imgUrl = null;
                        if (item.TryGetProperty("media", out var mediaEl) && mediaEl.ValueKind == JsonValueKind.Object &&
                            mediaEl.TryGetProperty("image_url", out var mImg) && mImg.ValueKind == JsonValueKind.String)
                        {
                            imgUrl = mImg.GetString();
                        }
                        else if (item.TryGetProperty("image_url", out var v1Img) && v1Img.ValueKind == JsonValueKind.String)
                        {
                            imgUrl = v1Img.GetString();
                        }

                        if (string.IsNullOrWhiteSpace(imgUrl) || imgUrl.Equals("null", StringComparison.OrdinalIgnoreCase))
                        {
                            imgUrl = NewsApiService.GetCategoryFallbackImageUrl(fallbackCategory, title, idx);
                        }

                        // v2 uses "published_at"; v1 uses "pubDate"
                        var pubDate = item.TryGetProperty("published_at", out var p2) && p2.ValueKind == JsonValueKind.String
                            ? p2.GetString()
                            : item.TryGetProperty("pubDate", out var p1) && p1.ValueKind == JsonValueKind.String
                                ? p1.GetString()
                                : null;

                        // v2 nests source inside "source.name"; v1 uses "source_name"
                        string sourceName = ProviderName;
                        if (item.TryGetProperty("source", out var srcObj) && srcObj.ValueKind == JsonValueKind.Object &&
                            srcObj.TryGetProperty("name", out var srcN) && srcN.ValueKind == JsonValueKind.String)
                        {
                            sourceName = srcN.GetString() ?? ProviderName;
                        }
                        else if (item.TryGetProperty("source_name", out var s1) && s1.ValueKind == JsonValueKind.String)
                        {
                            sourceName = s1.GetString() ?? ProviderName;
                        }

                        var rawContent = item.TryGetProperty("content", out var cEl) && cEl.ValueKind == JsonValueKind.String
                            ? CleanPlanGatedText(cEl.GetString())
                            : null;

                        if (string.IsNullOrWhiteSpace(desc) && !string.IsNullOrWhiteSpace(rawContent))
                        {
                            desc = rawContent.Length > 260 ? rawContent.Substring(0, 257).TrimEnd() + "..." : rawContent;
                        }

                        var normalized = new JsonObject
                        {
                            ["source"] = new JsonObject { ["id"] = null, ["name"] = sourceName },
                            ["author"] = ReadCreator(item),
                            ["title"] = title,
                            ["description"] = desc ?? string.Empty,
                            ["url"] = artUrl,
                            ["urlToImage"] = imgUrl,
                            ["publishedAt"] = pubDate,
                            ["content"] = rawContent
                        };

                        articles.Add(normalized);
                        articlesArr.Add(normalized.DeepClone());
                        idx++;
                    }
                }

                var normalizedObj = new JsonObject
                {
                    ["status"] = "ok",
                    ["provider"] = ProviderName,
                    ["totalResults"] = totalResults > 0 ? totalResults : articlesArr.Count,
                    ["nextPage"] = nextPage,
                    ["articles"] = articlesArr,
                    ["queryUsed"] = url
                };

                return new NewsDataIoQueryResult
                {
                    Success = true,
                    StatusCode = status,
                    LatencyMs = sw.ElapsedMilliseconds,
                    QueryUrl = url,
                    TotalResults = totalResults > 0 ? totalResults : articles.Count,
                    NextPage = nextPage,
                    Articles = articles,
                    RawJson = body,
                    NormalizedJson = normalizedObj.ToJsonString()
                };
            }
            catch (Exception ex)
            {
                sw.Stop();
                _telemetry.RecordProviderCall(ProviderName, false, null, sw.ElapsedMilliseconds);
                Console.WriteLine($"[WorldNewzs Data IO] Request exception: {ex.Message}");
                return new NewsDataIoQueryResult
                {
                    Success = false,
                    StatusCode = null,
                    LatencyMs = sw.ElapsedMilliseconds,
                    QueryUrl = url,
                    ErrorMessage = ex.Message,
                    RawJson = JsonSerializer.Serialize(new { status = "error", message = ex.Message })
                };
            }
        }

        private static string? TryExtractErrorMessage(string body)
        {
            try
            {
                using var doc = JsonDocument.Parse(body);
                if (doc.RootElement.TryGetProperty("results", out var r) && r.ValueKind == JsonValueKind.Object)
                {
                    if (r.TryGetProperty("message", out var m) && m.ValueKind == JsonValueKind.String)
                        return m.GetString();
                }
                if (doc.RootElement.TryGetProperty("message", out var msg) && msg.ValueKind == JsonValueKind.String)
                    return msg.GetString();
            }
            catch
            {
                // Ignore parse errors
            }
            return null;
        }
    }
}
