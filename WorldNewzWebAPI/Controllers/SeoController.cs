using Microsoft.AspNetCore.Mvc;
using System;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;

namespace WorldNewzWebAPI.Controllers
{
    [ApiController]
    [Route("")]
    public class SeoController : ControllerBase
    {
        private readonly IConfiguration _cfg;
        private readonly WorldNewsDbContext _db;

        public SeoController(IConfiguration cfg, WorldNewsDbContext db)
        {
            _cfg = cfg;
            _db = db;
        }

        private string GenerateSlug(string title) => WorldNewzWebAPI.Services.SlugHelper.GenerateSlug(title);

        [HttpGet("sitemap.xml")]
        [ResponseCache(Duration = 3600)]
        public async Task<IActionResult> Sitemap()
        {
            var siteUrl = "https://worldnewzs.in";

            var sb = new StringBuilder();
            sb.AppendLine(@"<?xml version=""1.0"" encoding=""UTF-8""?>");
            sb.AppendLine(@"<urlset xmlns=""http://www.sitemaps.org/schemas/sitemap/0.9""");
            sb.AppendLine(@"        xmlns:image=""http://www.google.com/schemas/sitemap-image/1.1"">");

            var pages = new[]
            {
                ("", "1.0", "daily"),
                ("sports", "0.8", "hourly"),
                ("money", "0.8", "hourly"),
                ("weather", "0.8", "hourly"),
                ("shopping", "0.8", "hourly"),
                ("politics", "0.8", "hourly"),
                ("technology", "0.8", "hourly"),
                ("business", "0.8", "hourly"),
                ("science-health", "0.8", "hourly"),
                ("lifestyle", "0.8", "hourly"),
                ("education", "0.8", "hourly"),
                ("opinion", "0.8", "hourly"),
                ("trending", "0.8", "hourly"),
                ("podcasts-videos", "0.8", "hourly"),
                ("local-news", "0.8", "hourly"),
                ("travel", "0.8", "hourly"),
                ("food", "0.8", "hourly"),
                ("entertainment", "0.8", "hourly"),
                ("services", "0.8", "hourly"),
                ("gaming", "0.8", "hourly"),
                ("cartoons", "0.8", "hourly"),
                ("polls", "0.8", "hourly"),
                ("polls-history", "0.8", "hourly"),
                ("badge-quiz", "0.8", "hourly"),
                ("quiz-history", "0.8", "hourly"),
                ("jobs", "0.6", "daily"),
                ("movies", "0.6", "daily"),
                ("transportation", "0.6", "daily"),
                ("stocks", "0.6", "hourly"),
                ("trending-videos", "0.8", "daily"),
                ("play-games", "0.8", "daily"),
                ("games/dvcubie2026", "0.7", "daily"),
                ("games/chess", "0.7", "daily"),
                ("games/mario", "0.7", "daily"),
                ("games/hit-goal", "0.7", "daily"),
                ("amazon-products", "0.9", "daily"),
                ("privacy-policy", "0.3", "yearly"),
                ("terms", "0.3", "yearly"),
                ("disclaimer", "0.3", "yearly"),
                ("about", "0.7", "monthly"),
                ("contact", "0.7", "monthly"),
                ("editorial-briefings", "0.8", "daily"),
                ("editorial-guidelines", "0.6", "monthly"),
                ("chatbot", "0.8", "daily"),
                // E-E-A-T Author Bio Pages
                ("author/ganesh-kumar", "0.6", "monthly"),
                ("author/marcus-sterling", "0.6", "monthly"),
                ("author/elena-rostova", "0.6", "monthly"),
                ("author/aris-thorne", "0.6", "monthly"),
                ("author/clara-vance", "0.6", "monthly"),
                ("author/derrick-storm", "0.6", "monthly"),
                ("author/maya-patel", "0.6", "monthly"),
                ("author/julian-vance", "0.6", "monthly"),
                ("author/chloe-devereaux", "0.6", "monthly")
            };

            var seenUrls = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var staticLastMod = new DateTime(2026, 12, 1).ToString("yyyy-MM-dd");
            foreach (var (path, priority, freq) in pages)
            {
                var url = string.IsNullOrEmpty(path) ? siteUrl : $"{siteUrl}/{path}";
                if (!seenUrls.Add(url)) continue;
                var lastMod = freq == "monthly" || freq == "yearly" ? staticLastMod : DateTime.UtcNow.ToString("yyyy-MM-dd");
                sb.AppendLine($@"  <url>
    <loc>{System.Security.SecurityElement.Escape(url)}</loc>
    <changefreq>{freq}</changefreq>
    <priority>{priority}</priority>
    <lastmod>{lastMod}</lastmod>
  </url>");
            }

            try
            {
                // Fetch up to 1000 latest cached articles from DB to dynamically populate in the sitemap
                var articles = await _db.NewsArticles
                    .AsNoTracking()
                    .OrderByDescending(a => a.PublishedAt)
                    .Take(1000)
                    .Select(a => new { a.Title, a.PublishedAt, a.ImageUrl })
                    .ToListAsync();

                foreach (var a in articles)
                {
                    if (string.IsNullOrWhiteSpace(a.Title) || a.Title.Trim().Length < 15) continue;
                    var slug = GenerateSlug(a.Title);
                    var url = $"{siteUrl}/article/{slug}";
                    if (!seenUrls.Add(url)) continue;
                    var lastMod = (a.PublishedAt ?? DateTime.UtcNow).ToString("yyyy-MM-dd");
                    var imageXml = !string.IsNullOrWhiteSpace(a.ImageUrl) && a.ImageUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
                        ? $@"
    <image:image>
      <image:loc>{System.Security.SecurityElement.Escape(a.ImageUrl)}</image:loc>
      <image:title>{System.Security.SecurityElement.Escape(a.Title)}</image:title>
    </image:image>"
                        : string.Empty;
                    sb.AppendLine($@"  <url>
    <loc>{System.Security.SecurityElement.Escape(url)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
    <lastmod>{lastMod}</lastmod>{imageXml}
  </url>");
                }

                // Always merge active/evergreen EnrichedArticles (deduplicated via seenUrls)
                // so permanent indexed briefings never drop out once NewsArticles exceeds 25 rows.
                var enriched = await _db.EnrichedArticles
                    .AsNoTracking()
                    .Where(e => e.RetentionTier != "expired")
                    .OrderByDescending(e => e.EnrichedAt)
                    .Take(500)
                    .Select(e => new { e.Headline, e.Slug, e.EnrichedAt, e.PublishedAt, e.RefinedImageUrl })
                    .ToListAsync();

                foreach (var e in enriched)
                {
                    if (string.IsNullOrWhiteSpace(e.Headline) || e.Headline.Trim().Length < 20 || e.Headline.StartsWith("Links ", StringComparison.OrdinalIgnoreCase))
                        continue;
                    var slug = !string.IsNullOrWhiteSpace(e.Slug) ? e.Slug : GenerateSlug(e.Headline);
                    var url = $"{siteUrl}/article/{slug}";
                    if (!seenUrls.Add(url)) continue;
                    var lastMod = (e.PublishedAt ?? e.EnrichedAt).ToString("yyyy-MM-dd");
                    var imageXml = !string.IsNullOrWhiteSpace(e.RefinedImageUrl) && e.RefinedImageUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
                        ? $@"
    <image:image>
      <image:loc>{System.Security.SecurityElement.Escape(e.RefinedImageUrl)}</image:loc>
      <image:title>{System.Security.SecurityElement.Escape(e.Headline)}</image:title>
    </image:image>"
                        : string.Empty;
                    sb.AppendLine($@"  <url>
    <loc>{System.Security.SecurityElement.Escape(url)}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
    <lastmod>{lastMod}</lastmod>{imageXml}
  </url>");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error querying articles for sitemap: {ex.Message}");
            }

            sb.AppendLine("</urlset>");
            Response.Headers.CacheControl = "public, max-age=3600";
            return Content(sb.ToString(), "application/xml", Encoding.UTF8);
        }

        [HttpGet("news-sitemap.xml")]
        [ResponseCache(Duration = 1800)]
        public async Task<IActionResult> NewsSitemap()
        {
            var siteUrl = "https://worldnewzs.in";

            var sb = new StringBuilder();
            sb.AppendLine(@"<?xml version=""1.0"" encoding=""UTF-8""?>");
            sb.AppendLine(@"<urlset xmlns=""http://www.sitemaps.org/schemas/sitemap/0.9""");
            sb.AppendLine(@"        xmlns:news=""http://www.google.com/schemas/sitemap-news/0.9"">");

            try
            {
                // Per Google News sitemap specification, include ONLY articles published within the last 48 hours
                var cutoff = DateTime.UtcNow.AddDays(-2);
                var articles = await _db.NewsArticles
                    .Where(a => a.PublishedAt >= cutoff)
                    .OrderByDescending(a => a.PublishedAt)
                    .Take(250)
                    .Select(a => new { a.Title, a.PublishedAt })
                    .ToListAsync();

                var seenNewsUrls = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                foreach (var a in articles)
                {
                    var slug = GenerateSlug(a.Title);
                    var url = $"{siteUrl}/article/{slug}";
                    if (!seenNewsUrls.Add(url)) continue;
                    var pubDate = (a.PublishedAt ?? DateTime.UtcNow).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss+00:00");
                    var escapedTitle = System.Security.SecurityElement.Escape(a.Title);
                    var escapedUrl = System.Security.SecurityElement.Escape(url);

                    sb.AppendLine($@"  <url>
    <loc>{escapedUrl}</loc>
    <news:news>
      <news:publication>
        <news:name>WorldNewzs</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>{pubDate}</news:publication_date>
      <news:title>{escapedTitle}</news:title>
    </news:news>
  </url>");
                }

                // Always merge recent non-expired EnrichedArticles published/enriched within the last 48 hours
                var enrichedNews = await _db.EnrichedArticles
                    .AsNoTracking()
                    .Where(e => (e.PublishedAt >= cutoff || e.EnrichedAt >= cutoff) && e.RetentionTier != "expired")
                    .OrderByDescending(e => e.PublishedAt ?? e.EnrichedAt)
                    .Take(150)
                    .Select(e => new { e.Headline, e.Slug, e.PublishedAt, e.EnrichedAt })
                    .ToListAsync();

                foreach (var e in enrichedNews)
                {
                    if (string.IsNullOrWhiteSpace(e.Headline) || e.Headline.Trim().Length < 20 || e.Headline.StartsWith("Links ", StringComparison.OrdinalIgnoreCase))
                        continue;
                    var slug = !string.IsNullOrWhiteSpace(e.Slug) ? e.Slug : GenerateSlug(e.Headline);
                    var url = $"{siteUrl}/article/{slug}";
                    if (!seenNewsUrls.Add(url)) continue;
                    var pubDate = (e.PublishedAt ?? e.EnrichedAt).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss+00:00");
                    var escapedTitle = System.Security.SecurityElement.Escape(e.Headline);
                    var escapedUrl = System.Security.SecurityElement.Escape(url);

                    sb.AppendLine($@"  <url>
    <loc>{escapedUrl}</loc>
    <news:news>
      <news:publication>
        <news:name>WorldNewzs</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>{pubDate}</news:publication_date>
      <news:title>{escapedTitle}</news:title>
    </news:news>
  </url>");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error querying articles for news sitemap: {ex.Message}");
            }

            sb.AppendLine("</urlset>");
            Response.Headers.CacheControl = "public, max-age=1800";
            return Content(sb.ToString(), "application/xml", Encoding.UTF8);
        }

        [HttpGet("robots.txt")]
        public IActionResult RobotsTxt()
        {
            var siteUrl = "https://worldnewzs.in";
            var content = $@"User-agent: *
Allow: /
Disallow: /api/
Disallow: /swagger/
Disallow: /admin
Disallow: /admin/
Disallow: /facebook-settings
Disallow: /jobs/post-job
Disallow: /p/
Disallow: /hubs/
Disallow: /health
Disallow: /search
Disallow: /gsearch
Disallow: /bookmarks
Disallow: /comments

# Note: Under RFC 9309, specific User-agent groups do NOT inherit rules from User-agent: *
User-agent: Googlebot
Allow: /
Disallow: /api/
Disallow: /swagger/
Disallow: /admin
Disallow: /admin/
Disallow: /facebook-settings
Disallow: /jobs/post-job
Disallow: /p/
Disallow: /hubs/
Disallow: /health
Disallow: /search
Disallow: /gsearch
Disallow: /bookmarks
Disallow: /comments

User-agent: Googlebot-News
Allow: /
Allow: /article/
Allow: /read-article/
Disallow: /api/
Disallow: /swagger/
Disallow: /admin
Disallow: /admin/
Disallow: /facebook-settings
Disallow: /jobs/post-job
Disallow: /p/
Disallow: /hubs/
Disallow: /health
Disallow: /search
Disallow: /gsearch
Disallow: /bookmarks
Disallow: /comments

User-agent: Bingbot
Allow: /
Disallow: /api/
Disallow: /swagger/
Disallow: /admin
Disallow: /admin/
Disallow: /facebook-settings
Disallow: /jobs/post-job
Disallow: /p/
Disallow: /hubs/
Disallow: /health
Disallow: /search
Disallow: /gsearch
Disallow: /bookmarks
Disallow: /comments
Crawl-delay: 1

User-agent: GPTBot
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /admin/
Disallow: /search
Disallow: /gsearch

User-agent: anthropic-ai
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /admin/
Disallow: /search
Disallow: /gsearch

User-agent: ClaudeBot
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /admin/
Disallow: /search
Disallow: /gsearch

User-agent: PerplexityBot
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /admin/
Disallow: /search
Disallow: /gsearch

User-agent: Google-Extended
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /admin/
Disallow: /search
Disallow: /gsearch

Sitemap: {siteUrl}/sitemap.xml
Sitemap: {siteUrl}/news-sitemap.xml";
            Response.Headers.CacheControl = "public, max-age=3600";
            return Content(content, "text/plain");
        }

        [HttpGet("llms.txt")]
        public IActionResult LlmsTxt()
        {
            var content = @"# WorldNewzs

> WorldNewzs is a real-time, multi-category news aggregation and editorial intelligence platform. We curate, verify, synthesize, and analyze breaking global headlines across politics, technology, business, science, health, sports, money, and lifestyle from trusted international publications.

## Primary News Categories
- [Top Discover News](https://worldnewzs.in/): Real-time curated breaking headlines, top stories, and editorial briefings.
- [Politics News](https://worldnewzs.in/politics): Global governance, legislative reforms, international diplomacy, and geopolitical analysis.
- [Technology & AI News](https://worldnewzs.in/technology): Breakthroughs in artificial intelligence, silicon hardware, cybersecurity, consumer gadgets, and software ecosystems.
- [Business & Markets News](https://worldnewzs.in/business): Stock market summaries, macroeconomic trends, mergers and acquisitions, venture capital, and corporate earnings.
- [Science & Health News](https://worldnewzs.in/science-health): Medical studies, clinical discoveries, public health guidance, space exploration, and climate science.
- [Sports News](https://worldnewzs.in/sports): Global tournament scores, football transfers, cricket match analyses, tennis championships, and Olympic coverage.
- [Money & Personal Finance](https://worldnewzs.in/money): Investment strategies, wealth planning, tax-saving guidelines, retirement planning, and cryptocurrency trends.
- [Lifestyle & Culture](https://worldnewzs.in/lifestyle): Modern fashion, wellness practices, architectural trends, interior design, and mindful living.
- [Education News](https://worldnewzs.in/education): Academic research, global universities, scholarship notifications, career guidance, and learning technologies.
- [Opinion & Editorials](https://worldnewzs.in/opinion): In-depth commentary, viewpoint columns, expert debates, and think-tank policy reviews.
- [Trending News](https://worldnewzs.in/trending): Viral social media moments, cultural highlights, and verified internet trends.
- [Local News](https://worldnewzs.in/local-news): City-level civic reporting, municipal developments, regional infrastructure, and community events.
- [Podcasts & Videos](https://worldnewzs.in/podcasts-videos): Curated multimedia interviews, investigative audio podcasts, and visual news explainers.
- [Weather Forecasts](https://worldnewzs.in/weather): Hyper-local meteorological reports, severe weather alerts, temperature indices, and climate forecasts.
- [Food & Dining](https://worldnewzs.in/food): Culinary guides, quick healthy recipes, dietary science, and restaurant critique.
- [Travel Guides](https://worldnewzs.in/travel): Destination itineraries, booking tips, visa regulations, and transit advisories.
- [Entertainment & Cinema](https://worldnewzs.in/entertainment): Box office reports, celebrity interviews, film reviews, and television broadcast schedules.
- [Gaming & Esports](https://worldnewzs.in/gaming): Video game reviews, esports tournaments, console hardware updates, and patch guides.
- [Cartoons & Satire](https://worldnewzs.in/cartoons): Daily editorial cartoons, comic illustrations, and cultural satire.

## Interactive Tools & Reader Utilities
- [Badge Trivia Quiz](https://worldnewzs.in/badge-quiz): Daily multi-category general knowledge trivia quizzes with coins and progression badges.
- [Opinion Polls](https://worldnewzs.in/polls): Real-time public sentiment voting on geopolitical, economic, and technological topics.
- [Polls History](https://worldnewzs.in/polls-history): Historical voting sentiment records and public opinion trends.
- [Quiz History](https://worldnewzs.in/quiz-history): Personal trivia scoring history, leaderboard standings, and question reviews.
- [Stock Market Dashboard](https://worldnewzs.in/stocks): Live indices updates, Nifty 50, Sensex, top gainers, losers, and market summaries.
- [Jobs Board](https://worldnewzs.in/jobs): Curated remote and on-site career listings for developers, designers, marketers, and analysts.
- [Movies Database](https://worldnewzs.in/movies): Film directory featuring trending cinema releases, ratings, reviews, and cast information.
- [Transportation & Transit](https://worldnewzs.in/transportation): Commute route planner, cab listings, transit schedules, and city travel guides.
- [NewsBot AI Assistant](https://worldnewzs.in/chatbot): Interactive AI news assistant for querying verified article archives and factual briefings.
- [Deals & Shopping Hub](https://worldnewzs.in/amazon-products): Curated product deals, buying guides, and verified online shopping discounts.
- [Trending Videos & Shorts](https://worldnewzs.in/trending-videos): Short-form video news clips, technology demonstrations, and sports highlights.
- [Play Games Arcade](https://worldnewzs.in/play-games): Interactive web browser games including Retro Mario, Chess, Hit Goal, and DVCubie2026 Snake Arena.

## Editorial Standards & Legal
- [Editorial Briefings](https://worldnewzs.in/editorial-briefings): Deep-dive investigative journalism and sector-specific analytical briefings.
- [Editorial Guidelines](https://worldnewzs.in/editorial-guidelines): Standards of accuracy, fact-checking methodology, correction policy, and source transparency.
- [About WorldNewzs](https://worldnewzs.in/about): Our editorial mission, curation process, technology stack, and leadership team.
- [Contact Us](https://worldnewzs.in/contact): Editorial tips, feedback submissions, corrections, and press inquiries.
- [Privacy Policy](https://worldnewzs.in/privacy-policy): User privacy, GDPR/CCPA compliance, cookies disclosure, and data retention policies.
- [Terms & Conditions](https://worldnewzs.in/terms): Website terms of service, acceptable use, and intellectual property disclaimers.
- [Disclaimer](https://worldnewzs.in/disclaimer): News aggregation disclaimers, third-party content notices, and financial liability disclaimers.

## Optional Extended Documentation
- [Full LLM Context & Schemas](https://worldnewzs.in/llms-full.txt): Comprehensive platform documentation, JSON schemas, content cadence, and API endpoints.";
            Response.Headers.CacheControl = "public, max-age=86400";
            return Content(content, "text/markdown; charset=utf-8");
        }
    }
}
