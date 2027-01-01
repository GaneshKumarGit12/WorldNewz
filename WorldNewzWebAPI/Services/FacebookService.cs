using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;

namespace WorldNewzWebAPI.Services
{
    public class FacebookService
    {
        private readonly HttpClient _httpClient;
        private readonly WorldNewsDbContext _context;
        private readonly IConfiguration _config;

        private static readonly Regex AiKeywordRegex = new(
            @"\b(ai|a\.i\.|artificial intelligence|openai|chatgpt|gpt-\d+|gemini|claude|anthropic|llm|large language model|machine learning|deepmind|nvidia|copilot|mistral|llama|generative ai)\b",
            RegexOptions.IgnoreCase | RegexOptions.Compiled);

        public FacebookService(HttpClient httpClient, WorldNewsDbContext context, IConfiguration config)
        {
            _httpClient = httpClient;
            _context = context;
            _config = config;
        }

        public string GetGraphApiVersion()
        {
            var version = _config["FACEBOOK_GRAPH_API_VERSION"]
                          ?? Environment.GetEnvironmentVariable("FACEBOOK_GRAPH_API_VERSION")
                          ?? _config["META_GRAPH_API_VERSION"]
                          ?? Environment.GetEnvironmentVariable("META_GRAPH_API_VERSION")
                          ?? "v20.0";
            version = version.Trim();
            return Regex.IsMatch(version, @"^v\d+\.\d+$") ? version : "v20.0";
        }

        public static string BuildArticleShareUrl(NewsArticle article, string? enrichedSlug, string category)
        {
            var slug = !string.IsNullOrWhiteSpace(enrichedSlug)
                ? enrichedSlug.Trim()
                : SlugHelper.GenerateSlug(article.Title);
            var campaign = string.IsNullOrWhiteSpace(category) ? "discover" : category.Trim().ToLowerInvariant();
            return $"https://worldnewzs.in/article/{Uri.EscapeDataString(slug)}?utm_source=facebook&utm_medium=social&utm_campaign={Uri.EscapeDataString(campaign)}";
        }

        public static string CleanPostText(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
            var text = Regex.Replace(raw, @"<[^>]*>", " "); // strip HTML tags
            text = Regex.Replace(text, @"\[\+\d+\s*chars\]", "", RegexOptions.IgnoreCase); // strip NewsAPI truncation marker
            text = Regex.Replace(text, @"https?://\S+", ""); // avoid duplicate raw URLs in caption
            text = Regex.Replace(text, @"\s+", " ").Trim();
            return text;
        }

        public static string TruncateAtSentenceOrWord(string text, int maxLength = 260)
        {
            if (string.IsNullOrWhiteSpace(text) || text.Length <= maxLength) return text;
            var slice = text.Substring(0, maxLength);
            var lastPeriod = Math.Max(slice.LastIndexOf(". "), Math.Max(slice.LastIndexOf("! "), slice.LastIndexOf("? ")));
            if (lastPeriod >= maxLength / 2)
            {
                return slice.Substring(0, lastPeriod + 1).Trim();
            }
            var lastSpace = slice.LastIndexOf(' ');
            return (lastSpace > 0 ? slice.Substring(0, lastSpace) : slice).TrimEnd(',', ';', ':', '-') + "…";
        }

        private static readonly Regex BrandUnsafeRegex = new(
            @"\b(sex|sexual|sex lives|porn|pornography|pornhub|nsfw|nude|nudity|naked|erotic|explicit|xxx|onlyfans|escort|fetish|prostitut\w*|suicide|self-harm|beheading|gore|graphic violence|casino|gambling|betting|crypto scam|get rich quick)\b",
            RegexOptions.IgnoreCase | RegexOptions.Compiled);

        private static readonly Regex ClickbaitRegex = new(
            @"\b(click here|won't believe|shocking truth|share before deleted|like if you agree|tag a friend|comment yes|doctors hate)\b",
            RegexOptions.IgnoreCase | RegexOptions.Compiled);

        public static bool IsSafeForPublishing(NewsArticle article)
        {
            var title = CleanPostText(article.Title);
            if (title.Length < 18) return false;
            if (title.Contains("[Removed]", StringComparison.OrdinalIgnoreCase)) return false;

            // Block clickbait / engagement-bait phrases
            if (ClickbaitRegex.IsMatch(title)) return false;

            // Block Meta/AdSense brand-unsafe or NSFW terms in title or description
            var combined = $"{title} {CleanPostText(article.Description)}";
            if (BrandUnsafeRegex.IsMatch(combined)) return false;

            // Block ALL-CAPS shouting headlines (spam indicator)
            var letters = title.Where(char.IsLetter).ToList();
            if (letters.Count > 25 && letters.Count(char.IsUpper) > letters.Count * 0.7)
                return false;

            return true;
        }

        public static string BuildProfessionalPostMessage(string rawTitle, string? rawSummary, string category)
        {
            var title = CleanPostText(rawTitle);
            var summary = TruncateAtSentenceOrWord(CleanPostText(rawSummary), 260);
            // Keep caption clean and policy-compliant (no hashtag stuffing, no engagement bait)
            var hashtags = BuildCategoryHashtag(category);
            var sb = new StringBuilder();
            sb.AppendLine(title);
            if (!string.IsNullOrWhiteSpace(summary) && !string.Equals(summary, title, StringComparison.OrdinalIgnoreCase))
            {
                sb.AppendLine();
                sb.AppendLine(summary);
            }
            sb.AppendLine();
            sb.AppendLine("Read the full story on WorldNewzs.");
            sb.AppendLine();
            sb.Append($"#WorldNewzs {hashtags}");
            return sb.ToString();
        }

        public static string BuildCategoryHashtag(string category)
        {
            var normalized = (category ?? "discover").Trim().ToLowerInvariant();
            return normalized switch
            {
                "discover" => "#TopStories #BreakingNews",
                "local-news" => "#IndiaNews #LocalNews",
                "science-health" => "#Science #Health",
                "technology" => "#Technology #TechNews",
                "ai" => "#AI #ArtificialIntelligence #TechNews",
                "business" => "#Business #Markets",
                "money" => "#Finance #Money #Markets",
                "politics" => "#Politics #WorldNews",
                "sports" => "#Sports #Cricket",
                "entertainment" => "#Entertainment #Movies",
                "education" => "#Education #Careers",
                "lifestyle" => "#Lifestyle #Culture",
                "food" => "#Food #Dining",
                "travel" => "#Travel #Tourism",
                "shopping" => "#Deals #Shopping",
                "weather" => "#Weather #WeatherAlert",
                "opinion" => "#Opinion #Editorial",
                "trending" => "#Trending #ViralNews",
                "gaming" => "#Gaming #Esports",
                "cartoons" => "#Animation #Comics",
                "services" => "#Tech #Cloud #Software",
                _ => "#News"
            };
        }

        public static bool MatchesPage(FacebookPageSetting page, NewsArticle article, string category)
        {
            var normalizedCategory = (category ?? "discover").Trim().ToLowerInvariant();
            var assignedRaw = (page.AssignedCategories ?? "*").Trim();
            var assigned = assignedRaw
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(c => c.ToLowerInvariant())
                .ToHashSet();

            if (assigned.Count == 0)
            {
                assigned.Add("*");
            }

            var textToCheck = $"{article.Title} {article.Description}";
            bool matchesCategory = assigned.Contains("*") || assigned.Contains("all") || assigned.Contains(normalizedCategory);

            // Allow dedicated "ai" category routing from technology/discover articles
            if (!matchesCategory && assigned.Contains("ai") &&
                (normalizedCategory == "technology" || normalizedCategory == "discover" || normalizedCategory == "trending"))
            {
                if (AiKeywordRegex.IsMatch(textToCheck))
                {
                    matchesCategory = true;
                }
            }

            if (!matchesCategory)
            {
                return false;
            }

            // Optional extra keyword filters
            if (!string.IsNullOrWhiteSpace(page.KeywordFilters))
            {
                var keywords = page.KeywordFilters
                    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                    .Where(k => k.Length >= 2)
                    .ToList();

                if (keywords.Count > 0)
                {
                    bool keywordHit = keywords.Any(k => textToCheck.Contains(k, StringComparison.OrdinalIgnoreCase));
                    if (!keywordHit)
                    {
                        return false;
                    }
                }
            }

            return true;
        }

        public async Task PostSingleArticleAsync(NewsArticle article, string category = "discover")
        {
            var normalizedCategory = string.IsNullOrWhiteSpace(category) ? "discover" : category.Trim().ToLowerInvariant();
            var articleUrl = (article.Url ?? string.Empty).Trim();

            List<FacebookPageSetting> activePages;
            try
            {
                activePages = await _context.FacebookPageSettings.Where(p => p.IsActive).ToListAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[FacebookService] Error querying Facebook page settings: {ex.Message}");
                activePages = new List<FacebookPageSetting>();
            }

            var envPageId = _config["FACEBOOK_PAGE_ID"] ?? Environment.GetEnvironmentVariable("FACEBOOK_PAGE_ID");
            var envToken = _config["FACEBOOK_ACCESS_TOKEN"] ?? Environment.GetEnvironmentVariable("FACEBOOK_ACCESS_TOKEN");

            // Fallback to .env settings if database is empty
            if (activePages.Count == 0 && !string.IsNullOrEmpty(envPageId) && !string.IsNullOrEmpty(envToken))
            {
                Console.WriteLine("[FacebookService] No active pages in database. Using fallback from config.");
                activePages.Add(new FacebookPageSetting
                {
                    PageId = envPageId,
                    PageName = "Fallback Page",
                    AccessToken = envToken,
                    IsActive = true,
                    AssignedCategories = "*",
                    MaxPostsPerDay = 10,
                    MinIntervalMinutes = 30
                });
            }

            if (activePages.Count == 0)
            {
                Console.WriteLine("[FacebookService] No active Facebook pages configured. Skipping post.");
                return;
            }

            if (!IsSafeForPublishing(article))
            {
                Console.WriteLine($"[FacebookService] Skipping article failing editorial quality/safety checks: {article.Title}");
                return;
            }

            // Look up enriched metadata (slug + social hook) if available
            EnrichedArticle? enriched = null;
            if (!string.IsNullOrEmpty(articleUrl))
            {
                try
                {
                    enriched = await _context.EnrichedArticles
                        .AsNoTracking()
                        .FirstOrDefaultAsync(e => e.Url == articleUrl);
                }
                catch { /* proceed with raw article fields */ }
            }

            var shareLink = BuildArticleShareUrl(article, enriched?.Slug, normalizedCategory);
            var rawHook = !string.IsNullOrWhiteSpace(enriched?.SocialMediaHook)
                ? enriched!.SocialMediaHook
                : article.Description;

            var message = BuildProfessionalPostMessage(article.Title, rawHook, normalizedCategory);

            var utcToday = DateTime.UtcNow.Date;
            var graphVersion = GetGraphApiVersion();

            foreach (var page in activePages)
            {
                try
                {
                    if (!MatchesPage(page, article, normalizedCategory))
                    {
                        continue;
                    }

                    // Deduplication check
                    if (!string.IsNullOrEmpty(articleUrl))
                    {
                        bool alreadyPosted = await _context.FacebookPostLogs
                            .AsNoTracking()
                            .AnyAsync(l => l.PageId == page.PageId && l.ArticleUrl == articleUrl && l.Status == "Posted");
                        if (alreadyPosted)
                        {
                            Console.WriteLine($"[FacebookService] Skipping duplicate post for '{page.PageName}': {article.Title}");
                            continue;
                        }
                    }

                    // Daily cap check
                    if (page.MaxPostsPerDay > 0)
                    {
                        int postedToday = await _context.FacebookPostLogs
                            .AsNoTracking()
                            .CountAsync(l => l.PageId == page.PageId && l.Status == "Posted" && l.PostedAtUtc >= utcToday);
                        if (postedToday >= page.MaxPostsPerDay)
                        {
                            Console.WriteLine($"[FacebookService] Daily cap reached ({postedToday}/{page.MaxPostsPerDay}) for '{page.PageName}'. Skipping.");
                            continue;
                        }
                    }

                    // Minimum interval spacing check
                    if (page.MinIntervalMinutes > 0 && page.LastPostTime.HasValue)
                    {
                        var lastUtc = page.LastPostTime.Value.Kind == DateTimeKind.Utc
                            ? page.LastPostTime.Value
                            : DateTime.SpecifyKind(page.LastPostTime.Value, DateTimeKind.Utc);
                        var minutesSince = (DateTime.UtcNow - lastUtc).TotalMinutes;
                        if (minutesSince < page.MinIntervalMinutes)
                        {
                            Console.WriteLine($"[FacebookService] Spacing active ({minutesSince:F1}/{page.MinIntervalMinutes}m) for '{page.PageName}'. Skipping.");
                            continue;
                        }
                    }

                    var (success, fbPostId, errorDetails) = await PublishFeedLinkAsync(page.PageId, page.AccessToken, message, shareLink, graphVersion);
                    var isFallbackPage = !string.IsNullOrEmpty(envPageId) && page.PageId == envPageId;

                    _context.FacebookPostLogs.Add(new FacebookPostLog
                    {
                        PageId = page.PageId,
                        PageName = page.PageName,
                        Category = normalizedCategory,
                        ArticleTitle = article.Title,
                        ArticleUrl = articleUrl,
                        SharedLink = shareLink,
                        FacebookPostId = fbPostId,
                        Status = success ? "Posted" : "Failed",
                        ErrorMessage = success ? null : TruncateError(errorDetails),
                        PostedAtUtc = DateTime.UtcNow
                    });

                    if (!isFallbackPage)
                    {
                        var dbPage = await _context.FacebookPageSettings.FindAsync(page.PageId);
                        if (dbPage != null)
                        {
                            if (success)
                            {
                                dbPage.LastPostTime = DateTime.UtcNow;
                                dbPage.LastError = null;
                            }
                            else
                            {
                                dbPage.LastError = TruncateError(errorDetails);
                            }
                        }
                    }

                    await _context.SaveChangesAsync();

                    if (success)
                    {
                        Console.WriteLine($"[FacebookService] Posted to '{page.PageName}' ({page.PageId}) [{normalizedCategory}]: {article.Title} -> {shareLink}");
                    }
                    else
                    {
                        Console.WriteLine($"[FacebookService] Failed posting to '{page.PageName}': {errorDetails}");
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[FacebookService] Exception while posting to page '{page.PageName}': {ex.Message}");
                }
            }
        }

        public async Task<(bool Success, string? PostId, string? Error)> PublishFeedLinkAsync(
            string pageId,
            string pageAccessToken,
            string message,
            string link,
            string? graphVersionOverride = null)
        {
            var version = graphVersionOverride ?? GetGraphApiVersion();
            var payload = new
            {
                message,
                link
            };

            using var request = new HttpRequestMessage(HttpMethod.Post, $"https://graph.facebook.com/{version}/{pageId}/feed");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", pageAccessToken);
            request.Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

            var response = await _httpClient.SendAsync(request);
            var body = await response.Content.ReadAsStringAsync();

            if (response.IsSuccessStatusCode)
            {
                string? postId = null;
                try
                {
                    using var doc = JsonDocument.Parse(body);
                    if (doc.RootElement.TryGetProperty("id", out var idEl))
                    {
                        postId = idEl.GetString();
                    }
                }
                catch { }
                return (true, postId, null);
            }

            return (false, null, body);
        }

        private static string? TruncateError(string? error)
        {
            if (string.IsNullOrWhiteSpace(error)) return null;
            return error.Length > 500 ? error.Substring(0, 500) : error;
        }

        public record AutoPostPageResult(
            string PageId,
            string PageName,
            string Action,
            string Reason,
            string? ArticleTitle = null,
            string? SharedLink = null);

        /// <summary>
        /// DB-driven auto-post cycle executed by Quartz FacebookAutoPostJob (and manual Run Now).
        /// Checks active pages against daily caps and spacing, then posts at most 1 fresh unposted
        /// article per eligible page from NewsArticles (falling back to EnrichedArticles).
        /// </summary>
        public async Task<List<AutoPostPageResult>> RunScheduledAutoPostCycleAsync(bool ignoreSpacing = false)
        {
            var results = new List<AutoPostPageResult>();
            List<FacebookPageSetting> activePages;
            try
            {
                activePages = await _context.FacebookPageSettings.Where(p => p.IsActive).ToListAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[FacebookAutoPost] Failed querying pages: {ex.Message}");
                return results;
            }

            if (activePages.Count == 0)
            {
                return results;
            }

            // Preload recent candidate articles from NewsArticles + fallback EnrichedArticles
            var newsCandidates = await _context.NewsArticles
                .AsNoTracking()
                .Include(a => a.Category)
                .OrderByDescending(a => a.PublishedAt ?? a.CachedAt)
                .Take(150)
                .ToListAsync();

            var enrichedCandidates = await _context.EnrichedArticles
                .AsNoTracking()
                .Where(e => e.RetentionTier != "expired" && !string.IsNullOrEmpty(e.Url) && !string.IsNullOrEmpty(e.Headline))
                .OrderByDescending(e => e.PublishedAt ?? e.EnrichedAt)
                .Take(150)
                .ToListAsync();

            var utcToday = DateTime.UtcNow.Date;
            var graphVersion = GetGraphApiVersion();

            foreach (var page in activePages)
            {
                try
                {
                    // Daily cap check
                    if (page.MaxPostsPerDay > 0)
                    {
                        int postedToday = await _context.FacebookPostLogs
                            .AsNoTracking()
                            .CountAsync(l => l.PageId == page.PageId && l.Status == "Posted" && l.PostedAtUtc >= utcToday);
                        if (postedToday >= page.MaxPostsPerDay)
                        {
                            results.Add(new AutoPostPageResult(page.PageId, page.PageName, "skipped", $"Daily cap reached ({postedToday}/{page.MaxPostsPerDay})"));
                            continue;
                        }
                    }

                    // Spacing check
                    if (!ignoreSpacing && page.MinIntervalMinutes > 0 && page.LastPostTime.HasValue)
                    {
                        var lastUtc = page.LastPostTime.Value.Kind == DateTimeKind.Utc
                            ? page.LastPostTime.Value
                            : DateTime.SpecifyKind(page.LastPostTime.Value, DateTimeKind.Utc);
                        var minutesSince = (DateTime.UtcNow - lastUtc).TotalMinutes;
                        if (minutesSince < page.MinIntervalMinutes)
                        {
                            var remaining = Math.Ceiling(page.MinIntervalMinutes - minutesSince);
                            results.Add(new AutoPostPageResult(page.PageId, page.PageName, "skipped", $"Spacing active ({remaining}m remaining)"));
                            continue;
                        }
                    }

                    var postedUrls = (await _context.FacebookPostLogs
                        .AsNoTracking()
                        .Where(l => l.PageId == page.PageId && l.Status == "Posted" && !string.IsNullOrEmpty(l.ArticleUrl))
                        .Select(l => l.ArticleUrl)
                        .ToListAsync()).ToHashSet(StringComparer.OrdinalIgnoreCase);

                    // Pick newest matching unposted article from NewsArticles first
                    NewsArticle? pickedArticle = null;
                    string pickedCategory = "discover";
                    string? pickedSlug = null;
                    string? pickedHook = null;

                    foreach (var art in newsCandidates)
                    {
                        var url = (art.Url ?? string.Empty).Trim();
                        if (string.IsNullOrEmpty(url) || postedUrls.Contains(url)) continue;
                        var cat = (art.Category?.Name ?? "discover").Trim().ToLowerInvariant();
                        if (!MatchesPage(page, art, cat)) continue;
                        if (!IsSafeForPublishing(art)) continue;

                        pickedArticle = art;
                        pickedCategory = cat;
                        var matchEnriched = enrichedCandidates.FirstOrDefault(e => string.Equals(e.Url, url, StringComparison.OrdinalIgnoreCase));
                        pickedSlug = matchEnriched?.Slug;
                        pickedHook = matchEnriched?.SocialMediaHook;
                        break;
                    }

                    // Fallback: EnrichedArticles (used heavily by the live WorldNewzs UI)
                    if (pickedArticle == null)
                    {
                        foreach (var e in enrichedCandidates)
                        {
                            var url = (e.Url ?? string.Empty).Trim();
                            if (string.IsNullOrEmpty(url) || postedUrls.Contains(url)) continue;
                            var cat = string.IsNullOrWhiteSpace(e.Category) ? "discover" : e.Category.Trim().ToLowerInvariant();
                            if (SlugHelper.IsDealOrShoppingContent(e.Headline, cat, e.Summary) &&
                                !page.AssignedCategories.Contains("shopping", StringComparison.OrdinalIgnoreCase))
                            {
                                continue;
                            }

                            var pseudo = new NewsArticle
                            {
                                Title = e.Headline,
                                Description = !string.IsNullOrWhiteSpace(e.SocialMediaHook) ? e.SocialMediaHook : e.Summary,
                                Url = url,
                                PublishedAt = e.PublishedAt ?? e.EnrichedAt
                            };
                            if (!MatchesPage(page, pseudo, cat)) continue;
                            if (!IsSafeForPublishing(pseudo)) continue;

                            pickedArticle = pseudo;
                            pickedCategory = cat;
                            pickedSlug = e.Slug;
                            pickedHook = e.SocialMediaHook;
                            break;
                        }
                    }

                    if (pickedArticle == null)
                    {
                        results.Add(new AutoPostPageResult(page.PageId, page.PageName, "skipped", "No fresh unposted matching articles found"));
                        continue;
                    }

                    var shareLink = BuildArticleShareUrl(pickedArticle, pickedSlug, pickedCategory);
                    var rawSummary = !string.IsNullOrWhiteSpace(pickedHook) ? pickedHook : pickedArticle.Description;
                    var message = BuildProfessionalPostMessage(pickedArticle.Title, rawSummary, pickedCategory);

                    var (success, fbPostId, errorDetails) = await PublishFeedLinkAsync(page.PageId, page.AccessToken, message, shareLink, graphVersion);

                    _context.FacebookPostLogs.Add(new FacebookPostLog
                    {
                        PageId = page.PageId,
                        PageName = page.PageName,
                        Category = pickedCategory,
                        ArticleTitle = pickedArticle.Title,
                        ArticleUrl = pickedArticle.Url ?? string.Empty,
                        SharedLink = shareLink,
                        FacebookPostId = fbPostId,
                        Status = success ? "Posted" : "Failed",
                        ErrorMessage = success ? null : TruncateError(errorDetails),
                        PostedAtUtc = DateTime.UtcNow
                    });

                    var dbPage = await _context.FacebookPageSettings.FindAsync(page.PageId);
                    if (dbPage != null)
                    {
                        if (success)
                        {
                            dbPage.LastPostTime = DateTime.UtcNow;
                            dbPage.LastError = null;
                        }
                        else
                        {
                            dbPage.LastError = TruncateError(errorDetails);
                        }
                    }

                    await _context.SaveChangesAsync();

                    if (success)
                    {
                        Console.WriteLine($"[FacebookAutoPost] Posted to '{page.PageName}' [{pickedCategory}]: {pickedArticle.Title}");
                        results.Add(new AutoPostPageResult(page.PageId, page.PageName, "posted", $"Posted [{pickedCategory}]", pickedArticle.Title, shareLink));
                    }
                    else
                    {
                        Console.WriteLine($"[FacebookAutoPost] Failed '{page.PageName}': {errorDetails}");
                        results.Add(new AutoPostPageResult(page.PageId, page.PageName, "failed", TruncateError(errorDetails) ?? "Graph API error", pickedArticle.Title, shareLink));
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[FacebookAutoPost] Exception for '{page.PageName}': {ex.Message}");
                    results.Add(new AutoPostPageResult(page.PageId, page.PageName, "failed", ex.Message));
                }
            }

            return results;
        }
    }
}
