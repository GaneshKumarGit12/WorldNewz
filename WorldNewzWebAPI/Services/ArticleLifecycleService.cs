using Microsoft.EntityFrameworkCore;
using WorldNewzWebAPI.Data;

namespace WorldNewzWebAPI.Services
{
    public class ArticleLifecycleResult
    {
        public bool DryRun { get; set; }
        public int CompactDays { get; set; }
        public int RetentionDays { get; set; }
        public int EvergreenMinViews { get; set; }
        public int SlugsBackfilled { get; set; }
        public int PromotedToEvergreen { get; set; }
        public int MovedHotToWarm { get; set; }
        public int FullContentCompacted { get; set; }
        public int MarkedExpired { get; set; }
        public int DeletedExpired { get; set; }
        public long EstimatedBytesFreed { get; set; }
        public DateTime ExecutedAtUtc { get; set; } = DateTime.UtcNow;
    }

    /// <summary>
    /// Manages the 4-tier rolling SEO retention lifecycle on EnrichedArticles (Option 1 default):
    ///   - Hot (Days 0-3): Full metadata + FullContent
    ///   - Warm (Days 4-30): Full metadata + FullContent (live HTTP 200)
    ///   - Evergreen (Permanent): High-value articles (ViewCount >= 5, deals/shopping, or pinned)
    ///   - Compact and Expire (Day 30+): Null out FullContent (~90% storage savings); Day 90+: mark expired (HTTP 410), purge 30d later
    /// Deduplication (Url primary key) is untouched.
    /// </summary>
    public class ArticleLifecycleService
    {
        private readonly WorldNewsDbContext _db;
        private readonly IConfiguration _config;
        private readonly ILogger<ArticleLifecycleService> _log;

        public ArticleLifecycleService(WorldNewsDbContext db, IConfiguration config, ILogger<ArticleLifecycleService> log)
        {
            _db = db;
            _config = config;
            _log = log;
        }

        private int GetIntEnv(string key, int defaultValue, int min, int max)
        {
            var raw = _config[key] ?? Environment.GetEnvironmentVariable(key);
            return int.TryParse(raw, out var val) ? Math.Clamp(val, min, max) : defaultValue;
        }

        public async Task<object> GetLifecycleSummaryAsync()
        {
            var compactDays = GetIntEnv("ARTICLE_COMPACT_DAYS", 30, 7, 180);
            var retentionDays = GetIntEnv("ARTICLE_RETENTION_DAYS", 90, 30, 730);
            var evergreenMinViews = GetIntEnv("ARTICLE_EVERGREEN_MIN_VIEWS", 5, 1, 1000);

            var total = await _db.EnrichedArticles.CountAsync();
            var hot = await _db.EnrichedArticles.CountAsync(e => e.RetentionTier == "hot");
            var warm = await _db.EnrichedArticles.CountAsync(e => e.RetentionTier == "warm");
            var evergreen = await _db.EnrichedArticles.CountAsync(e => e.RetentionTier == "evergreen" || e.IsPinnedEvergreen);
            var expired = await _db.EnrichedArticles.CountAsync(e => e.RetentionTier == "expired");
            var compacted = await _db.EnrichedArticles.CountAsync(e => e.FullContentCompactedAtUtc != null);
            var pendingSlugBackfill = await _db.EnrichedArticles.CountAsync(e => e.Slug == null || e.Slug == "");
            var withFullContent = await _db.EnrichedArticles.CountAsync(e => e.FullContent != null && e.FullContent != "");

            return new
            {
                policy = new
                {
                    compactDays,
                    retentionDays,
                    evergreenMinViews,
                    deleteGraceDaysAfterExpire = 30
                },
                counts = new
                {
                    total,
                    hot,
                    warm,
                    evergreen,
                    expired,
                    compacted,
                    withFullContent,
                    pendingSlugBackfill
                }
            };
        }

        public async Task<ArticleLifecycleResult> RunLifecycleAsync(bool dryRun = true, int backfillBatchSize = 500)
        {
            var now = DateTime.UtcNow;
            var compactDays = GetIntEnv("ARTICLE_COMPACT_DAYS", 30, 7, 180);
            var retentionDays = GetIntEnv("ARTICLE_RETENTION_DAYS", 90, 30, 730);
            var evergreenMinViews = GetIntEnv("ARTICLE_EVERGREEN_MIN_VIEWS", 5, 1, 1000);

            var hotCutoff = now.AddDays(-3);
            var compactCutoff = now.AddDays(-compactDays);
            var expireCutoff = now.AddDays(-retentionDays);

            var result = new ArticleLifecycleResult
            {
                DryRun = dryRun,
                CompactDays = compactDays,
                RetentionDays = retentionDays,
                EvergreenMinViews = evergreenMinViews,
                ExecutedAtUtc = now
            };

            // 1. Backfill missing slugs (safe, batched, non-destructive)
            var pendingSlugs = await _db.EnrichedArticles
                .Where(e => e.Slug == null || e.Slug == "")
                .OrderByDescending(e => e.EnrichedAt)
                .Take(Math.Clamp(backfillBatchSize, 50, 2000))
                .ToListAsync();

            result.SlugsBackfilled = pendingSlugs.Count;
            if (!dryRun && pendingSlugs.Count > 0)
            {
                foreach (var art in pendingSlugs)
                {
                    art.Slug = SlugHelper.GenerateSlug(art.Headline);
                    art.PublishedAt ??= art.EnrichedAt;
                    if (SlugHelper.IsDealOrShoppingContent(art.Headline, art.Category, art.Summary))
                    {
                        art.RetentionTier = "evergreen";
                        art.ExpiresAtUtc = null;
                    }
                    else if (string.IsNullOrWhiteSpace(art.RetentionTier))
                    {
                        art.RetentionTier = art.EnrichedAt >= hotCutoff ? "hot" : "warm";
                    }
                }
                await _db.SaveChangesAsync();
            }

            // 2. Promote high-value articles to Evergreen (permanent HTTP 200)
            var promoCandidates = await _db.EnrichedArticles
                .Where(e => e.RetentionTier != "evergreen" &&
                            (e.IsPinnedEvergreen ||
                             e.ViewCount >= evergreenMinViews ||
                             (e.Category != null && e.Category.ToLower() == "shopping")))
                .Take(1000)
                .ToListAsync();

            result.PromotedToEvergreen = promoCandidates.Count;
            if (!dryRun && promoCandidates.Count > 0)
            {
                foreach (var art in promoCandidates)
                {
                    art.RetentionTier = "evergreen";
                    art.ExpiresAtUtc = null;
                }
                await _db.SaveChangesAsync();
            }

            // 3. Move Hot (0-3d) -> Warm (4-30d)
            var hotToWarm = await _db.EnrichedArticles
                .Where(e => e.RetentionTier == "hot" && e.EnrichedAt < hotCutoff && !e.IsPinnedEvergreen)
                .Take(2000)
                .ToListAsync();

            result.MovedHotToWarm = hotToWarm.Count;
            if (!dryRun && hotToWarm.Count > 0)
            {
                foreach (var art in hotToWarm)
                {
                    art.RetentionTier = "warm";
                }
                await _db.SaveChangesAsync();
            }

            // 4. Compact FullContent for non-evergreen articles older than CompactDays (Option 1: 30 days)
            var compactCandidates = await _db.EnrichedArticles
                .Where(e => e.RetentionTier == "warm" &&
                            !e.IsPinnedEvergreen &&
                            e.EnrichedAt < compactCutoff &&
                            e.FullContent != null &&
                            e.FullContent != "")
                .Take(1000)
                .ToListAsync();

            result.FullContentCompacted = compactCandidates.Count;
            result.EstimatedBytesFreed = compactCandidates.Sum(c => (long)(c.FullContent?.Length ?? 0));
            if (!dryRun && compactCandidates.Count > 0)
            {
                foreach (var art in compactCandidates)
                {
                    art.FullContent = null;
                    art.FullContentCompactedAtUtc = now;
                }
                await _db.SaveChangesAsync();
            }

            // 5. Mark low-value aged articles (>90 days, 0 views, non-evergreen) as Expired (serves HTTP 410 Gone)
            var expireCandidates = await _db.EnrichedArticles
                .Where(e => e.RetentionTier == "warm" &&
                            !e.IsPinnedEvergreen &&
                            e.ViewCount == 0 &&
                            e.EnrichedAt < expireCutoff)
                .Take(1000)
                .ToListAsync();

            result.MarkedExpired = expireCandidates.Count;
            if (!dryRun && expireCandidates.Count > 0)
            {
                foreach (var art in expireCandidates)
                {
                    art.RetentionTier = "expired";
                    art.FullContent = null;
                    art.FullContentCompactedAtUtc ??= now;
                    art.ExpiresAtUtc = now;
                }
                await _db.SaveChangesAsync();
            }

            // 6. Hard-delete expired rows strictly after a full 30-day HTTP 410 grace period (steady-state DB size!)
            var graceCutoff = now.AddDays(-30);
            var purgeCandidates = await _db.EnrichedArticles
                .Where(e => e.RetentionTier == "expired" &&
                            !e.IsPinnedEvergreen &&
                            e.ViewCount == 0 &&
                            e.ExpiresAtUtc != null &&
                            e.ExpiresAtUtc < graceCutoff)
                .Take(500)
                .ToListAsync();

            result.DeletedExpired = purgeCandidates.Count;
            if (!dryRun && purgeCandidates.Count > 0)
            {
                _db.EnrichedArticles.RemoveRange(purgeCandidates);
                await _db.SaveChangesAsync();
            }

            _log.LogInformation(
                "[ArticleLifecycle] dryRun={DryRun} slugs={Slugs} evergreen={Evergreen} hotToWarm={Warm} compacted={Compacted} (~{Mb:F1} MB freed) expired={Expired} purged={Purged}",
                dryRun, result.SlugsBackfilled, result.PromotedToEvergreen, result.MovedHotToWarm,
                result.FullContentCompacted, result.EstimatedBytesFreed / (1024.0 * 1024.0),
                result.MarkedExpired, result.DeletedExpired);

            return result;
        }
    }
}
