using System.Text.Json;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;

namespace WorldNewzWebAPI.Services
{
    public class NewsService
    {
        private readonly WorldNewsDbContext _context;
        private readonly IFacebookPostQueue _facebookQueue;
        private readonly INewsApiService _newsApiService;

        public NewsService(
            WorldNewsDbContext context,
            IFacebookPostQueue facebookQueue,
            INewsApiService newsApiService)
        {
            _context = context;
            _facebookQueue = facebookQueue;
            _newsApiService = newsApiService;
        }

        public async Task FetchAndCacheNews(string category)
        {
            try
            {
                var normalizedCategory = (category ?? "discover").Trim().ToLowerInvariant();
                var standardCategory = normalizedCategory switch
                {
                    "discover" => "general",
                    "sports" => "sports",
                    "business" => "business",
                    "technology" => "technology",
                    "entertainment" => "entertainment",
                    "science-health" => "science",
                    "money" => "business",
                    _ => null
                };

                var query = standardCategory == null ? normalizedCategory switch
                {
                    "politics" => "(election OR parliament OR senate OR congress OR minister OR legislation OR diplomacy OR geopolitics)",
                    "local-news" => "(India OR Hyderabad OR Telangana OR Delhi OR Mumbai OR Bengaluru OR Chennai OR Kolkata)",
                    "weather" => "weather OR forecast OR climate",
                    "shopping" => "shopping OR retail OR ecommerce",
                    "food" => "food OR nutrition OR dining",
                    "travel" => "travel OR airline OR tourism",
                    "gaming" => "gaming OR esports OR playstation OR xbox",
                    "cartoons" => "animation OR anime OR pixar OR disney",
                    "services" => "saas OR cloud OR platform OR software",
                    _ => normalizedCategory
                } : null;

                var queryContext = new NewsQueryContext
                {
                    Category = standardCategory,
                    Query = query,
                    Country = normalizedCategory == "local-news" ? "in" : "us",
                    Language = "en",
                    IsTopHeadlines = standardCategory != null,
                    Page = 1,
                    PageSize = 15
                };

                // Use primary NewsAPI / WorldNewsAPI pipeline (dead SauravTech mirror disabled by default)
                var fetchResult = await _newsApiService.FetchNewsAsync(queryContext);
                if (!fetchResult.Success)
                {
                    Console.WriteLine($"[NewsService] Skipping cache update for '{category}' (no active live provider response).");
                    return;
                }

                using var doc = JsonDocument.Parse(fetchResult.Body);
                if (doc.RootElement.TryGetProperty("articles", out var articlesEl) && articlesEl.ValueKind == JsonValueKind.Array)
                {
                    var newArticlesToPost = new List<NewsArticle>();
                    var categoryId = _context.Categories.FirstOrDefault(c => c.Name.ToLower() == normalizedCategory)?.Id ?? 1;

                    foreach (var article in articlesEl.EnumerateArray())
                    {
                        var articleUrl = article.TryGetProperty("url", out var urlEl) ? urlEl.GetString() : null;
                        var title = article.TryGetProperty("title", out var titleEl) ? titleEl.GetString() ?? "" : "";
                        if (string.IsNullOrWhiteSpace(articleUrl) || string.IsNullOrWhiteSpace(title) || title.Contains("[Removed]", StringComparison.OrdinalIgnoreCase))
                            continue;

                        // Preserve deduplication by URL before saving
                        if (!_context.NewsArticles.Any(a => a.Url == articleUrl))
                        {
                            var desc = article.TryGetProperty("description", out var descEl) ? descEl.GetString() : null;
                            var img = article.TryGetProperty("urlToImage", out var imgEl) ? imgEl.GetString() : null;
                            var pubStr = article.TryGetProperty("publishedAt", out var pubEl) ? pubEl.GetString() : null;

                            var news = new NewsArticle
                            {
                                Title = title,
                                Description = desc,
                                Url = articleUrl,
                                ImageUrl = img,
                                PublishedAt = DateTime.TryParse(pubStr, out var dt) ? dt : null,
                                CachedAt = DateTime.UtcNow,
                                CategoryId = categoryId
                            };

                            _context.NewsArticles.Add(news);
                            newArticlesToPost.Add(news);
                        }
                    }

                    await _context.SaveChangesAsync();

                    if (newArticlesToPost.Any())
                    {
                        var articlesToPost = newArticlesToPost.Take(3).ToList();
                        Console.WriteLine($"[NewsService] Found {newArticlesToPost.Count} new articles for '{normalizedCategory}'. Enqueuing {articlesToPost.Count} for Facebook.");
                        foreach (var article in articlesToPost)
                        {
                            await _facebookQueue.EnqueuePostAsync(article, normalizedCategory);
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[NewsService] Error fetching '{category}': {ex.Message}");
            }
        }
    }
}
