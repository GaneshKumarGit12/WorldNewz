using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [AdminAuthorize]
    public class InstagramSettingsController : ControllerBase
    {
        private readonly WorldNewsDbContext _context;
        private readonly InstagramService _igService;
        private readonly FacebookService _fbService;

        public InstagramSettingsController(
            WorldNewsDbContext context,
            InstagramService igService,
            FacebookService fbService)
        {
            _context = context;
            _igService = igService;
            _fbService = fbService;
        }

        public class SaveInstagramAccountRequest
        {
            public string IgUserId { get; set; } = string.Empty;
            public string Username { get; set; } = string.Empty;
            public string Name { get; set; } = string.Empty;
            public string? ProfilePictureUrl { get; set; }
            public string LinkedPageId { get; set; } = string.Empty;
            public bool IsActive { get; set; } = false;
            public string AssignedCategories { get; set; } = "*";
            public string KeywordFilters { get; set; } = string.Empty;
            public int MaxPostsPerDay { get; set; } = 6;
            public int MinIntervalMinutes { get; set; } = 60;
        }

        public class UpdateInstagramAccountRequest
        {
            public bool? IsActive { get; set; }
            public string? AssignedCategories { get; set; }
            public string? KeywordFilters { get; set; }
            public int? MaxPostsPerDay { get; set; }
            public int? MinIntervalMinutes { get; set; }
        }

        private static string NormalizeCategories(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "*";
            var items = raw
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(c => Regex.Replace(c.ToLowerInvariant(), @"[^a-z0-9\-*]", ""))
                .Where(c => !string.IsNullOrEmpty(c))
                .Distinct()
                .ToList();
            if (items.Count == 0 || items.Contains("*") || items.Contains("all")) return "*";
            return string.Join(",", items);
        }

        private static string NormalizeKeywords(string? raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
            var items = raw
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(k => Regex.Replace(k, @"<[^>]*>", "").Trim())
                .Where(k => k.Length >= 2)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();
            return string.Join(",", items);
        }

        [HttpGet("config-status")]
        public async Task<IActionResult> GetConfigStatus()
        {
            var fbPagesCount = await _context.FacebookPageSettings.AsNoTracking().CountAsync();
            var igAccountsCount = await _context.InstagramAccountSettings.AsNoTracking().CountAsync();
            return Ok(new
            {
                graphApiVersion = _fbService.GetGraphApiVersion(),
                linkedFacebookPagesAvailable = fbPagesCount,
                connectedInstagramAccounts = igAccountsCount,
                requiredPermissions = new[] { "pages_show_list", "pages_read_engagement", "pages_manage_posts", "instagram_basic", "instagram_content_publish" }
            });
        }

        [HttpGet]
        public async Task<IActionResult> GetAccounts()
        {
            try
            {
                var utcToday = DateTime.UtcNow.Date;
                var accounts = await _context.InstagramAccountSettings.AsNoTracking().ToListAsync();
                var pageNames = await _context.FacebookPageSettings
                    .AsNoTracking()
                    .ToDictionaryAsync(p => p.PageId, p => p.PageName);

                var countsToday = await _context.InstagramPostLogs
                    .AsNoTracking()
                    .Where(l => l.Status == "Posted" && l.PostedAtUtc >= utcToday)
                    .GroupBy(l => l.IgUserId)
                    .Select(g => new { IgUserId = g.Key, Count = g.Count() })
                    .ToDictionaryAsync(x => x.IgUserId, x => x.Count);

                var dtos = accounts.Select(a => new
                {
                    igUserId = a.IgUserId,
                    username = a.Username,
                    name = a.Name,
                    profilePictureUrl = a.ProfilePictureUrl,
                    linkedPageId = a.LinkedPageId,
                    linkedPageName = pageNames.TryGetValue(a.LinkedPageId, out var pn) ? pn : "Missing Page",
                    hasLinkedToken = pageNames.ContainsKey(a.LinkedPageId),
                    isActive = a.IsActive,
                    assignedCategories = string.IsNullOrWhiteSpace(a.AssignedCategories) ? "*" : a.AssignedCategories,
                    keywordFilters = a.KeywordFilters ?? string.Empty,
                    maxPostsPerDay = a.MaxPostsPerDay,
                    minIntervalMinutes = a.MinIntervalMinutes,
                    lastPostTime = a.LastPostTime,
                    lastError = a.LastError,
                    postsToday = countsToday.TryGetValue(a.IgUserId, out var c) ? c : 0
                }).ToList();

                return Ok(dtos);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to load Instagram accounts", details = ex.Message });
            }
        }

        [HttpPost("discover")]
        public async Task<IActionResult> Discover()
        {
            try
            {
                var (accounts, warnings) = await _igService.DiscoverLinkedAccountsAsync();
                return Ok(new
                {
                    accounts,
                    warnings,
                    graphApiVersion = _fbService.GetGraphApiVersion()
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to discover linked Instagram accounts", details = ex.Message });
            }
        }

        [HttpPost("save")]
        public async Task<IActionResult> SaveAccounts([FromBody] List<SaveInstagramAccountRequest> request)
        {
            if (request == null || request.Count == 0)
            {
                return BadRequest(new { error = "No Instagram accounts provided" });
            }

            try
            {
                foreach (var item in request)
                {
                    if (string.IsNullOrWhiteSpace(item.IgUserId) || !Regex.IsMatch(item.IgUserId, @"^\d+$"))
                    {
                        return BadRequest(new { error = $"Invalid Instagram User ID '{item.IgUserId}'. It must be numeric." });
                    }

                    if (string.IsNullOrWhiteSpace(item.LinkedPageId) || !await _context.FacebookPageSettings.AnyAsync(p => p.PageId == item.LinkedPageId))
                    {
                        return BadRequest(new { error = $"Linked Facebook Page '{item.LinkedPageId}' is not saved in WorldNewzs." });
                    }

                    var existing = await _context.InstagramAccountSettings.FindAsync(item.IgUserId);
                    var assignedCategories = NormalizeCategories(item.AssignedCategories);
                    var keywordFilters = NormalizeKeywords(item.KeywordFilters);
                    var maxPostsPerDay = Math.Clamp(item.MaxPostsPerDay, 0, 50);
                    var minIntervalMinutes = Math.Clamp(item.MinIntervalMinutes, 0, 1440);

                    if (existing != null)
                    {
                        existing.Username = Regex.Replace(item.Username ?? "", @"<[^>]*>", "").Trim();
                        existing.Name = Regex.Replace(item.Name ?? "", @"<[^>]*>", "").Trim();
                        existing.ProfilePictureUrl = item.ProfilePictureUrl;
                        existing.LinkedPageId = item.LinkedPageId;
                        existing.IsActive = item.IsActive;
                        existing.AssignedCategories = assignedCategories;
                        existing.KeywordFilters = keywordFilters;
                        existing.MaxPostsPerDay = maxPostsPerDay;
                        existing.MinIntervalMinutes = minIntervalMinutes;
                        _context.InstagramAccountSettings.Update(existing);
                    }
                    else
                    {
                        await _context.InstagramAccountSettings.AddAsync(new InstagramAccountSetting
                        {
                            IgUserId = item.IgUserId,
                            Username = Regex.Replace(item.Username ?? "", @"<[^>]*>", "").Trim(),
                            Name = Regex.Replace(item.Name ?? "", @"<[^>]*>", "").Trim(),
                            ProfilePictureUrl = item.ProfilePictureUrl,
                            LinkedPageId = item.LinkedPageId,
                            // Default new accounts to paused unless explicitly activated after testing
                            IsActive = item.IsActive,
                            AssignedCategories = assignedCategories,
                            KeywordFilters = keywordFilters,
                            MaxPostsPerDay = maxPostsPerDay,
                            MinIntervalMinutes = minIntervalMinutes
                        });
                    }
                }

                await _context.SaveChangesAsync();
                return Ok(new { message = "Instagram account settings saved successfully." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to save Instagram accounts", details = ex.Message });
            }
        }

        [HttpPut("{igUserId}")]
        public async Task<IActionResult> UpdateAccount(string igUserId, [FromBody] UpdateInstagramAccountRequest request)
        {
            var account = await _context.InstagramAccountSettings.FindAsync(igUserId);
            if (account == null) return NotFound(new { error = "Instagram account not found" });

            if (request.IsActive.HasValue) account.IsActive = request.IsActive.Value;
            if (request.AssignedCategories != null) account.AssignedCategories = NormalizeCategories(request.AssignedCategories);
            if (request.KeywordFilters != null) account.KeywordFilters = NormalizeKeywords(request.KeywordFilters);
            if (request.MaxPostsPerDay.HasValue) account.MaxPostsPerDay = Math.Clamp(request.MaxPostsPerDay.Value, 0, 50);
            if (request.MinIntervalMinutes.HasValue) account.MinIntervalMinutes = Math.Clamp(request.MinIntervalMinutes.Value, 0, 1440);

            await _context.SaveChangesAsync();
            return Ok(new { message = "Instagram routing & limits updated." });
        }

        [HttpPost("toggle/{igUserId}")]
        public async Task<IActionResult> ToggleAccount(string igUserId)
        {
            var account = await _context.InstagramAccountSettings.FindAsync(igUserId);
            if (account == null) return NotFound(new { error = "Instagram account not found" });

            account.IsActive = !account.IsActive;
            await _context.SaveChangesAsync();
            return Ok(new { message = "Status updated.", isActive = account.IsActive });
        }

        [HttpDelete("{igUserId}")]
        public async Task<IActionResult> DeleteAccount(string igUserId)
        {
            var account = await _context.InstagramAccountSettings.FindAsync(igUserId);
            if (account == null) return NotFound(new { error = "Instagram account not found" });

            _context.InstagramAccountSettings.Remove(account);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Instagram account removed from WorldNewzs automation." });
        }

        [HttpGet("logs")]
        public async Task<IActionResult> GetLogs([FromQuery] string? igUserId = null, [FromQuery] int limit = 50)
        {
            limit = Math.Clamp(limit, 1, 200);
            var query = _context.InstagramPostLogs.AsNoTracking();
            if (!string.IsNullOrWhiteSpace(igUserId))
            {
                query = query.Where(l => l.IgUserId == igUserId.Trim());
            }
            var logs = await query.OrderByDescending(l => l.PostedAtUtc).Take(limit).ToListAsync();
            return Ok(logs);
        }

        [HttpPost("run-now")]
        public async Task<IActionResult> RunNow([FromQuery] bool ignoreSpacing = false)
        {
            var results = await _igService.RunScheduledAutoPostCycleAsync(ignoreSpacing);
            var posted = results.Count(r => r.Action == "posted");
            var failed = results.Count(r => r.Action == "failed");
            var summary = results.Count == 0
                ? "No active Instagram accounts configured."
                : string.Join(" | ", results.Select(r => $"@{r.Username}: {r.Action} ({r.Reason})"));

            return Ok(new { posted, failed, summary, results });
        }

        [HttpPost("test/{igUserId}")]
        public async Task<IActionResult> TestPost(string igUserId)
        {
            var account = await _context.InstagramAccountSettings.FindAsync(igUserId);
            if (account == null) return NotFound(new { error = "Instagram account not found" });

            var linkedPage = await _context.FacebookPageSettings.AsNoTracking().FirstOrDefaultAsync(p => p.PageId == account.LinkedPageId);
            if (linkedPage == null || string.IsNullOrWhiteSpace(linkedPage.AccessToken))
            {
                return BadRequest(new { error = "Linked Facebook Page token is missing. Re-connect the Facebook Page first." });
            }

            // Pick a fresh matching article with a valid public HTTPS JPEG/PNG image
            var newsCandidates = await _context.NewsArticles
                .AsNoTracking()
                .Include(a => a.Category)
                .OrderByDescending(a => a.PublishedAt ?? a.CachedAt)
                .Take(40)
                .ToListAsync();

            NewsArticle? matched = null;
            string category = "discover";
            string? imgUrl = null;
            string? slug = null;

            foreach (var art in newsCandidates)
            {
                var cat = (art.Category?.Name ?? "discover").ToLowerInvariant();
                if (!InstagramService.MatchesAccount(account, art, cat)) continue;
                if (!FacebookService.IsSafeForPublishing(art)) continue;
                if (!await _igService.IsValidPublicHttpsImageAsync(art.ImageUrl)) continue;
                matched = art;
                category = cat;
                imgUrl = art.ImageUrl!.Trim();
                break;
            }

            if (matched == null)
            {
                var enriched = await _context.EnrichedArticles
                    .AsNoTracking()
                    .Where(e => e.RetentionTier != "expired" && e.RefinedImageUrl != null && e.RefinedImageUrl.StartsWith("https://"))
                    .OrderByDescending(e => e.EnrichedAt)
                    .Take(30)
                    .ToListAsync();

                foreach (var e in enriched)
                {
                    var cat = string.IsNullOrWhiteSpace(e.Category) ? "discover" : e.Category.ToLowerInvariant();
                    var pseudo = new NewsArticle
                    {
                        Title = e.Headline,
                        Description = !string.IsNullOrWhiteSpace(e.SocialMediaHook) ? e.SocialMediaHook : e.Summary,
                        Url = e.Url,
                        ImageUrl = e.RefinedImageUrl
                    };
                    if (!InstagramService.MatchesAccount(account, pseudo, cat)) continue;
                    if (!FacebookService.IsSafeForPublishing(pseudo)) continue;
                    if (!await _igService.IsValidPublicHttpsImageAsync(e.RefinedImageUrl)) continue;
                    matched = pseudo;
                    category = cat;
                    imgUrl = e.RefinedImageUrl!.Trim();
                    slug = e.Slug;
                    break;
                }
            }

            if (matched == null || string.IsNullOrWhiteSpace(imgUrl))
            {
                return BadRequest(new { error = "No matching article with a valid public HTTPS JPEG/PNG image was found for a test post." });
            }

            var shareLink = InstagramService.BuildArticleShareUrl(matched, slug, category);
            var canonicalUrl = InstagramService.BuildCleanCanonicalUrl(matched, slug);
            var caption = InstagramService.BuildInstagramCaption(matched.Title, matched.Description, canonicalUrl, category);

            var result = await _igService.PublishImagePostAsync(account.IgUserId, linkedPage.AccessToken, imgUrl, caption);

            _context.InstagramPostLogs.Add(new InstagramPostLog
            {
                IgUserId = account.IgUserId,
                Username = account.Username,
                Category = category,
                ArticleTitle = matched.Title,
                ArticleUrl = matched.Url ?? string.Empty,
                ImageUrl = imgUrl,
                SharedLink = shareLink,
                ContainerId = result.ContainerId,
                InstagramMediaId = result.MediaId,
                Status = result.Success ? "Posted" : "Failed",
                RetryCount = 0,
                ErrorMessage = result.Success ? null : result.Error,
                PostedAtUtc = DateTime.UtcNow
            });

            if (result.Success)
            {
                account.LastPostTime = DateTime.UtcNow;
                account.LastError = null;
                await _context.SaveChangesAsync();
                return Ok(new { message = "Test Instagram post published! Check your Instagram profile.", mediaId = result.MediaId, sharedLink = shareLink });
            }

            account.LastError = result.Error;
            await _context.SaveChangesAsync();
            return BadRequest(new { error = "Instagram test post failed", details = result.Error });
        }
    }
}
