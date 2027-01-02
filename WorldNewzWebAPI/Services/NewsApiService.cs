using System.Diagnostics;
using System.Net.Http;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System;
using System.Linq;
using Microsoft.Extensions.Caching.Memory;
using WorldNewzWebAPI.Models;
using WorldNewzWebAPI.Data;
using Microsoft.EntityFrameworkCore;

namespace WorldNewzWebAPI.Services
{
    public sealed record NewsApiFetchResult(bool Success, string Body, int? StatusCode);

    public interface INewsApiService
    {
        Task<NewsApiFetchResult> FetchNewsAsync(NewsQueryContext context);
        Task<NewsApiFetchResult> FetchCombinedNewsAsync(NewsQueryContext context);
    }

    public class NewsApiService : INewsApiService
    {
        private readonly HttpClient _httpClient;
        private readonly IMemoryCache _cache;
        private readonly WorldNewsDbContext _db;
        private readonly ApiTelemetryService _telemetry;
        private readonly INewsDataIoService _newsDataIoService;
        private static readonly object _lock = new object();
        private static DateTime? _newsApiSuspendedUntil = null;
        private static DateTime? _worldNewsApiSuspendedUntil = null;
        private static DateTime? _gNewsSuspendedUntil = null;
        private static bool _newsApiHasConfigError = false;
        private static bool _worldNewsApiHasConfigError = false;
        private static bool _gNewsHasConfigError = false;

        // API Key configs
        private readonly string? _newsApiKey;
        private readonly string? _worldNewsApiKey;
        private readonly string? _gNewsApiKey;

        public NewsApiService(
            HttpClient httpClient,
            IMemoryCache cache,
            WorldNewsDbContext db,
            ApiTelemetryService telemetry,
            INewsDataIoService newsDataIoService)
        {
            _httpClient = httpClient;
            _cache = cache;
            _db = db;
            _telemetry = telemetry;
            _newsDataIoService = newsDataIoService;
            _newsApiKey = Environment.GetEnvironmentVariable("NEWS_API_KEY");
            _worldNewsApiKey = Environment.GetEnvironmentVariable("WORLDNEWS_API_KEY");
            _gNewsApiKey = Environment.GetEnvironmentVariable("GNEWS_API_KEY");
        }

        private static string RedactApiKey(string url)
        {
            if (string.IsNullOrEmpty(url)) return string.Empty;
            return Regex.Replace(url, @"(apiKey|api-key|apikey)=[^&]+", "$1=[REDACTED]", RegexOptions.IgnoreCase);
        }

        private static string GetActiveProvider()
        {
            lock (_lock)
            {
                var now = DateTime.UtcNow;
                bool newsApiSuspended = _newsApiSuspendedUntil.HasValue && now < _newsApiSuspendedUntil.Value;
                bool worldNewsApiSuspended = _worldNewsApiSuspendedUntil.HasValue && now < _worldNewsApiSuspendedUntil.Value;

                if (newsApiSuspended && !worldNewsApiSuspended)
                {
                    return "WorldNewsAPI";
                }
                if (worldNewsApiSuspended && !newsApiSuspended)
                {
                    return "NewsAPI";
                }
                // If both are suspended or neither is, default to NewsAPI
                return "NewsAPI";
            }
        }

        private static void SuspendProvider(string provider, int? statusCode)
        {
            lock (_lock)
            {
                var now = DateTime.UtcNow;
                if (statusCode == 429 || statusCode == 402)
                {
                    if (provider == "NewsAPI")
                    {
                        _newsApiSuspendedUntil = now.AddHours(1);
                        Console.WriteLine($"[NewsApiService] NewsAPI rate limited (status {statusCode}). Suspended for 1 hour until {_newsApiSuspendedUntil}");
                    }
                    else
                    {
                        _worldNewsApiSuspendedUntil = now.AddHours(1);
                        Console.WriteLine($"[NewsApiService] WorldNewsAPI rate limited (status {statusCode}). Suspended for 1 hour until {_worldNewsApiSuspendedUntil}");
                    }
                }
                else if (statusCode == 401 || statusCode == 403 || statusCode == 500)
                {
                    if (provider == "NewsAPI")
                    {
                        _newsApiSuspendedUntil = now.AddHours(24);
                        _newsApiHasConfigError = true;
                        Console.WriteLine($"[NewsApiService] NewsAPI configuration error (status {statusCode}). Suspended for 24 hours until {_newsApiSuspendedUntil}");
                    }
                    else
                    {
                        _worldNewsApiSuspendedUntil = now.AddHours(24);
                        _worldNewsApiHasConfigError = true;
                        Console.WriteLine($"[NewsApiService] WorldNewsAPI configuration error (status {statusCode}). Suspended for 24 hours until {_worldNewsApiSuspendedUntil}");
                    }
                }
            }
        }

        private static void ResetProviderStatus(string provider)
        {
            lock (_lock)
            {
                if (provider == "NewsAPI")
                {
                    _newsApiSuspendedUntil = null;
                    _newsApiHasConfigError = false;
                }
                else
                {
                    _worldNewsApiSuspendedUntil = null;
                    _worldNewsApiHasConfigError = false;
                }
            }
        }

        private string MapContextToCategory(NewsQueryContext context)
        {
            if (!string.IsNullOrEmpty(context.Category))
            {
                if (context.Category.Equals("general", StringComparison.OrdinalIgnoreCase)) return "Discover";
                if (context.Category.Equals("business", StringComparison.OrdinalIgnoreCase)) return "Business";
                if (context.Category.Equals("technology", StringComparison.OrdinalIgnoreCase)) return "Technology";
                if (context.Category.Equals("sports", StringComparison.OrdinalIgnoreCase)) return "Sports";
                if (context.Category.Equals("science", StringComparison.OrdinalIgnoreCase)) return "Science-Health";
                if (context.Category.Equals("health", StringComparison.OrdinalIgnoreCase)) return "Science-Health";
                if (context.Category.Equals("entertainment", StringComparison.OrdinalIgnoreCase)) return "Entertainment";
                return context.Category;
            }

            if (!string.IsNullOrEmpty(context.Query))
            {
                var q = context.Query.ToLowerInvariant();
                if (q.Contains("politics") || q.Contains("election") || q.Contains("government")) return "Politics";
                if (q.Contains("science") || q.Contains("health") || q.Contains("medical") || q.Contains("space") || q.Contains("environment")) return "Science-Health";
                if (q.Contains("lifestyle") || q.Contains("fashion") || q.Contains("wellness")) return "Lifestyle";
                if (q.Contains("education") || q.Contains("learning") || q.Contains("student")) return "Education";
                if (q.Contains("opinion") || q.Contains("editorial") || q.Contains("perspective")) return "Opinion";
                if (q.Contains("trending") || q.Contains("viral") || q.Contains("meme")) return "Trending";
                if (q.Contains("podcast") || q.Contains("video") || q.Contains("interview")) return "Podcasts-Videos";
                if (q.Contains("telangana") || q.Contains("hyderabad") || q.Contains("india") || q.Contains("delhi") || q.Contains("mumbai") || q.Contains("bengaluru")) return "Local News";
                if (q.Contains("service") || q.Contains("consultant") || q.Contains("saas")) return "Services";
                if (q.Contains("gaming") || q.Contains("e-sports") || q.Contains("xbox") || q.Contains("playstation")) return "Gaming";
                if (q.Contains("cartoon") || q.Contains("anime") || q.Contains("manga")) return "Cartoons";
                if (q.Contains("food") || q.Contains("dining") || q.Contains("recipe")) return "Food";
                if (q.Contains("travel") || q.Contains("hotel") || q.Contains("destination")) return "Travel";
                if (q.Contains("sports") || q.Contains("cricket") || q.Contains("football")) return "Sports";
                if (q.Contains("finance") || q.Contains("stock") || q.Contains("market") || q.Contains("money")) return "Money";
                if (q.Contains("shopping") || q.Contains("deals") || q.Contains("e-commerce")) return "Shopping";
            }

            return "Discover";
        }

        private static bool IsLowQualityHeadline(string? headline)
        {
            if (string.IsNullOrWhiteSpace(headline)) return true;
            var h = headline.Trim();
            if (h.Length < 15) return true;
            if (h.StartsWith("Links ", StringComparison.OrdinalIgnoreCase)) return true;
            if (h.Contains("[Removed]", StringComparison.OrdinalIgnoreCase)) return true;
            return false;
        }

        private static string[] GetKeywordsForCategory(string categoryName)
        {
            return categoryName.ToLowerInvariant() switch
            {
                "technology" => new[] { "ai", "tech", "software", "chip", "apple", "google", "microsoft", "openai", "nvidia", "tesla", "spacex", "cyber", "cloud", "data", "robot", "phone", "app" },
                "business" => new[] { "business", "market", "company", "merger", "billion", "million", "earnings", "bank", "jpmorgan", "ceo", "economy", "tax", "trade", "deal", "revenue", "startup", "corp", "stock" },
                "politics" => new[] { "politic", "trump", "president", "government", "senate", "congress", "parliament", "election", "policy", "minister", "israel", "iran", "diplom", "tariff", "legislation", "bipartisan", "white house", "foreign policy", "prime minister" },
                "science-health" => new[] { "science", "health", "medical", "study", "research", "superconduct", "physics", "space", "nasa", "climate", "energy", "cancer", "vaccine", "brain", "disease", "fda", "patient" },
                "sports" => new[] { "sport", "football", "soccer", "cricket", "nba", "nfl", "tennis", "match", "league", "player", "coach", "goal", "tournament", "olympic", "championship" },
                "money" => new[] { "money", "finance", "bank", "tax", "rate", "fed", "inflation", "invest", "stock", "bond", "dollar", "crypto", "bitcoin", "saving", "mortgage", "wealth", "budget" },
                "stocks" => new[] { "stock", "market", "tsla", "nasdaq", "s&p", "dow", "nifty", "sensex", "share", "equity", "earnings", "investor", "trading", "wall street" },
                "education" => new[] { "education", "school", "university", "college", "student", "teacher", "campus", "learning", "degree", "exam", "research", "study", "academic" },
                "entertainment" => new[] { "movie", "film", "music", "actor", "hollywood", "netflix", "disney", "streaming", "tv", "show", "album", "celebrity", "concert", "box office" },
                "gaming" => new[] { "game", "gaming", "xbox", "playstation", "nintendo", "steam", "esport", "gamer", "console", "pc" },
                "food" => new[] { "food", "recipe", "restaurant", "chef", "cooking", "diet", "nutrition", "grocery", "dining", "meal", "coffee" },
                "travel" => new[] { "travel", "flight", "airline", "hotel", "airport", "tourism", "tourist", "destination", "vacation", "visa", "transit" },
                "shopping" => new[] { "shop", "retail", "amazon", "deal", "discount", "store", "consumer", "price", "ecommerce", "brand", "sale" },
                "services" => new[] { "service", "platform", "saas", "tool", "cloud", "utility", "app", "security", "payment", "digital", "software" },
                "cartoons" => new[] { "cartoon", "anime", "manga", "comic", "animation", "pixar", "disney", "nickelodeon", "animated" },
                "lifestyle" => new[] { "lifestyle", "wellness", "fashion", "home", "design", "culture", "living", "fitness", "sleep", "mindful" },
                "opinion" => new[] { "opinion", "editorial", "column", "commentary", "perspective", "why ", "should ", "must " },
                "trending" => new[] { "viral", "trend", "social", "elon", "musk", "trump", "ai", "tesla", "spacex", "breaking" },
                "podcasts-videos" => new[] { "podcast", "video", "interview", "watch", "listen", "youtube", "episode", "clip" },
                "local-news" => new[] { "india", "indian", "hyderabad", "telangana", "delhi", "new delhi", "mumbai", "bengaluru", "bangalore", "chennai", "kolkata", "pune", "maharashtra", "karnataka", "tamil nadu", "kerala", "gujarat", "andhra", "bjp", "modi", "rbi", "isro", "rupee", "ndtv", "hindu", "times of india", "indian express", "lok sabha" },
                _ => Array.Empty<string>()
            };
        }

        private async Task<NewsApiFetchResult> GetDatabaseFallbackResult(NewsQueryContext context)
        {
            try
            {
                var categoryName = MapContextToCategory(context);
                var offset = Math.Max(0, (context.Page - 1) * context.PageSize);
                
                // 1. Primary DB table: NewsArticles
                var category = await _db.Categories.FirstOrDefaultAsync(c => c.Name.ToLower() == categoryName.ToLower());
                if (category == null)
                {
                    category = await _db.Categories.FirstOrDefaultAsync(c => c.Name.ToLower().Contains(categoryName.ToLower()) || categoryName.ToLower().Contains(c.Name.ToLower()));
                }

                if (category != null)
                {
                    var dbArticles = await _db.NewsArticles
                        .AsNoTracking()
                        .Where(a => a.CategoryId == category.Id)
                        .OrderByDescending(a => a.PublishedAt ?? a.CachedAt)
                        .Skip(offset)
                        .Take(context.PageSize)
                        .ToListAsync();

                    if (dbArticles.Any())
                    {
                        Console.WriteLine($"[NewsApiService] Using NewsArticles database fallback for category: {categoryName} (Count: {dbArticles.Count})");
                        
                        var articlesJson = dbArticles.Select(a => new
                        {
                            title = a.Title,
                            description = a.Description,
                            url = a.Url ?? "",
                            urlToImage = string.IsNullOrWhiteSpace(a.ImageUrl) ? GetCategoryFallbackImageUrl(categoryName, a.Title) : a.ImageUrl,
                            publishedAt = (a.PublishedAt ?? a.CachedAt).ToString("yyyy-MM-ddTHH:mm:ssZ"),
                            source = new { name = "WorldNewz Archive" }
                        }).ToList();

                        var responseObj = new
                        {
                            status = "ok",
                            totalResults = dbArticles.Count,
                            articles = articlesJson
                        };

                        _telemetry.RecordProviderCall("DBFallback", true, 200, 0);
                        return new NewsApiFetchResult(true, JsonSerializer.Serialize(responseObj), 200);
                    }
                }

                // 2. Secondary DB table: EnrichedArticles (frequently populated with verified 600-800+ word briefings)
                var recentEnriched = await _db.EnrichedArticles
                    .AsNoTracking()
                    .OrderByDescending(e => e.EnrichedAt)
                    .Take(120)
                    .ToListAsync();

                var cleanEnriched = recentEnriched
                    .Where(e => !IsLowQualityHeadline(e.Headline) && !string.IsNullOrWhiteSpace(e.Summary))
                    .GroupBy(e => e.Headline.Trim().ToLowerInvariant())
                    .Select(g => g.First())
                    .ToList();

                if (cleanEnriched.Count > 0)
                {
                    List<EnrichedArticle> matched;

                    if (!string.IsNullOrWhiteSpace(context.Query) && !context.Query.Contains(" OR ", StringComparison.OrdinalIgnoreCase))
                    {
                        var queryTerms = context.Query
                            .ToLowerInvariant()
                            .Split(new[] { ' ', '-', ',', '.', ':', ';' }, StringSplitOptions.RemoveEmptyEntries)
                            .Where(t => t.Length > 2)
                            .Distinct()
                            .ToArray();

                        if (queryTerms.Length > 0)
                        {
                            matched = cleanEnriched
                                .Select(e => new
                                {
                                    Article = e,
                                    Score = queryTerms.Count(t =>
                                        e.Headline.Contains(t, StringComparison.OrdinalIgnoreCase) ||
                                        e.Summary.Contains(t, StringComparison.OrdinalIgnoreCase))
                                })
                                .Where(x => x.Score > 0)
                                .OrderByDescending(x => x.Score)
                                .ThenByDescending(x => x.Article.EnrichedAt)
                                .Select(x => x.Article)
                                .ToList();
                        }
                        else
                        {
                            matched = new List<EnrichedArticle>();
                        }
                    }
                    else
                    {
                        var keywords = GetKeywordsForCategory(categoryName);
                        if (keywords.Length > 0)
                        {
                            var keywordMatches = cleanEnriched
                                .Select(e => new
                                {
                                    Article = e,
                                    Score = keywords.Count(k =>
                                        e.Headline.Contains(k, StringComparison.OrdinalIgnoreCase) ||
                                        e.Summary.Contains(k, StringComparison.OrdinalIgnoreCase))
                                })
                                .Where(x => x.Score > 0)
                                .OrderByDescending(x => x.Score)
                                .ThenByDescending(x => x.Article.EnrichedAt)
                                .Select(x => x.Article)
                                .ToList();

                            // Do NOT pad category feeds with unrelated global articles (prevents non-India / non-politics leakage)
                            matched = keywordMatches;
                        }
                        else
                        {
                            matched = cleanEnriched;
                        }
                    }

                    var paged = matched.Skip(offset).Take(context.PageSize).ToList();
                    if (paged.Count > 0)
                    {
                        Console.WriteLine($"[NewsApiService] Using EnrichedArticles fallback for category: {categoryName} (Count: {paged.Count})");

                        var articlesJson = paged.Select((e, idx) => new
                        {
                            title = e.Headline,
                            description = e.Summary,
                            url = e.Url ?? "",
                            urlToImage = string.IsNullOrWhiteSpace(e.RefinedImageUrl) ? GetCategoryFallbackImageUrl(categoryName, e.Headline, idx) : e.RefinedImageUrl,
                            publishedAt = e.EnrichedAt.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                            source = new { name = "WorldNewzs Editorial Desk" }
                        }).ToList();

                        var responseObj = new
                        {
                            status = "ok",
                            totalResults = paged.Count,
                            articles = articlesJson
                        };

                        _telemetry.RecordProviderCall("DBFallback", true, 200, 0);
                        return new NewsApiFetchResult(true, JsonSerializer.Serialize(responseObj), 200);
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[NewsApiService] DB fallback generation failed: {ex.Message}");
            }
            
            return new NewsApiFetchResult(false, "{\"status\":\"error\",\"message\":\"All news providers failed and database fallback was empty.\"}", 500);
        }

        private async Task<NewsApiFetchResult> TryGNewsApiAsync(NewsQueryContext context)
        {
            if (string.IsNullOrWhiteSpace(_gNewsApiKey))
            {
                return new NewsApiFetchResult(false, "", null);
            }

            lock (_lock)
            {
                if (_gNewsHasConfigError || (_gNewsSuspendedUntil.HasValue && DateTime.UtcNow < _gNewsSuspendedUntil.Value))
                {
                    return new NewsApiFetchResult(false, "", null);
                }
            }

            var sw = Stopwatch.StartNew();
            try
            {
                var lang = string.IsNullOrWhiteSpace(context.Language) ? "en" : context.Language.Trim().ToLowerInvariant();
                var max = Math.Clamp(context.PageSize, 1, 10);
                var country = string.IsNullOrWhiteSpace(context.Country) ? "us" : context.Country.Trim().ToLowerInvariant();

                string url;
                if (!string.IsNullOrWhiteSpace(context.Query))
                {
                    var cleanQ = context.Query.Trim();
                    url = $"https://gnews.io/api/v4/search?q={Uri.EscapeDataString(cleanQ)}&lang={lang}&max={max}&apikey={Uri.EscapeDataString(_gNewsApiKey)}";
                }
                else
                {
                    var mappedCat = (context.Category ?? "general").Trim().ToLowerInvariant() switch
                    {
                        "general" or "discover" => "general",
                        "business" or "money" => "business",
                        "technology" => "technology",
                        "entertainment" => "entertainment",
                        "sports" => "sports",
                        "science" or "science-health" => "science",
                        "health" => "health",
                        "local-news" => "nation",
                        _ => "general"
                    };
                    url = $"https://gnews.io/api/v4/top-headlines?category={mappedCat}&lang={lang}&country={country}&max={max}&apikey={Uri.EscapeDataString(_gNewsApiKey)}";
                }

                var response = await _httpClient.GetAsync(url);
                sw.Stop();
                var status = (int)response.StatusCode;
                var body = await response.Content.ReadAsStringAsync();
                _telemetry.RecordProviderCall("GNews", response.IsSuccessStatusCode, status, sw.ElapsedMilliseconds);

                if (!response.IsSuccessStatusCode)
                {
                    lock (_lock)
                    {
                        if (status == 429 || status == 402) _gNewsSuspendedUntil = DateTime.UtcNow.AddHours(1);
                        else if (status == 401 || status == 403)
                        {
                            _gNewsSuspendedUntil = DateTime.UtcNow.AddHours(24);
                            _gNewsHasConfigError = true;
                        }
                    }
                    Console.WriteLine($"[NewsApiService] GNews fallback failed (Status: {status}).");
                    return new NewsApiFetchResult(false, "", status);
                }

                using var doc = JsonDocument.Parse(body);
                var articlesArr = new JsonArray();
                if (doc.RootElement.TryGetProperty("articles", out var gArts) && gArts.ValueKind == JsonValueKind.Array)
                {
                    foreach (var a in gArts.EnumerateArray())
                    {
                        var title = a.TryGetProperty("title", out var t) ? t.GetString() ?? "" : "";
                        var desc = a.TryGetProperty("description", out var d) ? d.GetString() ?? "" : "";
                        var artUrl = a.TryGetProperty("url", out var u) ? u.GetString() ?? "" : "";
                        var img = a.TryGetProperty("image", out var im) ? im.GetString() : null;
                        var pub = a.TryGetProperty("publishedAt", out var p) ? p.GetString() : null;
                        var srcName = a.TryGetProperty("source", out var s) && s.ValueKind == JsonValueKind.Object && s.TryGetProperty("name", out var sn)
                            ? sn.GetString() ?? "GNews"
                            : "GNews";

                        if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(artUrl)) continue;
                        articlesArr.Add(new JsonObject
                        {
                            ["title"] = title,
                            ["description"] = desc,
                            ["url"] = artUrl,
                            ["urlToImage"] = img,
                            ["publishedAt"] = pub,
                            ["source"] = new JsonObject { ["name"] = srcName }
                        });
                    }
                }

                if (articlesArr.Count == 0)
                {
                    return new NewsApiFetchResult(false, "", status);
                }

                lock (_lock)
                {
                    _gNewsSuspendedUntil = null;
                    _gNewsHasConfigError = false;
                }

                var resultObj = new JsonObject
                {
                    ["status"] = "ok",
                    ["totalResults"] = articlesArr.Count,
                    ["articles"] = articlesArr
                };
                return new NewsApiFetchResult(true, resultObj.ToJsonString(), status);
            }
            catch (Exception ex)
            {
                sw.Stop();
                _telemetry.RecordProviderCall("GNews", false, null, sw.ElapsedMilliseconds);
                Console.WriteLine($"[NewsApiService] GNews fallback exception: {ex.Message}");
                return new NewsApiFetchResult(false, "", null);
            }
        }

        public async Task<NewsApiFetchResult> FetchNewsAsync(NewsQueryContext context)
        {
            var cacheKey = $"news_api_cache_{context.Query}_{context.Category}_{context.Country}_{context.Language}_{context.Page}_{context.PageSize}_{context.IsTopHeadlines}_{context.Source}";
            if (_cache.TryGetValue(cacheKey, out NewsApiFetchResult? cachedResult) && cachedResult != null)
            {
                Console.WriteLine($"[NewsApiService] Cache HIT for key: {cacheKey}");
                return cachedResult;
            }

            string primaryProvider = GetActiveProvider();
            var result = primaryProvider == "NewsAPI"
                ? await TryNewsApiAsync(context)
                : await TryWorldNewsApiAsync(context);

            if (result.Success)
            {
                ResetProviderStatus(primaryProvider);
            }
            else
            {
                // Suspend the failed provider
                SuspendProvider(primaryProvider, result.StatusCode);

                // Try the fallback provider
                string fallbackProvider = primaryProvider == "NewsAPI" ? "WorldNewsAPI" : "NewsAPI";
                
                // Only try fallback if it does not have a config error
                bool fallbackHasConfigError;
                lock (_lock)
                {
                    fallbackHasConfigError = fallbackProvider == "NewsAPI" ? _newsApiHasConfigError : _worldNewsApiHasConfigError;
                }

                if (!fallbackHasConfigError)
                {
                    Console.WriteLine($"[NewsApiService] Primary provider {primaryProvider} failed (Status: {result.StatusCode}). Retrying with fallback {fallbackProvider}...");
                    var fallbackResult = fallbackProvider == "NewsAPI"
                        ? await TryNewsApiAsync(context)
                        : await TryWorldNewsApiAsync(context);

                    if (fallbackResult.Success)
                    {
                        ResetProviderStatus(fallbackProvider);
                        result = fallbackResult;
                    }
                    else
                    {
                        // Suspend fallback provider too if it also failed
                        SuspendProvider(fallbackProvider, fallbackResult.StatusCode);
                        result = fallbackResult;
                    }
                }
            }

            if (!result.Success && _newsDataIoService.IsConfigured)
            {
                Console.WriteLine("[NewsApiService] NewsAPI/WorldNewsAPI unavailable. Trying WorldNewzs Data IO...");
                var dataIoResult = await _newsDataIoService.FetchNewsAsync(context);
                if (dataIoResult.Success)
                {
                    result = dataIoResult;
                }
            }

            if (!result.Success)
            {
                Console.WriteLine("[NewsApiService] NewsAPI/WorldNewsAPI unavailable. Trying GNews live fallback...");
                var gnewsResult = await TryGNewsApiAsync(context);
                if (gnewsResult.Success)
                {
                    result = gnewsResult;
                }
            }

            var backupEnabled = string.Equals(Environment.GetEnvironmentVariable("ENABLE_SAURAVTECH_BACKUP"), "true", StringComparison.OrdinalIgnoreCase);
            if (!result.Success)
            {
                if (backupEnabled)
                {
                    Console.WriteLine("[NewsApiService] Primary/Fallback API providers failed. Trying SauravTech backup...");
                    var backupResult = await TrySauravTechBackupAsync(context);
                    if (backupResult.Success)
                    {
                        result = backupResult;
                    }
                    else
                    {
                        var dbFallback = await GetDatabaseFallbackResult(context);
                        if (dbFallback.Success)
                        {
                            result = dbFallback;
                        }
                    }
                }
                else
                {
                    var dbFallback = await GetDatabaseFallbackResult(context);
                    if (dbFallback.Success)
                    {
                        result = dbFallback;
                    }
                }
            }

            if (result.Success)
            {
                var cacheDuration = result.Body.Contains("WorldNewz Archive") || result.Body.Contains("WorldNewzs Editorial Desk")
                    ? TimeSpan.FromMinutes(15)
                    : TimeSpan.FromMinutes(60);
                _cache.Set(cacheKey, result, cacheDuration);
            }

            return result;
        }

        public async Task<NewsApiFetchResult> FetchCombinedNewsAsync(NewsQueryContext context)
        {
            var cacheKey = $"news_api_combined_cache_{context.Query}_{context.Category}_{context.Country}_{context.Language}_{context.Page}_{context.PageSize}_{context.IsTopHeadlines}_{context.Source}";
            if (_cache.TryGetValue(cacheKey, out NewsApiFetchResult? cachedResult) && cachedResult != null)
            {
                Console.WriteLine($"[NewsApiService] Combined Cache HIT for key: {cacheKey}");
                return cachedResult;
            }

            var taskNews = TryNewsApiAsync(context);
            var taskWorld = TryWorldNewsApiAsync(context);
            var taskDataIo = _newsDataIoService.IsConfigured
                ? _newsDataIoService.FetchNewsAsync(context)
                : Task.FromResult(new NewsApiFetchResult(false, "", null));

            await Task.WhenAll(taskNews, taskWorld, taskDataIo);

            var combinedArticlesList = new System.Collections.Generic.List<JsonNode>();
            var seenUrls = new System.Collections.Generic.HashSet<string>(StringComparer.OrdinalIgnoreCase);
            int totalResults = 0;

            void AppendArticlesFromResult(NewsApiFetchResult fetchRes)
            {
                if (!fetchRes.Success || string.IsNullOrWhiteSpace(fetchRes.Body)) return;
                try
                {
                    using var doc = JsonDocument.Parse(fetchRes.Body);
                    if (doc.RootElement.TryGetProperty("articles", out var arts) && arts.ValueKind == JsonValueKind.Array)
                    {
                        totalResults += doc.RootElement.TryGetProperty("totalResults", out var tr) && tr.ValueKind == JsonValueKind.Number ? tr.GetInt32() : 0;
                        foreach (var a in arts.EnumerateArray())
                        {
                            var artUrl = a.TryGetProperty("url", out var u) && u.ValueKind == JsonValueKind.String ? u.GetString() : null;
                            if (!string.IsNullOrWhiteSpace(artUrl) && !seenUrls.Add(artUrl))
                                continue;
                            combinedArticlesList.Add(JsonNode.Parse(a.GetRawText())!);
                        }
                    }
                }
                catch
                {
                    // Ignore malformed provider response
                }
            }

            AppendArticlesFromResult(taskNews.Result);
            AppendArticlesFromResult(taskWorld.Result);
            AppendArticlesFromResult(taskDataIo.Result);

            var sortedArticles = combinedArticlesList.OrderBy(a => 
            {
                if (a is JsonObject obj && obj.TryGetPropertyValue("urlToImage", out var img) && img is JsonValue val && val.TryGetValue<string>(out var url))
                {
                    if (!string.IsNullOrWhiteSpace(url)) return 0;
                }
                return 1;
            }).ToList();

            var finalCombinedArray = new JsonArray();
            foreach(var a in sortedArticles) finalCombinedArray.Add(a);

            if (combinedArticlesList.Count == 0)
            {
                Console.WriteLine("[NewsApiService] Combined news list is empty from NewsAPI/WorldNewsAPI. Trying GNews live fallback...");
                var gnewsResult = await TryGNewsApiAsync(context);
                if (gnewsResult.Success)
                {
                    _cache.Set(cacheKey, gnewsResult, TimeSpan.FromMinutes(60));
                    return gnewsResult;
                }

                var backupEnabled = string.Equals(Environment.GetEnvironmentVariable("ENABLE_SAURAVTECH_BACKUP"), "true", StringComparison.OrdinalIgnoreCase);
                if (backupEnabled)
                {
                    Console.WriteLine("[NewsApiService] Combined news list is empty. Trying SauravTech backup...");
                    var backupResult = await TrySauravTechBackupAsync(context);
                    if (backupResult.Success)
                    {
                        _cache.Set(cacheKey, backupResult, TimeSpan.FromMinutes(60));
                        return backupResult;
                    }
                }

                var dbFallback = await GetDatabaseFallbackResult(context);
                if (dbFallback.Success)
                {
                    _cache.Set(cacheKey, dbFallback, TimeSpan.FromMinutes(15));
                    return dbFallback;
                }
            }

            var resultObject = new JsonObject
            {
                ["status"] = "ok",
                ["totalResults"] = totalResults,
                ["articles"] = finalCombinedArray,
                ["queryUsed"] = "Combined APIs"
            };

            var result = new NewsApiFetchResult(true, resultObject.ToJsonString(), 200);

            if (combinedArticlesList.Count > 0 && (taskNews.Result.Success || taskWorld.Result.Success || taskDataIo.Result.Success))
            {
                _cache.Set(cacheKey, result, TimeSpan.FromMinutes(60));
            }

            return result;
        }

        private async Task<NewsApiFetchResult> TryNewsApiAsync(NewsQueryContext context)
        {
            if (string.IsNullOrWhiteSpace(_newsApiKey))
                return new NewsApiFetchResult(false, "{\"error\": \"Missing NEWS_API_KEY\"}", 500);

            string url;
            string langParam = $"language={context.Language ?? "en"}";
            string pageParam = $"page={context.Page}&pageSize={context.PageSize}&apiKey={_newsApiKey}";
            bool hasTextQuery = !string.IsNullOrWhiteSpace(context.Query);

            if (context.IsTopHeadlines)
            {
                string categoryPart = !string.IsNullOrEmpty(context.Category) && !context.Category.Equals("general", StringComparison.OrdinalIgnoreCase)
                    ? $"category={context.Category}"
                    : "";
                
                string countryPart = !string.IsNullOrEmpty(context.Country) ? $"country={context.Country}" : "";
                string queryPart = hasTextQuery ? $"q={Uri.EscapeDataString(context.Query!)}" : "";

                var parts = new[] { categoryPart, countryPart, queryPart }.Where(p => !string.IsNullOrEmpty(p));
                string combined = parts.Any() ? string.Join("&", parts) + "&" : "";

                url = $"https://newsapi.org/v2/top-headlines?{combined}{pageParam}";
            }
            else if (hasTextQuery)
            {
                url = $"https://newsapi.org/v2/everything?q={Uri.EscapeDataString(context.Query!)}&{langParam}&sortBy=relevancy&{pageParam}";
            }
            else
            {
                url = $"https://newsapi.org/v2/top-headlines?{langParam}&{pageParam}";
            }

            Console.WriteLine($"[NewsAPI URL] {RedactApiKey(url)}");

            var sw = Stopwatch.StartNew();
            using var request = new HttpRequestMessage(HttpMethod.Get, url);
            // Required User-Agent by NewsAPI
            request.Headers.Add("User-Agent", "WorldNewzWebAPI/1.0");
            
            var response = await _httpClient.SendAsync(request);
            sw.Stop();
            var responseBody = await response.Content.ReadAsStringAsync();
            _telemetry.RecordProviderCall("NewsAPI", response.IsSuccessStatusCode, (int)response.StatusCode, sw.ElapsedMilliseconds);

            if (!response.IsSuccessStatusCode)
            {
                if ((int)response.StatusCode == 429 || (int)response.StatusCode == 402)
                    _telemetry.SetProviderSuspension("NewsAPI", DateTime.UtcNow.AddHours(1));
                else if ((int)response.StatusCode == 401 || (int)response.StatusCode == 403 || (int)response.StatusCode == 500)
                    _telemetry.SetProviderSuspension("NewsAPI", DateTime.UtcNow.AddHours(24));
                return new NewsApiFetchResult(false, responseBody, (int)response.StatusCode);
            }

            _telemetry.SetProviderSuspension("NewsAPI", null);
            return new NewsApiFetchResult(true, AddQueryUsedField(responseBody, RedactApiKey(url)), (int)response.StatusCode);
        }

        private async Task<NewsApiFetchResult> TrySauravTechBackupAsync(NewsQueryContext context)
        {
            try
            {
                var categoryMap = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
                {
                    { "discover", "general" },
                    { "sports", "sports" },
                    { "money", "business" },
                    { "weather", "health" }, 
                    { "shopping", "entertainment" },
                    { "politics", "general" },
                    { "technology", "technology" },
                    { "business", "business" },
                    { "science-health", "science" },
                    { "lifestyle", "general" },
                    { "education", "general" },
                    { "entertainment", "entertainment" },
                    { "food", "health" },
                    { "travel", "general" },
                    { "gaming", "technology" },
                    { "cartoons", "entertainment" },
                    { "services", "general" }
                };

                var cat = "general";
                if (!string.IsNullOrEmpty(context.Category) && categoryMap.TryGetValue(context.Category, out var mappedCat))
                {
                    cat = mappedCat;
                }
                else if (!string.IsNullOrEmpty(context.Query))
                {
                    var q = context.Query.ToLowerInvariant();
                    if (q.Contains("politics") || q.Contains("election")) cat = "general";
                    else if (q.Contains("science") || q.Contains("health") || q.Contains("medical")) cat = "science";
                    else if (q.Contains("business") || q.Contains("finance") || q.Contains("stock") || q.Contains("money")) cat = "business";
                    else if (q.Contains("tech") || q.Contains("comput") || q.Contains("software")) cat = "technology";
                    else if (q.Contains("sports") || q.Contains("cricket") || q.Contains("football")) cat = "sports";
                    else if (q.Contains("entertain") || q.Contains("movie") || q.Contains("music")) cat = "entertainment";
                }

                var country = string.Equals(context.Country, "in", StringComparison.OrdinalIgnoreCase) ? "in" : "us";
                if (!string.IsNullOrEmpty(context.Query) && (context.Query.Contains("India", StringComparison.OrdinalIgnoreCase) || context.Query.Contains("Hyderabad", StringComparison.OrdinalIgnoreCase) || context.Query.Contains("Telangana", StringComparison.OrdinalIgnoreCase)))
                {
                    country = "in";
                    cat = "general";
                }
                var url = $"https://saurav.tech/NewsAPI/top-headlines/category/{cat}/{country}.json";

                Console.WriteLine($"[SauravTech NewsAPI Backup URL] {url}");

                var sw = Stopwatch.StartNew();
                using var request = new HttpRequestMessage(HttpMethod.Get, url);
                var response = await _httpClient.SendAsync(request);
                sw.Stop();
                var responseBody = await response.Content.ReadAsStringAsync();
                _telemetry.RecordProviderCall("SauravTech", response.IsSuccessStatusCode, (int)response.StatusCode, sw.ElapsedMilliseconds);

                if (!response.IsSuccessStatusCode)
                {
                    return new NewsApiFetchResult(false, responseBody, (int)response.StatusCode);
                }

                return new NewsApiFetchResult(true, AddQueryUsedField(responseBody, url, context.Category ?? context.Query ?? "general"), (int)response.StatusCode);
            }
            catch (Exception ex)
            {
                return new NewsApiFetchResult(false, $"{{\"error\": \"SauravTech backup failed: {ex.Message}\"}}", 500);
            }
        }

        private async Task<NewsApiFetchResult> TryWorldNewsApiAsync(NewsQueryContext context)
        {
            if (string.IsNullOrWhiteSpace(_worldNewsApiKey))
                return new NewsApiFetchResult(false, "{\"error\": \"Missing WORLDNEWS_API_KEY\"}", 500);

            // WorldNewsAPI mappings
            int offset = (context.Page - 1) * context.PageSize;
            int number = context.PageSize;
            
            bool hasTextQuery = !string.IsNullOrWhiteSpace(context.Query);
            string url;

            if (context.IsTopHeadlines)
            {
                // For Top Headlines
                string cty = !string.IsNullOrWhiteSpace(context.Country) ? context.Country : "us"; // WorldNewsApi needs a valid country here
                url = $"https://api.worldnewsapi.com/top-news?api-key={_worldNewsApiKey}&source-country={cty}&language={context.Language ?? "en"}";
            }
            else
            {
                // For Everything/Search
                string textPart = hasTextQuery ? $"&text={Uri.EscapeDataString(context.Query!)}" : "";
                string cty = !string.IsNullOrWhiteSpace(context.Country) ? $"&source-countries={context.Country}" : "";
                
                url = $"https://api.worldnewsapi.com/search-news?api-key={_worldNewsApiKey}{textPart}{cty}&language={context.Language ?? "en"}&offset={offset}&number={number}";
            }

            Console.WriteLine($"[WorldNewsAPI URL] {RedactApiKey(url)}");

            var sw = Stopwatch.StartNew();
            using var request = new HttpRequestMessage(HttpMethod.Get, url);
            var response = await _httpClient.SendAsync(request);
            sw.Stop();
            var responseBody = await response.Content.ReadAsStringAsync();
            _telemetry.RecordProviderCall("WorldNewsAPI", response.IsSuccessStatusCode, (int)response.StatusCode, sw.ElapsedMilliseconds);

            if (!response.IsSuccessStatusCode)
            {
                if ((int)response.StatusCode == 429 || (int)response.StatusCode == 402)
                    _telemetry.SetProviderSuspension("WorldNewsAPI", DateTime.UtcNow.AddHours(1));
                else if ((int)response.StatusCode == 401 || (int)response.StatusCode == 403 || (int)response.StatusCode == 500)
                    _telemetry.SetProviderSuspension("WorldNewsAPI", DateTime.UtcNow.AddHours(24));
                return new NewsApiFetchResult(false, responseBody, (int)response.StatusCode);
            }

            _telemetry.SetProviderSuspension("WorldNewsAPI", null);
            // Map WorldNewsAPI response to NewsAPI schema
            return new NewsApiFetchResult(true, MapWorldNewsApiToNewsApiSchema(responseBody, RedactApiKey(url), context.IsTopHeadlines), (int)response.StatusCode);
        }

        private static string MapWorldNewsApiToNewsApiSchema(string jsonString, string queryUsed, bool isTopHeadlines)
        {
            try
            {
                using var document = JsonDocument.Parse(jsonString);
                var root = document.RootElement;
                
                var newArticles = new JsonArray();
                int totalResults = 0;

                if (isTopHeadlines)
                {
                    // /top-news endpoint returns { top_news: [ { news: [ {...} ] } ] }
                    if (root.TryGetProperty("top_news", out var topNews) && topNews.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var cluster in topNews.EnumerateArray())
                        {
                            if (cluster.TryGetProperty("news", out var clusterNews) && clusterNews.ValueKind == JsonValueKind.Array)
                            {
                                foreach (var article in clusterNews.EnumerateArray())
                                {
                                    newArticles.Add(MapArticleNode(article));
                                    totalResults++;
                                }
                            }
                        }
                    }
                }
                else
                {
                    // /search-news endpoint returns { available: X, news: [ {...} ] }
                    if (root.TryGetProperty("available", out var available))
                    {
                        totalResults = available.GetInt32();
                    }

                    if (root.TryGetProperty("news", out var newsArray) && newsArray.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var article in newsArray.EnumerateArray())
                        {
                            newArticles.Add(MapArticleNode(article));
                        }
                    }
                }

                var resultObject = new JsonObject
                {
                    ["status"] = "ok",
                    ["totalResults"] = totalResults,
                    ["articles"] = newArticles,
                    ["queryUsed"] = queryUsed // keep standard for UI
                };

                return resultObject.ToJsonString();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Error Mapping WorldNewsAPI] {ex.Message}");
                return jsonString; // Fallback to raw if logic fails
            }
        }

        private static JsonObject MapArticleNode(JsonElement article)
        {
            var authorStr = article.TryGetProperty("authors", out var authors) && authors.ValueKind == JsonValueKind.Array && authors.GetArrayLength() > 0
                                ? authors[0].GetString() 
                                : article.TryGetProperty("author", out var authorEl) ? authorEl.GetString() : null;

            return new JsonObject
            {
                ["source"] = new JsonObject { 
                    ["id"] = null, 
                    ["name"] = article.TryGetProperty("source_country", out var srcCountry) ? $"WorldNewsAPI ({srcCountry.GetString()})" : "WorldNewsAPI" 
                },
                ["author"] = authorStr,
                ["title"] = article.TryGetProperty("title", out var title) ? title.GetString() : null,
                ["description"] = article.TryGetProperty("summary", out var desc) ? desc.GetString() : article.TryGetProperty("text", out var text) ? text.GetString() : null,
                ["url"] = article.TryGetProperty("url", out var url) ? url.GetString() : null,
                ["urlToImage"] = article.TryGetProperty("image", out var image) ? image.GetString() : null,
                ["publishedAt"] = article.TryGetProperty("publish_date", out var pub) ? pub.GetString() : null,
                ["content"] = article.TryGetProperty("text", out var content) ? content.GetString() : null
            };
        }

        private static string AddQueryUsedField(string json, string queryUsed, string category = "general")
        {
            try
            {
                var node = JsonNode.Parse(json) as JsonObject;
                if (node != null)
                {
                    node["queryUsed"] = queryUsed;
                    if (node.TryGetPropertyValue("articles", out var articlesNode) && articlesNode is JsonArray arr)
                    {
                        foreach (var item in arr)
                        {
                            if (item is JsonObject articleObj)
                            {
                                string? currentImg = articleObj["urlToImage"]?.ToString();
                                if (string.IsNullOrWhiteSpace(currentImg) || currentImg.Equals("null", StringComparison.OrdinalIgnoreCase))
                                {
                                    string title = articleObj["title"]?.ToString() ?? "";
                                    articleObj["urlToImage"] = GetCategoryFallbackImageUrl(category, title);
                                }
                            }
                        }
                    }
                    return node.ToJsonString();
                }
            }
            catch
            {
                // Ignore
            }

            return json;
        }

        private static readonly string[] TechPool = new[]
        {
            "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?auto=format&fit=crop&w=800&q=80"
        };

        private static readonly string[] BusinessPool = new[]
        {
            "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=800&q=80"
        };

        private static readonly string[] SciencePool = new[]
        {
            "https://images.unsplash.com/photo-1507668077129-56e32842fceb?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&w=800&q=80"
        };

        private static readonly string[] SportsPool = new[]
        {
            "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1517649763962-0c623266010b?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=800&q=80"
        };

        private static readonly string[] EntertainmentPool = new[]
        {
            "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1499364615650-ec38552f4f34?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80"
        };

        private static readonly string[] GeneralPool = new[]
        {
            "https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1444653614773-995cb1ef9efa?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1526470608268-f674ce90ebd4?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1476242906366-d816472b67ed?auto=format&fit=crop&w=800&q=80"
        };

        public static string GetCategoryFallbackImageUrl(string category, string title, int indexOffset = 0)
        {
            string cat = (category ?? "").ToLower();
            string t = (title ?? "").ToLower();

            string[] pool = GeneralPool;

            if (cat.Contains("tech") || t.Contains("ai") || t.Contains("robot") || t.Contains("tech") || t.Contains("software") || t.Contains("cyber"))
                pool = TechPool;
            else if (cat.Contains("busin") || cat.Contains("econ") || cat.Contains("money") || t.Contains("market") || t.Contains("stock") || t.Contains("bank") || t.Contains("trade"))
                pool = BusinessPool;
            else if (cat.Contains("scien") || cat.Contains("health") || cat.Contains("med") || t.Contains("health") || t.Contains("doctor") || t.Contains("space") || t.Contains("nasa"))
                pool = SciencePool;
            else if (cat.Contains("sport") || t.Contains("match") || t.Contains("game") || t.Contains("cup") || t.Contains("league") || t.Contains("cricket") || t.Contains("football"))
                pool = SportsPool;
            else if (cat.Contains("enter") || cat.Contains("movie") || cat.Contains("music") || t.Contains("film") || t.Contains("actor") || t.Contains("cinema"))
                pool = EntertainmentPool;

            int hash = 0;
            if (!string.IsNullOrEmpty(title))
            {
                foreach (char c in title) hash = (hash * 31) + c;
            }
            int seed = Math.Abs(hash) + indexOffset;
            return pool[seed % pool.Length];
        }
    }
}
