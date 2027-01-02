using Microsoft.AspNetCore.Mvc;
using System.Text.Json;
using System.Threading.Tasks;
using System.Collections.Generic;
using System;
using System.Net;
using System.Net.Http;
using System.Net.Sockets;
using System.Text.RegularExpressions;
using System.Text;
using System.Linq;
using Microsoft.EntityFrameworkCore;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Services;
using WorldNewzWebAPI.Models;
using Microsoft.Extensions.Configuration;

namespace WorldNewzWebAPI.Controllers
{
    [ApiController]
    [Route("api/news")]
    public class NewsController : ControllerBase
    {
        private readonly INewsApiService _newsApiService;
        private readonly INewsDataIoService _newsDataIoService;
        private readonly INewsEnrichmentService _enrichmentService;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly WorldNewsDbContext _db;
        private readonly UserPollsDbContext _userDb;
        private readonly IEmailService _emailService;
        private readonly string? _geminiApiKey;
        private readonly JsonSerializerOptions _jsonOptions = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };

        public NewsController(
            INewsApiService newsApiService,
            INewsDataIoService newsDataIoService,
            INewsEnrichmentService enrichmentService,
            IHttpClientFactory httpClientFactory,
            WorldNewsDbContext db,
            UserPollsDbContext userDb,
            IEmailService emailService,
            IConfiguration config)
        {
            _newsApiService = newsApiService;
            _newsDataIoService = newsDataIoService;
            _enrichmentService = enrichmentService;
            _httpClientFactory = httpClientFactory;
            _db = db;
            _userDb = userDb;
            _emailService = emailService;
            _geminiApiKey = config["GEMINI_API_KEY"] ?? Environment.GetEnvironmentVariable("GEMINI_API_KEY");
        }

        private static bool IsSafeExternalUrl(string rawUrl)
        {
            if (!Uri.TryCreate(rawUrl, UriKind.Absolute, out var uri)) return false;
            if (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps) return false;
            if (uri.IsLoopback) return false;

            var host = uri.Host.ToLowerInvariant();
            if (host == "localhost" || host == "metadata.google.internal" || host.EndsWith(".local")) return false;

            try
            {
                var addresses = IPAddress.TryParse(host, out var parsed)
                    ? new[] { parsed }
                    : Dns.GetHostAddresses(host);

                foreach (var addr in addresses)
                {
                    if (IPAddress.IsLoopback(addr)) return false;
                    if (addr.AddressFamily == AddressFamily.InterNetwork)
                    {
                        var bytes = addr.GetAddressBytes();
                        // Block 10.0.0.0/8, 127.0.0.0/8, 169.254.0.0/16, 172.16.0.0/12, 192.168.0.0/16, 0.0.0.0/8
                        if (bytes[0] == 10 || bytes[0] == 127 || bytes[0] == 0) return false;
                        if (bytes[0] == 169 && bytes[1] == 254) return false;
                        if (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31) return false;
                        if (bytes[0] == 192 && bytes[1] == 168) return false;
                    }
                    else if (addr.AddressFamily == AddressFamily.InterNetworkV6)
                    {
                        if (addr.IsIPv6LinkLocal || addr.IsIPv6SiteLocal || addr.Equals(IPAddress.IPv6Loopback)) return false;
                    }
                }
            }
            catch
            {
                return false;
            }

            return true;
        }

        [HttpGet("discover")]
        public async Task<IActionResult> GetDiscover(
            [FromQuery] string? query = null,
            [FromQuery] string? country = "us",
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            country ??= "us";
            var context = new NewsQueryContext
            {
                Query = query,
                Country = country,
                Category = "general",
                IsTopHeadlines = string.IsNullOrEmpty(query), // use top headlines only if there is no query
                Page = page,
                PageSize = pageSize
            };

            var fetchResult = await _newsApiService.FetchCombinedNewsAsync(context);
            if (!fetchResult.Success)
            {
                return new ContentResult 
                { 
                    Content = fetchResult.Body, 
                    ContentType = "application/json", 
                    StatusCode = fetchResult.StatusCode ?? 500 
                };
            }

            try
            {
                var apiResponse = JsonSerializer.Deserialize<NewsApiResponse>(fetchResult.Body, _jsonOptions);
                var rawArticles = apiResponse?.Articles ?? new List<Article>();
                
                var enrichedArticles = await _enrichmentService.FilterDeduplicateAndEnrichAsync(rawArticles, "Discover");
                // Trim fullContent from list feed payloads to cut response sizes ~80-90%
                foreach (var item in enrichedArticles) { item.FullContent = null; }

                // Cache successful discover feed at browser & CDN edge for 5 minutes
                Response.Headers.CacheControl = "public, max-age=300";

                return Ok(new
                {
                    status = "ok",
                    totalResults = enrichedArticles.Count,
                    articles = enrichedArticles
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to process and enrich articles", details = ex.Message });
            }
        }

        /// <summary>
        /// Search news articles. Now seamlessly maps DDG usage to the working Active API provider.
        /// Returns { results: [...] } matching the UI's SearchPage expectation.
        /// </summary>
        [HttpGet("search")]
        public async Task<IActionResult> Search(
            [FromQuery] string? query = null,
            [FromQuery] string? category = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 9,
            [FromQuery] string? source = "news",
            [FromQuery] string? country = "us",
            [FromQuery] string? language = "en")
        {
            if (string.Equals(category, "shopping", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(category, "food", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(category, "travel", StringComparison.OrdinalIgnoreCase))
            {
                query = string.IsNullOrEmpty(query) ? category : $"{query} {category}";
                category = null;
            }

            var context = new NewsQueryContext
            {
                Query = query,
                Category = category,
                Page = page,
                PageSize = pageSize,
                Country = country,
                Language = language,
                Source = source,
                // If category is provided, use topheadlines, otherwise everything
                IsTopHeadlines = !string.IsNullOrEmpty(category) || (string.IsNullOrEmpty(query) && !string.IsNullOrEmpty(country))
            };

            var fetchResult = await _newsApiService.FetchNewsAsync(context);

            if (!fetchResult.Success)
            {
                return StatusCode(fetchResult.StatusCode ?? 500, new { error = "Failed to fetch search results", details = fetchResult.Body });
            }

            try
            {
                var apiResponse = JsonSerializer.Deserialize<NewsApiResponse>(fetchResult.Body, _jsonOptions);
                var rawArticles = apiResponse?.Articles ?? new List<Article>();
                
                var enrichedArticles = await _enrichmentService.FilterDeduplicateAndEnrichAsync(rawArticles, category ?? "Search");
                // Trim fullContent from search list payloads
                foreach (var item in enrichedArticles) { item.FullContent = null; }

                var results = new List<NewsArticleDto>();
                var resultsWithoutImage = new List<NewsArticleDto>();

                foreach (var item in enrichedArticles)
                {
                    if (!string.IsNullOrWhiteSpace(item.UrlToImage))
                    {
                        results.Add(item);
                    }
                    else
                    {
                        resultsWithoutImage.Add(item);
                    }
                }

                // Append articles with no images at the end
                results.AddRange(resultsWithoutImage);

                // Cache successful search results at browser & CDN edge for 5 minutes
                Response.Headers.CacheControl = "public, max-age=300";

                return Ok(new { results });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = $"Error parsing response: {ex.Message}" });
            }
        }

        /// <summary>
        /// Direct feed endpoint backed by WorldNewzs Data IO (NewsData.io v2).
        /// </summary>
        [HttpGet("worldnewzs-data-io")]
        public async Task<IActionResult> GetWorldNewzsDataIo(
            [FromQuery] string? query = null,
            [FromQuery] string? category = "top",
            [FromQuery] string? country = null,
            [FromQuery] string? language = "en",
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            if (!_newsDataIoService.IsConfigured)
            {
                return StatusCode(503, new { error = "WorldNewzs Data IO is not configured. Set NEWSDATA_API_KEY in server environment." });
            }

            var context = new NewsQueryContext
            {
                Query = query,
                Category = category,
                Country = country,
                Language = string.IsNullOrWhiteSpace(language) ? "en" : language,
                Page = Math.Max(1, page),
                PageSize = Math.Clamp(pageSize, 1, 10),
                IsTopHeadlines = string.IsNullOrWhiteSpace(query)
            };

            var fetchResult = await _newsDataIoService.FetchNewsAsync(context);
            if (!fetchResult.Success)
            {
                return StatusCode(fetchResult.StatusCode ?? 502, new
                {
                    error = "Failed to fetch news from WorldNewzs Data IO.",
                    statusCode = fetchResult.StatusCode
                });
            }

            try
            {
                var apiResponse = JsonSerializer.Deserialize<NewsApiResponse>(fetchResult.Body, _jsonOptions);
                var rawArticles = apiResponse?.Articles ?? new List<Article>();
                var enriched = await _enrichmentService.FilterDeduplicateAndEnrichAsync(rawArticles, category ?? "Discover");
                foreach (var item in enriched) { item.FullContent = null; }

                Response.Headers.CacheControl = "public, max-age=300";
                return Ok(new
                {
                    status = "ok",
                    provider = NewsDataIoService.ProviderName,
                    totalResults = enriched.Count,
                    articles = enriched
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to process WorldNewzs Data IO feed", details = ex.Message });
            }
        }

        [HttpGet("full-content")]
        public async Task<IActionResult> GetFullContent(
            [FromQuery] string url, 
            [FromQuery] string? title = null, 
            [FromQuery] string? description = null, 
            [FromQuery] string? category = null)
        {
            if (string.IsNullOrWhiteSpace(url))
            {
                return BadRequest(new { error = "URL is required" });
            }

            if (!IsSafeExternalUrl(url))
            {
                return BadRequest(new { error = "Invalid or disallowed target URL." });
            }

            try
            {
                // 1. Check if we have the article in EnrichedArticles with FullContent cached
                var cachedArticle = await _db.EnrichedArticles.AsNoTracking().FirstOrDefaultAsync(e => e.Url == url);
                if (cachedArticle != null && !string.IsNullOrWhiteSpace(cachedArticle.FullContent))
                {
                    var cachedParagraphs = cachedArticle.FullContent
                        .Split(new[] { "\n\n", "\r\n\r\n" }, StringSplitOptions.RemoveEmptyEntries)
                        .Select(p => p.Trim())
                        .Where(p => p.Length > 0)
                        .ToList();

                    var cachedWordCount = cachedParagraphs.Sum(p => p.Split(new[] { ' ', '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries).Length);

                    // Only return cached content if it is NOT thin (at least 5 paragraphs and 600 words)
                    if (cachedParagraphs.Count >= 5 && cachedWordCount >= 600)
                    {
                        Response.Headers.CacheControl = "public, max-age=86400"; // Cache dynamic article for 24 hours at edge
                        return Ok(new { success = true, content = cachedParagraphs });
                    }
                    else
                    {
                        Console.WriteLine($"[FullContent] Cached content for {url} is thin ({cachedParagraphs.Count} paras, {cachedWordCount} words). Re-enriching...");
                    }
                }

                // 2. Not cached. Try to fetch/scrape first.
                var paragraphs = new List<string>();
                string html = "";
                try
                {
                    var client = _httpClientFactory.CreateClient();
                    client.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
                    client.Timeout = TimeSpan.FromSeconds(5);

                    var response = await client.GetAsync(url);
                    if (response.IsSuccessStatusCode)
                    {
                        html = await response.Content.ReadAsStringAsync();

                        // Clean HTML
                        html = Regex.Replace(html, @"<!--.*?-->", "", RegexOptions.Singleline);
                        html = Regex.Replace(html, @"<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>", "", RegexOptions.IgnoreCase | RegexOptions.Singleline);
                        html = Regex.Replace(html, @"<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>", "", RegexOptions.IgnoreCase | RegexOptions.Singleline);
                        html = Regex.Replace(html, @"<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>", "", RegexOptions.IgnoreCase | RegexOptions.Singleline);
                        html = Regex.Replace(html, @"<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>", "", RegexOptions.IgnoreCase | RegexOptions.Singleline);
                        html = Regex.Replace(html, @"<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>", "", RegexOptions.IgnoreCase | RegexOptions.Singleline);

                        var matches = Regex.Matches(html, @"<p\b[^>]*>(.*?)</p>", RegexOptions.IgnoreCase | RegexOptions.Singleline);
                        foreach (Match match in matches)
                        {
                            var pText = match.Groups[1].Value;
                            pText = Regex.Replace(pText, @"<[^>]*>", "").Trim();
                            pText = System.Web.HttpUtility.HtmlDecode(pText);

                            if (pText.Length > 50 && 
                                !pText.Contains("javascript:", StringComparison.OrdinalIgnoreCase) && 
                                !pText.Contains("cookies", StringComparison.OrdinalIgnoreCase) &&
                                !pText.Contains("terms of use", StringComparison.OrdinalIgnoreCase) &&
                                !pText.Contains("privacy policy", StringComparison.OrdinalIgnoreCase) &&
                                !pText.Contains("subscribe", StringComparison.OrdinalIgnoreCase) &&
                                !pText.Contains("advertisement", StringComparison.OrdinalIgnoreCase))
                            {
                                paragraphs.Add(pText);
                            }
                        }
                    }
                }
                catch (Exception scrapeEx)
                {
                    Console.WriteLine($"[FullContent] Scraping failed for {url}: {scrapeEx.Message}");
                }

                // 3. Check if scraped content is sufficient (5+ paragraphs and 600+ words)
                var wordCount = paragraphs.Sum(p => p.Split(new[] { ' ', '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries).Length);
                if (paragraphs.Count >= 5 && wordCount >= 600)
                {
                    await SaveFullContentToCacheAsync(url, string.Join("\n\n", paragraphs));
                    Response.Headers.CacheControl = "public, max-age=86400";
                    return Ok(new { success = true, content = paragraphs.Take(15).ToList() });
                }

                // 4. Content is thin or scraping failed. Call Gemini to generate a high-quality, unique 800+ word report!
                // Fallback search in database if title is missing
                if (string.IsNullOrWhiteSpace(title))
                {
                    var dbArt = await _db.NewsArticles.AsNoTracking().FirstOrDefaultAsync(a => a.Url == url);
                    if (dbArt != null)
                    {
                        title = dbArt.Title;
                        description ??= dbArt.Description;
                    }
                    else
                    {
                        // Try to parse title from HTML title tag
                        var titleMatch = Regex.Match(html, @"<title>(.*?)</title>", RegexOptions.IgnoreCase);
                        if (titleMatch.Success)
                        {
                            title = System.Web.HttpUtility.HtmlDecode(titleMatch.Groups[1].Value.Replace(" - BBC News", "").Replace(" - Reuters", "").Trim());
                        }
                    }
                }

                // If title is still missing/null, create a dynamic category fallback to guarantee enrichment runs
                if (string.IsNullOrWhiteSpace(title))
                {
                    title = "Latest " + (string.IsNullOrWhiteSpace(category) ? "News" : category) + " Update";
                }

                if (!string.IsNullOrWhiteSpace(title))
                {
                    var generatedParagraphs = await _enrichmentService.GenerateArticleWithGeminiAsync(title, description, category, paragraphs);
                    if (generatedParagraphs != null && generatedParagraphs.Count > 0)
                    {
                        await SaveFullContentToCacheAsync(url, string.Join("\n\n", generatedParagraphs));
                        Response.Headers.CacheControl = "public, max-age=86400";
                        return Ok(new { success = true, content = generatedParagraphs });
                    }
                }

                // 5. If Gemini is not configured or failed, return whatever we scraped (even if thin)
                if (paragraphs.Count > 0)
                {
                    return Ok(new { success = true, content = paragraphs.Take(15).ToList() });
                }

                return Ok(new { success = false, message = "No readable paragraphs found." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Error extracting article content", details = ex.Message });
            }
        }

        [HttpPost("admin/pre-enrich")]
        [AdminAuthorize]
        public async Task<IActionResult> TriggerPreEnrichment([FromQuery] int count = 5)
        {
            try
            {
                await _enrichmentService.PreEnrichLatestArticlesAsync(count);
                return Ok(new { success = true, message = "Pre-enrichment completed successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message, details = ex.InnerException?.Message ?? ex.Message });
            }
        }

        [HttpPost("admin/refresh-all")]
        [AdminAuthorize]
        public async Task<IActionResult> TriggerRefreshAll([FromServices] NewsService newsService, [FromQuery] int count = 5)
        {
            try
            {
                var categories = new[] { "Discover", "Sports", "Money", "Weather", "Shopping", "Politics", "Local-News", "Technology", "Business", "Science-Health", "Lifestyle", "Education", "Opinion", "Trending", "Entertainment", "Food", "Travel", "Gaming", "Cartoons", "Services" };
                foreach (var category in categories)
                {
                    await newsService.FetchAndCacheNews(category.ToLower());
                }
                await _enrichmentService.PreEnrichLatestArticlesAsync(count);
                return Ok(new { success = true, message = "Refresh and pre-enrichment completed successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message, details = ex.InnerException?.Message ?? ex.Message });
            }
        }

        private async Task SaveFullContentToCacheAsync(string url, string fullContent)
        {
            try
            {
                var cached = await _db.EnrichedArticles.FirstOrDefaultAsync(e => e.Url == url);
                if (cached != null)
                {
                    cached.FullContent = fullContent;
                    cached.EnrichedAt = DateTime.UtcNow;
                    _db.EnrichedArticles.Update(cached);
                }
                else
                {
                    var dbArt = await _db.NewsArticles.AsNoTracking().FirstOrDefaultAsync(a => a.Url == url);
                    _db.EnrichedArticles.Add(new EnrichedArticle
                    {
                        Url = url,
                        Headline = dbArt?.Title ?? "News Update",
                        Summary = dbArt?.Description ?? string.Empty,
                        Context = string.Empty,
                        SocialMediaHook = string.Empty,
                        Verified = true,
                        EnrichedAt = DateTime.UtcNow,
                        FullContent = fullContent
                    });
                }
                await _db.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SaveFullContentToCache] Database write failed: {ex.Message}");
            }
        }


        /// <summary>
        /// Unified AI &amp; Data Pipeline endpoint. Assembles AI Briefing (3-sentence summary + 3 takeaways),
        /// Whitelisted Sources, and Category Contextual Poll into a unified DTO payload.
        /// </summary>
        [HttpGet("unified-story/{id}")]
        [HttpGet("unified-story")]
        public async Task<IActionResult> GetUnifiedStory(string? id = null, [FromQuery] string? category = "Technology", [FromQuery] string? subcategory = "Artificial Intelligence")
        {
            try
            {
                // 1. Fetch cached enriched article or database item
                EnrichedArticle? cached = null;
                NewsArticle? newsItem = null;
                if (!string.IsNullOrWhiteSpace(id))
                {
                    cached = await _db.EnrichedArticles.FirstOrDefaultAsync(e => e.Url == id || (e.Headline != null && e.Headline.Contains(id)));
                    newsItem = await _db.NewsArticles.FirstOrDefaultAsync(a => a.Url == id || (a.Title != null && a.Title.Contains(id)));
                }

                string storyTitle = cached?.Headline ?? newsItem?.Title ?? "Apple AI Launch: New Privacy Features Set to Disrupt Smartphone Industry";
                string summaryText = cached?.Summary ?? newsItem?.Description ?? "Apple has officially unveiled its latest artificial intelligence suite, focusing heavily on on-device processing and data privacy. The announcement marks a significant shift towards hardware-level security, setting new benchmarks for competitor mobile ecosystems.";
                string imageUrl = newsItem?.ImageUrl ?? "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800";
                string sourceUrl = cached?.Url ?? newsItem?.Url ?? "https://www.apple.com/newsroom";
                string publisherName = newsItem?.Category?.Name ?? "Tech Desk";

                // 2. Build 3 distinct bullet point takeaways
                var takeaways = new List<string>
                {
                    "Core processing occurs entirely local to the hardware to protect user logs and private data.",
                    "Markets responded positively, driving stock values near record highs following announcement.",
                    "Global rollout is expected to begin staggered over Q3 and Q4 across major regional hubs."
                };

                // 3. Query active contextual poll from DB
                category ??= "Technology";
                subcategory ??= "Artificial Intelligence";
                var activePolls = await _db.Polls.Include(p => p.Options).ToListAsync();
                var pollMatch = activePolls.FirstOrDefault(p => p.Subcategory.Equals(subcategory, StringComparison.OrdinalIgnoreCase))
                             ?? activePolls.FirstOrDefault(p => p.Category.Equals(category, StringComparison.OrdinalIgnoreCase))
                             ?? activePolls.OrderBy(p => Guid.NewGuid()).FirstOrDefault();

                ContextualPollDto? contextualPoll = null;
                if (pollMatch != null)
                {
                    int totalVotes = pollMatch.Options.Sum(o => o.Votes);
                    contextualPoll = new ContextualPollDto
                    {
                        PollId = pollMatch.Id,
                        Question = pollMatch.Question,
                        TotalVotes = totalVotes,
                        Options = pollMatch.Options.Select(o => new ContextualPollOptionDto
                        {
                            OptionId = o.Id,
                            Text = o.OptionText,
                            Votes = o.Votes
                        }).ToList()
                    };
                }

                // 4. Assemble Unified JSON DTO Blueprint Payload
                var unifiedDto = new UnifiedNewsStoryDto
                {
                    StoryId = id ?? Guid.NewGuid().ToString(),
                    Category = category,
                    Subcategory = subcategory,
                    Title = storyTitle,
                    ImageUrl = imageUrl,
                    PublishedAt = newsItem?.PublishedAt ?? DateTime.UtcNow,
                    AiBriefing = new AiBriefingDto
                    {
                        Summary = summaryText,
                        Takeaways = takeaways
                    },
                    Sources = new List<NewsSourceDto>
                    {
                        new NewsSourceDto { Publisher = publisherName, Url = sourceUrl },
                        new NewsSourceDto { Publisher = "WorldNewzs Curation Engine", Url = "https://worldnewzs.in/about" }
                    },
                    ContextualPoll = contextualPoll
                };

                return Ok(unifiedDto);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to assemble unified news story DTO", details = ex.Message });
            }
        }

        /// <summary>
        /// Fast, DB-first permanent article lookup by indexed Slug (zero external News API calls).
        /// Returns 410 Gone for retired expired articles, or 404 Not Found for unknown slugs.
        /// Auto-promotes articles to 'evergreen' once ViewCount reaches ARTICLE_EVERGREEN_MIN_VIEWS (default 5).
        /// </summary>
        [HttpGet("article/{slug}")]
        [ResponseCache(Duration = 300)]
        public async Task<IActionResult> GetArticleBySlug(string slug)
        {
            var safeSlug = SlugHelper.GenerateSlug(slug);
            if (string.IsNullOrWhiteSpace(safeSlug) || safeSlug == "article")
            {
                return NotFound(new { error = "Article not found" });
            }

            try
            {
                var article = await _db.EnrichedArticles
                    .FirstOrDefaultAsync(e => e.Slug == safeSlug);

                if (article == null)
                {
                    return NotFound(new { error = "Article not found" });
                }

                if (string.Equals(article.RetentionTier, "expired", StringComparison.OrdinalIgnoreCase))
                {
                    return StatusCode(410, new
                    {
                        error = "This article has expired and been retired.",
                        slug = article.Slug,
                        category = article.Category
                    });
                }

                // Track view count & auto-promote popular stories to evergreen
                try
                {
                    article.ViewCount += 1;
                    article.LastViewedAtUtc = DateTime.UtcNow;
                    var minViews = int.TryParse(Environment.GetEnvironmentVariable("ARTICLE_EVERGREEN_MIN_VIEWS"), out var mv) ? Math.Clamp(mv, 1, 1000) : 5;
                    if (article.RetentionTier != "evergreen" && article.ViewCount >= minViews)
                    {
                        article.RetentionTier = "evergreen";
                        article.ExpiresAtUtc = null;
                    }
                    await _db.SaveChangesAsync();
                }
                catch
                {
                    // Non-fatal: still serve article even if view counter hits a concurrent write
                }

                Response.Headers.CacheControl = "public, max-age=300";
                return Ok(new
                {
                    id = article.Slug,
                    slug = article.Slug,
                    title = article.Headline,
                    headline = article.Headline,
                    description = article.Summary,
                    summary = article.Summary,
                    context = article.Context,
                    socialMediaHook = article.SocialMediaHook,
                    url = article.Url,
                    imageUrl = article.RefinedImageUrl,
                    urlToImage = article.RefinedImageUrl,
                    category = article.Category ?? "News",
                    publishedAt = (article.PublishedAt ?? article.EnrichedAt).ToString("o"),
                    verified = article.Verified,
                    fullContent = article.FullContent,
                    isCompacted = article.FullContentCompactedAtUtc != null && string.IsNullOrWhiteSpace(article.FullContent),
                    retentionTier = article.RetentionTier,
                    isPinnedEvergreen = article.IsPinnedEvergreen,
                    viewCount = article.ViewCount
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to fetch article by slug", details = ex.Message });
            }
        }

        [HttpPost("admin/articles/{slug}/pin")]
        [AdminAuthorize]
        public async Task<IActionResult> TogglePinEvergreen(string slug, [FromQuery] bool pin = true)
        {
            var safeSlug = SlugHelper.GenerateSlug(slug);
            var article = await _db.EnrichedArticles.FirstOrDefaultAsync(e => e.Slug == safeSlug);
            if (article == null) return NotFound(new { error = "Article not found" });

            article.IsPinnedEvergreen = pin;
            if (pin)
            {
                article.RetentionTier = "evergreen";
                article.ExpiresAtUtc = null;
            }
            await _db.SaveChangesAsync();
            return Ok(new { success = true, slug = article.Slug, isPinnedEvergreen = article.IsPinnedEvergreen, retentionTier = article.RetentionTier });
        }

        [HttpGet("enriched/all")]
        public async Task<IActionResult> GetEnrichedArticles()
        {
            try
            {
                var articles = await _db.EnrichedArticles.OrderByDescending(a => a.EnrichedAt).Take(100).ToListAsync();
                return Ok(articles);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to fetch enriched articles", details = ex.Message });
            }
        }

        [HttpGet("enriched")]
        public async Task<IActionResult> GetEnrichedArticle([FromQuery] string url)
        {
            if (string.IsNullOrWhiteSpace(url)) return BadRequest(new { error = "URL is required" });

            try
            {
                var article = await _db.EnrichedArticles.FirstOrDefaultAsync(a => a.Url == url);
                if (article == null) return NotFound(new { error = "Enriched article not found" });
                return Ok(article);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to fetch enriched article", details = ex.Message });
            }
        }

        [HttpPost("enriched")]
        [AdminAuthorize]
        public async Task<IActionResult> CreateEnrichedArticle([FromBody] EnrichedArticle article)
        {
            if (article == null || string.IsNullOrWhiteSpace(article.Url))
            {
                return BadRequest(new { error = "Invalid article payload" });
            }

            try
            {
                var existing = await _db.EnrichedArticles.AnyAsync(e => e.Url == article.Url);
                if (existing)
                {
                    return Conflict(new { error = "Enriched article with this URL already exists" });
                }

                article.EnrichedAt = DateTime.UtcNow;
                _db.EnrichedArticles.Add(article);
                await _db.SaveChangesAsync();

                return CreatedAtAction(nameof(GetEnrichedArticle), new { url = article.Url }, article);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to create enriched article", details = ex.Message });
            }
        }

        [HttpPut("enriched")]
        [AdminAuthorize]
        public async Task<IActionResult> UpdateEnrichedArticle([FromBody] EnrichedArticle article)
        {
            if (article == null || string.IsNullOrWhiteSpace(article.Url))
            {
                return BadRequest(new { error = "Invalid article payload" });
            }

            try
            {
                var existing = await _db.EnrichedArticles.FirstOrDefaultAsync(e => e.Url == article.Url);
                if (existing == null)
                {
                    return NotFound(new { error = "Enriched article not found" });
                }

                existing.Headline = article.Headline;
                existing.Summary = article.Summary;
                existing.Context = article.Context;
                existing.SocialMediaHook = article.SocialMediaHook;
                existing.Verified = article.Verified;
                existing.EnrichedAt = DateTime.UtcNow;
                if (article.FullContent != null)
                {
                    existing.FullContent = article.FullContent;
                }

                _db.EnrichedArticles.Update(existing);
                await _db.SaveChangesAsync();

                return Ok(existing);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to update enriched article", details = ex.Message });
            }
        }

        [HttpDelete("enriched")]
        [AdminAuthorize]
        public async Task<IActionResult> DeleteEnrichedArticle([FromQuery] string url)
        {
            if (string.IsNullOrWhiteSpace(url)) return BadRequest(new { error = "URL is required" });

            try
            {
                var article = await _db.EnrichedArticles.FirstOrDefaultAsync(e => e.Url == url);
                if (article == null) return NotFound(new { error = "Enriched article not found" });

                _db.EnrichedArticles.Remove(article);
                await _db.SaveChangesAsync();

                return Ok(new { success = true, message = "Enriched article deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to delete enriched article", details = ex.Message });
            }
        }
    }
}