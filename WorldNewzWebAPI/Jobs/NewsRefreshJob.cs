using Quartz;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Jobs
{
    public class NewsRefreshJob : IJob
    {
        private readonly NewsService _newsService;
        private readonly INewsEnrichmentService _enrichmentService;
        private readonly AutoNewsConfigStore _autoNewsConfig;

        public NewsRefreshJob(NewsService newsService, INewsEnrichmentService enrichmentService, AutoNewsConfigStore autoNewsConfig)
        {
            _newsService = newsService;
            _enrichmentService = enrichmentService;
            _autoNewsConfig = autoNewsConfig;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            try
            {
                var autoCfg = _autoNewsConfig.GetSnapshot();
                if (autoCfg.Enabled && !autoCfg.DryRunMode)
                {
                    // Prevent conflicting background jobs & duplicate API calls when AutoNewsService owns live sync.
                    Console.WriteLine("[Quartz] NewsRefreshJob yielded to active AutoNewsService scheduler.");
                    return;
                }

                Console.WriteLine($"[Quartz] Refreshing news at {DateTime.Now}");
                var categories = new[] { "Discover", "Sports", "Money", "Weather", "Shopping", "Politics", "Local-News", "Technology", "Business", "Science-Health", "Lifestyle", "Education", "Opinion", "Trending", "Entertainment", "Food", "Travel", "Gaming", "Cartoons", "Services" };
                foreach (var category in categories)
                {
                    try
                    {
                        await _newsService.FetchAndCacheNews(category.ToLower());
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"[Quartz] Error fetching news for category '{category}': {ex.Message}");
                    }
                }

                // Pre-enrich the latest articles to fix thin content
                try
                {
                    await _enrichmentService.PreEnrichLatestArticlesAsync(5);
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[Quartz] Pre-enrichment failed: {ex.Message}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Quartz] NewsRefreshJob failed: {ex.Message}");
            }
        }
    }
}
