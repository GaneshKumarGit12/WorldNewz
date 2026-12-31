using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;

namespace WorldNewzWebAPI.Services
{
    public class SeoKeywordService
    {
        private readonly HttpClient _http;
        private readonly IConfiguration _cfg;
        private readonly WorldNewsDbContext _db;
        private readonly ILogger<SeoKeywordService> _log;

        // Dynamic categories refreshed daily by Quartz DailyKeywordJob (33 categories)
        public static readonly string[] DYNAMIC_CATEGORIES =
        {
            "sports", "business", "technology", "health", "world", "entertainment", "science",
            "services", "gaming", "cartoons", "stocks", "polls", "polls-history", "badge-quiz", "quiz-history",
            "politics", "science-health", "local-news", "weather", "shopping", "travel", "food",
            "lifestyle", "education", "opinion", "trending", "podcasts-videos", "movies",
            // Previously missing high-value commercial & product routes:
            "money", "jobs", "amazon-products", "transportation", "chatbot"
        };

        // Static institutional & legal pages: curated evergreen SEO keywords (no daily AI churn)
        public static readonly string[] EVERGREEN_CATEGORIES =
        {
            "about", "contact", "privacy-policy", "terms"
        };

        private static readonly HashSet<string> DynamicSet = new(DYNAMIC_CATEGORIES, StringComparer.OrdinalIgnoreCase);
        private static readonly HashSet<string> EvergreenSet = new(EVERGREEN_CATEGORIES, StringComparer.OrdinalIgnoreCase);

        public static bool IsDynamicCategory(string? category) =>
            !string.IsNullOrWhiteSpace(category) && DynamicSet.Contains(category.Trim());

        public static bool IsEvergreenCategory(string? category) =>
            !string.IsNullOrWhiteSpace(category) && EvergreenSet.Contains(category.Trim());

        public static bool IsKnownCategory(string? category) =>
            IsDynamicCategory(category) || IsEvergreenCategory(category);

        public SeoKeywordService(IHttpClientFactory factory, IConfiguration cfg,
            WorldNewsDbContext db, ILogger<SeoKeywordService> log)
        {
            _http = factory.CreateClient();
            _http.Timeout = TimeSpan.FromSeconds(10);
            _cfg = cfg;
            _db = db;
            _log = log;
        }

        // Called by Quartz daily job or manual admin refresh endpoint
        public async Task<int> RefreshAllKeywordsAsync(bool skipDelayWhenCached = true)
        {
            var today = DateTime.UtcNow.Date;
            int generated = 0;

            foreach (var category in DYNAMIC_CATEGORIES)
            {
                try
                {
                    var existing = await _db.SeoKeywords
                        .AnyAsync(k => k.Category == category && k.Date == today);

                    if (existing)
                    {
                        continue;
                    }

                    await GenerateKeywordsAsync(category);
                    generated++;
                    if (!skipDelayWhenCached || generated > 0)
                    {
                        await Task.Delay(1500);
                    }
                }
                catch (Exception ex)
                {
                    _log.LogError(ex, "Failed keyword generation for {Category}", category);
                }
            }

            // Ensure every evergreen page has at least one clean curated record
            foreach (var category in EVERGREEN_CATEGORIES)
            {
                try
                {
                    var hasAny = await _db.SeoKeywords.AnyAsync(k => k.Category == category);
                    if (!hasAny)
                    {
                        _db.SeoKeywords.Add(GetFallbackKeywords(category, today));
                        await _db.SaveChangesAsync();
                        generated++;
                    }
                }
                catch (Exception ex)
                {
                    _log.LogError(ex, "Failed seeding evergreen keywords for {Category}", category);
                }
            }

            _log.LogInformation("Daily keyword refresh complete: {Generated} generated across {Count} dynamic categories", generated, DYNAMIC_CATEGORIES.Length);
            return generated;
        }

        public async Task<SeoKeyword> GenerateKeywordsAsync(string category)
        {
            var normalized = (category ?? "").Trim().ToLowerInvariant();
            if (!IsKnownCategory(normalized))
            {
                throw new ArgumentException($"Unknown SEO keyword category: '{normalized}'", nameof(category));
            }

            var today = DateTime.UtcNow.Date;

            // Evergreen pages keep a single curated record rather than burning daily Gemini quota
            if (IsEvergreenCategory(normalized))
            {
                var evergreenExisting = await _db.SeoKeywords
                    .Where(k => k.Category == normalized)
                    .OrderByDescending(k => k.Date)
                    .FirstOrDefaultAsync();
                if (evergreenExisting != null) return evergreenExisting;

                var evergreenRecord = GetFallbackKeywords(normalized, today);
                _db.SeoKeywords.Add(evergreenRecord);
                await _db.SaveChangesAsync();
                return evergreenRecord;
            }

            // Skip if already generated today
            var existing = await _db.SeoKeywords
                .FirstOrDefaultAsync(k => k.Category == normalized && k.Date == today);
            if (existing != null) return existing;

            var apiKey = _cfg["GEMINI_API_KEY"] ?? Environment.GetEnvironmentVariable("GEMINI_API_KEY");
            var geminiModel = (_cfg["GEMINI_MODEL"] ?? Environment.GetEnvironmentVariable("GEMINI_MODEL"))?.Trim();
            if (string.IsNullOrEmpty(apiKey) || string.IsNullOrEmpty(geminiModel))
            {
                // Use curated category-specific SEO keywords when no live Gemini model/key is configured
                if (string.IsNullOrEmpty(apiKey))
                {
                    _log.LogWarning("GEMINI_API_KEY is not configured. Using curated fallback keywords for '{Category}'.", normalized);
                }
                else
                {
                    // Try default Gemini endpoint only when key is present; fall back gracefully to curated sets
                    geminiModel = "gemini-2.5-flash";
                }
            }

            if (string.IsNullOrEmpty(apiKey))
            {
                var fallback = GetFallbackKeywords(normalized, today);
                _db.SeoKeywords.Add(fallback);
                await _db.SaveChangesAsync();
                return fallback;
            }

            var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/{geminiModel}:generateContent?key={apiKey}";
            var displayName = HumanizeCategory(normalized);

            var systemPrompt = "You are an expert SEO specialist for a news aggregator and deals platform. Always respond ONLY with valid JSON.";

            var userPrompt = $@"
Generate daily SEO keywords for WorldNewzs (worldnewzs.in)
for the '{displayName}' section (slug: '{normalized}'). Today is {DateTime.UtcNow:yyyy-MM-dd}.

Return a JSON object with exactly this structure:
{{
  ""primary"":   [""keyword1"", ""keyword2"", ""keyword3"", ""keyword4"", ""keyword5""],
  ""longtail"":  [""long tail phrase 1"", ""long tail phrase 2"", ""long tail phrase 3""],
  ""trending"":  [""trending topic 1"", ""trending topic 2"", ""trending topic 3""],
  ""metaDesc"":  ""A compelling 150-160 character meta description for the {displayName} page on WorldNewzs, including the most important primary keyword naturally.""
}}

Rules:
- Primary: 5 high-volume, accurate, commercially relevant search keywords for {displayName}
- Long-tail: 3 specific phrases (4-6 words) with clear user search intent
- Trending: 3 timely, realistic topics relevant to {displayName}
- Meta desc: 150-160 chars, include WorldNewzs brand, action-oriented, zero typos
- Do NOT include slugs, hyphens, or duplicate words like 'news news'
";

            var payload = new
            {
                contents = new[]
                {
                    new
                    {
                        parts = new[]
                        {
                            new { text = systemPrompt + "\n\n" + userPrompt }
                        }
                    }
                },
                generationConfig = new
                {
                    responseMimeType = "application/json"
                }
            };

            HttpResponseMessage? response = null;
            int maxRetries = 3;
            int delaySeconds = 4;

            try
            {
                for (int attempt = 1; attempt <= maxRetries; attempt++)
                {
                    response = await _http.PostAsJsonAsync(endpoint, payload);
                    if (response.IsSuccessStatusCode)
                    {
                        break;
                    }

                    if (response.StatusCode == System.Net.HttpStatusCode.TooManyRequests)
                    {
                        _log.LogWarning("Gemini API rate limit hit (429) on attempt {Attempt} for '{Category}'. Retrying in {Delay}s...", attempt, normalized, delaySeconds);
                        await Task.Delay(TimeSpan.FromSeconds(delaySeconds));
                        delaySeconds *= 2;
                    }
                    else
                    {
                        var error = await response.Content.ReadAsStringAsync();
                        _log.LogWarning("Gemini API ({Model}) failed for '{Category}': {StatusCode} - {Error}. Using curated fallback.", geminiModel, normalized, response.StatusCode, error);
                        throw new HttpRequestException($"Gemini API call failed with status code {response.StatusCode}");
                    }
                }

                if (response == null || !response.IsSuccessStatusCode)
                {
                    throw new HttpRequestException("Gemini API call failed after retries.");
                }

                var geminiResponse = await response.Content.ReadFromJsonAsync<JsonElement>();
                var rawJson = geminiResponse
                    .GetProperty("candidates")[0]
                    .GetProperty("content")
                    .GetProperty("parts")[0]
                    .GetProperty("text")
                    .GetString();

                if (string.IsNullOrEmpty(rawJson))
                {
                    throw new InvalidOperationException("Gemini returned empty response.");
                }

                var parsed = JsonDocument.Parse(rawJson).RootElement;

                var record = new SeoKeyword
                {
                    Category = normalized,
                    Date = today,
                    Primary = parsed.GetProperty("primary").GetRawText(),
                    Longtail = parsed.GetProperty("longtail").GetRawText(),
                    Trending = parsed.GetProperty("trending").GetRawText(),
                    MetaDesc = parsed.GetProperty("metaDesc").GetString() ?? string.Empty
                };

                _db.SeoKeywords.Add(record);
                await _db.SaveChangesAsync();

                _log.LogInformation("Keywords generated via Gemini ({Model}) for {Category} on {Date}", geminiModel, normalized, today);
                return record;
            }
            catch (Exception ex)
            {
                _log.LogWarning(ex, "Using curated fallback keywords for category '{Category}' on {Date}.", normalized, today);
                var fallback = GetFallbackKeywords(normalized, today);
                _db.SeoKeywords.Add(fallback);
                await _db.SaveChangesAsync();
                return fallback;
            }
        }

        private static string HumanizeCategory(string slug) => slug switch
        {
            "amazon-products" => "Amazon India Deals",
            "local-news" => "Local India News",
            "podcasts-videos" => "Podcasts & Videos",
            "science-health" => "Science & Health",
            "badge-quiz" => "Badge Quiz",
            "quiz-history" => "Quiz History",
            "polls-history" => "Polls History",
            "privacy-policy" => "Privacy Policy",
            "terms" => "Terms & Conditions",
            "about" => "About WorldNewzs",
            "contact" => "Contact WorldNewzs",
            "chatbot" => "AI News Assistant",
            _ => System.Globalization.CultureInfo.InvariantCulture.TextInfo.ToTitleCase(slug.Replace("-", " "))
        };

        private SeoKeyword GetFallbackKeywords(string category, DateTime today)
        {
            var c = category.ToLowerInvariant();
            string[] p, l, t;
            string desc;

            switch (c)
            {
                case "money":
                    p = new[] { "personal finance India", "money news", "investing tips", "savings and wealth", "tax planning updates" };
                    l = new[] { "best mutual funds and SIP guide India", "personal finance and tax saving tips today", "how to build wealth with smart investing" };
                    t = new[] { "RBI interest rate updates", "income tax changes India", "gold and fixed deposit rates" };
                    desc = "Stay ahead with personal finance news, investing guides, tax planning, savings tips, and wealth updates on WorldNewzs.";
                    break;

                case "jobs":
                    p = new[] { "latest jobs India", "remote jobs hiring", "tech career openings", "visa sponsorship jobs", "fresher jobs today" };
                    l = new[] { "remote software developer jobs hiring now", "latest verified career openings in India", "international visa sponsorship tech jobs today" };
                    t = new[] { "AI and cloud engineering roles", "work from home hiring alerts", "graduate and internship openings" };
                    desc = "Explore verified job listings, remote roles, career opportunities, and visa sponsorship openings updated daily on WorldNewzs.";
                    break;

                case "amazon-products":
                    p = new[] { "Amazon India deals", "Amazon deals of the day", "best electronics discounts", "verified Amazon offers", "online shopping savings" };
                    l = new[] { "top verified Amazon India lightning deals today", "best budget smartphones and gadgets on sale", "daily home kitchen and tech discounts India" };
                    t = new[] { "festive and seasonal Amazon sales", "smartwatch and audio deals", "laptop and TV price drops" };
                    desc = "Discover verified Amazon India deals, daily lightning discounts, and top price drops across electronics, fashion, and home on WorldNewzs.";
                    break;

                case "transportation":
                    p = new[] { "online cab booking India", "Delhi metro transit routes", "auto rickshaw fare calculator", "live traffic route planner", "city commute updates" };
                    l = new[] { "compare cab auto and bike fares online", "live Delhi metro routes and travel time", "best city ride booking with traffic updates" };
                    t = new[] { "EV cab and bike rides", "metro line updates India", "smart commute fare estimates" };
                    desc = "Plan smarter commutes with online cab, bike, and auto fare estimates, metro transit info, and live traffic routes on WorldNewzs.";
                    break;

                case "chatbot":
                    p = new[] { "AI news assistant", "interactive AI chatbot", "news summarizer AI", "WorldNewzs AI assistant", "smart headline briefing" };
                    l = new[] { "ask AI chatbot for daily news summaries", "interactive AI assistant for breaking headlines", "instant category briefings and news Q&A" };
                    t = new[] { "AI news briefing prompts", "tech and market headline summaries", "real-time topic exploration" };
                    desc = "Chat with the WorldNewzs AI Assistant for instant news summaries, category briefings, headline Q&A, and creative topic ideas.";
                    break;

                case "shopping":
                    p = new[] { "online shopping deals", "Amazon discount offers", "best shopping sales", "India deals of the day", "verified shopping coupons" };
                    l = new[] { "best online shopping deals in India today", "Amazon India lightning discount offers", "trending sales coupons and cashback guides" };
                    t = new[] { "festive sale promotions", "smartwatch and audio discounts", "budget smartphone deals" };
                    desc = "Shop the best daily deals and verified discounts online across electronics, fashion, smartwatches, and home appliances on WorldNewzs.";
                    break;

                case "local-news":
                    p = new[] { "local India news", "India regional headlines", "breaking India news", "city and state updates", "national news India" };
                    l = new[] { "latest breaking local news from India today", "verified regional and state headlines India", "top national stories across Indian cities" };
                    t = new[] { "Indian state policy updates", "weather and civic alerts India", "major city news headlines" };
                    desc = "Read verified local and regional headlines from across India, including breaking state news, civic updates, and national stories on WorldNewzs.";
                    break;

                case "podcasts-videos":
                    p = new[] { "news podcasts", "explainer videos", "video news briefings", "audio news reports", "WorldNewzs podcasts" };
                    l = new[] { "best daily news podcasts and video digests", "watch breaking technology and market explainers", "curated investigative audio and video reports" };
                    t = new[] { "weekly global news digests", "technology video briefings", "market wrap podcasts" };
                    desc = "Watch and listen to curated news podcasts, explainer videos, weekly digests, and expert briefings across world affairs and tech on WorldNewzs.";
                    break;

                case "science-health":
                    p = new[] { "science and health news", "medical research updates", "space exploration news", "wellness and fitness", "climate science news" };
                    l = new[] { "latest medical breakthroughs and health tips", "new space missions and astronomy discoveries", "evidence-based wellness and nutrition news" };
                    t = new[] { "AI in healthcare research", "global space mission launches", "climate and biotech breakthroughs" };
                    desc = "Explore the latest science discoveries, medical research, space exploration, wellness guides, and climate updates on WorldNewzs.";
                    break;

                case "about":
                    p = new[] { "about WorldNewzs", "WorldNewzs editorial team", "trusted news aggregator", "fact-checked global news", "WorldNewzs mission" };
                    l = new[] { "how WorldNewzs verifies and curates news", "editorial standards and transparency at WorldNewzs", "meet the WorldNewzs newsroom mission" };
                    t = new[] { "editorial curation guidelines", "reader-first journalism", "verified news aggregation" };
                    desc = "Learn about WorldNewzs, our editorial mission to deliver transparent, verified global news, our curation workflow, and our team.";
                    break;

                case "contact":
                    p = new[] { "contact WorldNewzs", "WorldNewzs support", "editorial feedback", "press inquiries WorldNewzs", "newsroom contact" };
                    l = new[] { "how to contact the WorldNewzs editorial team", "submit news tips or corrections to WorldNewzs", "advertising and partnership inquiries WorldNewzs" };
                    t = new[] { "editorial corrections", "partnership inquiries", "reader feedback support" };
                    desc = "Get in touch with the WorldNewzs editorial and support team for news tips, corrections, partnerships, and general inquiries.";
                    break;

                case "privacy-policy":
                    p = new[] { "WorldNewzs privacy policy", "data protection policy", "cookie usage policy", "reader privacy rights", "GDPR compliance" };
                    l = new[] { "how WorldNewzs collects and protects data", "cookie preferences and privacy controls", "reader data transparency and security policy" };
                    t = new[] { "user privacy standards", "cookie consent transparency", "data security practices" };
                    desc = "Read the WorldNewzs Privacy Policy explaining how we collect, use, secure, and respect your personal data across our platform.";
                    break;

                case "terms":
                    p = new[] { "WorldNewzs terms and conditions", "terms of service", "website usage rules", "content attribution policy", "platform guidelines" };
                    l = new[] { "terms and conditions for using WorldNewzs", "acceptable use and content guidelines", "legal notices and user responsibilities" };
                    t = new[] { "platform terms of use", "intellectual property rules", "reader community guidelines" };
                    desc = "Review the WorldNewzs Terms and Conditions covering platform usage guidelines, content attribution, and reader responsibilities.";
                    break;

                default:
                    var clean = HumanizeCategory(c).ToLowerInvariant();
                    var needsNewsWord = !clean.Contains("news") && !clean.Contains("quiz") && !clean.Contains("poll") && !clean.Contains("video");
                    p = needsNewsWord
                        ? new[] { $"{clean} news", $"{clean} updates", $"latest {clean}", $"trending {clean}", $"{clean} headlines" }
                        : new[] { clean, $"latest {clean}", $"trending {clean}", $"{clean} updates", $"WorldNewzs {clean}" };
                    l = new[]
                    {
                        $"latest verified {clean} updates today",
                        $"top trending {clean} highlights and analysis",
                        $"read daily {clean} coverage on WorldNewzs"
                    };
                    t = new[]
                    {
                        $"breaking {clean} developments",
                        $"top {clean} stories today",
                        $"popular {clean} topics"
                    };
                    desc = $"Stay updated with the latest {clean} headlines, in-depth analysis, and trending updates from around the globe on WorldNewzs.";
                    break;
            }

            return new SeoKeyword
            {
                Category = c,
                Date = today,
                Primary = JsonSerializer.Serialize(p),
                Longtail = JsonSerializer.Serialize(l),
                Trending = JsonSerializer.Serialize(t),
                MetaDesc = desc
            };
        }
    }
}
