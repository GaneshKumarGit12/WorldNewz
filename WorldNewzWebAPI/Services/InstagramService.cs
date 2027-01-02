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
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;

namespace WorldNewzWebAPI.Services
{
    /// <summary>
    /// Official Instagram Graph API Content Publishing service (Business and Creator accounts).
    /// Reuses FacebookService helpers (Graph version, text sanitization, brand-safety checks,
    /// category/AI keyword matching) and linked Facebook Page Access Tokens without storing
    /// duplicate secrets.
    /// </summary>
    public class InstagramService
    {
        private readonly HttpClient _httpClient;
        private readonly WorldNewsDbContext _context;
        private readonly FacebookService _fbService;

        public InstagramService(HttpClient httpClient, WorldNewsDbContext context, FacebookService fbService)
        {
            _httpClient = httpClient;
            _context = context;
            _fbService = fbService;
        }

        public record DiscoveredInstagramAccount(
            string IgUserId,
            string Username,
            string Name,
            string? ProfilePictureUrl,
            string LinkedPageId,
            string LinkedPageName,
            bool AlreadySaved);

        public record InstagramPublishResult(
            bool Success,
            string? ContainerId,
            string? MediaId,
            string? Error,
            bool IsTransientError);

        public record InstagramAutoPostResult(
            string IgUserId,
            string Username,
            string Action,
            string Reason,
            string? ArticleTitle = null,
            string? SharedLink = null);

        public static string BuildArticleShareUrl(NewsArticle article, string? enrichedSlug, string category)
        {
            var slug = !string.IsNullOrWhiteSpace(enrichedSlug)
                ? enrichedSlug.Trim()
                : SlugHelper.GenerateSlug(article.Title);
            var campaign = string.IsNullOrWhiteSpace(category) ? "discover" : category.Trim().ToLowerInvariant();
            return $"https://worldnewzs.in/article/{Uri.EscapeDataString(slug)}?utm_source=instagram&utm_medium=social&utm_campaign={Uri.EscapeDataString(campaign)}";
        }

        public static string BuildCleanCanonicalUrl(NewsArticle article, string? enrichedSlug)
        {
            var slug = !string.IsNullOrWhiteSpace(enrichedSlug)
                ? enrichedSlug.Trim()
                : SlugHelper.GenerateSlug(article.Title);
            return $"https://worldnewzs.in/article/{Uri.EscapeDataString(slug)}";
        }

        /// <summary>
        /// Formats a clean, policy-compliant Instagram caption (up to 2,200 chars).
        /// Because Instagram captions do not make URLs clickable, we display the clean
        /// article path plus a "link in bio" note and 3-5 focused hashtags.
        /// </summary>
        public static string BuildInstagramCaption(string rawTitle, string? rawSummary, string canonicalArticleUrl, string category)
        {
            var title = FacebookService.CleanPostText(rawTitle);
            var summary = FacebookService.TruncateAtSentenceOrWord(FacebookService.CleanPostText(rawSummary), 320);
            var hashtags = FacebookService.BuildCategoryHashtag(category);

            var sb = new StringBuilder();
            sb.AppendLine(title);
            if (!string.IsNullOrWhiteSpace(summary) && !string.Equals(summary, title, StringComparison.OrdinalIgnoreCase))
            {
                sb.AppendLine();
                sb.AppendLine(summary);
            }
            sb.AppendLine();
            sb.AppendLine($"Read the full story at worldnewzs.in (link in bio):");
            sb.AppendLine(canonicalArticleUrl);
            sb.AppendLine();
            sb.Append($"#WorldNewzs #BreakingNews {hashtags}".Trim());

            var caption = sb.ToString();
            // Deduplicate repeated hashtags cleanly
            var hashTokens = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var lines = caption.Split('\n');
            if (lines.Length > 0)
            {
                var last = lines[lines.Length - 1].Split(' ', StringSplitOptions.RemoveEmptyEntries)
                    .Where(t => !t.StartsWith('#') || hashTokens.Add(t))
                    .Take(6);
                lines[lines.Length - 1] = string.Join(" ", last);
                caption = string.Join("\n", lines);
            }

            return caption.Length > 2180 ? caption.Substring(0, 2177) + "..." : caption;
        }

        public static bool MatchesAccount(InstagramAccountSetting account, NewsArticle article, string category)
        {
            var adapter = new FacebookPageSetting
            {
                PageId = account.IgUserId,
                PageName = account.Username,
                AssignedCategories = account.AssignedCategories,
                KeywordFilters = account.KeywordFilters
            };
            return FacebookService.MatchesPage(adapter, article, category);
        }

        /// <summary>
        /// Validates that an image URL is a public HTTPS image reachable by Meta's crawler.
        /// Rejects non-HTTPS, localhost, data URIs, SVGs, and broken/non-image URLs.
        /// </summary>
        public async Task<bool> IsValidPublicHttpsImageAsync(string? imageUrl)
        {
            if (string.IsNullOrWhiteSpace(imageUrl)) return false;
            var url = imageUrl.Trim();

            if (!Uri.TryCreate(url, UriKind.Absolute, out var uri)) return false;
            if (uri.Scheme != Uri.UriSchemeHttps) return false;
            if (uri.IsLoopback || uri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase)) return false;

            var pathLower = uri.AbsolutePath.ToLowerInvariant();
            if (pathLower.EndsWith(".svg") || pathLower.EndsWith(".gif") || pathLower.EndsWith(".webp"))
            {
                // Meta's official IG image publishing requires JPEG/PNG (reject SVG/GIF/WebP)
                return false;
            }

            try
            {
                using var req = new HttpRequestMessage(HttpMethod.Head, url);
                req.Headers.UserAgent.ParseAdd("WorldNewzApp/1.0 (+https://worldnewzs.in)");
                using var res = await _httpClient.SendAsync(req);
                if (!res.IsSuccessStatusCode)
                {
                    // Some CDNs reject HEAD with 403/405; do not hard-block solely on HEAD 405
                    return (int)res.StatusCode == 405 || (int)res.StatusCode == 403;
                }

                var mediaType = res.Content.Headers.ContentType?.MediaType?.ToLowerInvariant();
                if (!string.IsNullOrEmpty(mediaType))
                {
                    // Instagram officially supports JPEG and PNG image containers
                    return mediaType is "image/jpeg" or "image/jpg" or "image/png";
                }
                return true;
            }
            catch
            {
                return false;
            }
        }

        /// <summary>
        /// Discovers Instagram Business/Creator accounts linked to saved Facebook Pages.
        /// Requires instagram_basic + instagram_content_publish permissions on the Page token.
        /// </summary>
        public async Task<(List<DiscoveredInstagramAccount> Accounts, List<string> Warnings)> DiscoverLinkedAccountsAsync()
        {
            var discovered = new List<DiscoveredInstagramAccount>();
            var warnings = new List<string>();
            var graphVersion = _fbService.GetGraphApiVersion();

            var pages = await _context.FacebookPageSettings.AsNoTracking().ToListAsync();
            if (pages.Count == 0)
            {
                warnings.Add("Connect at least one Facebook Page first under Manage Facebook Pages.");
                return (discovered, warnings);
            }

            var existingIds = (await _context.InstagramAccountSettings
                .AsNoTracking()
                .Select(i => i.IgUserId)
                .ToListAsync()).ToHashSet();

            foreach (var page in pages)
            {
                if (string.IsNullOrWhiteSpace(page.AccessToken)) continue;
                try
                {
                    var url = $"https://graph.facebook.com/{graphVersion}/{page.PageId}?fields=instagram_business_account{{id,username,name,profile_picture_url}}";
                    using var req = new HttpRequestMessage(HttpMethod.Get, url);
                    req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", page.AccessToken);

                    var res = await _httpClient.SendAsync(req);
                    var body = await res.Content.ReadAsStringAsync();

                    if (!res.IsSuccessStatusCode)
                    {
                        warnings.Add($"{page.PageName}: {ExtractMetaError(body, page.AccessToken)}");
                        continue;
                    }

                    using var doc = JsonDocument.Parse(body);
                    if (doc.RootElement.TryGetProperty("instagram_business_account", out var igEl) && igEl.ValueKind == JsonValueKind.Object)
                    {
                        var igId = igEl.TryGetProperty("id", out var idEl) ? idEl.GetString() ?? "" : "";
                        if (string.IsNullOrWhiteSpace(igId)) continue;

                        discovered.Add(new DiscoveredInstagramAccount(
                            IgUserId: igId,
                            Username: igEl.TryGetProperty("username", out var uEl) ? uEl.GetString() ?? "" : "",
                            Name: igEl.TryGetProperty("name", out var nEl) ? nEl.GetString() ?? "" : page.PageName,
                            ProfilePictureUrl: igEl.TryGetProperty("profile_picture_url", out var pEl) ? pEl.GetString() : null,
                            LinkedPageId: page.PageId,
                            LinkedPageName: page.PageName,
                            AlreadySaved: existingIds.Contains(igId)));
                    }
                    else
                    {
                        warnings.Add($"{page.PageName}: No Instagram Business/Creator account linked yet.");
                    }
                }
                catch (Exception ex)
                {
                    warnings.Add($"{page.PageName}: {ex.Message}");
                }
            }

            return (discovered, warnings);
        }

        /// <summary>
        /// Official 2-step Instagram Content Publishing flow:
        /// 1. POST /{ig-user-id}/media (image_url + caption) -> container_id
        /// 2. Poll GET /{container_id}?fields=status_code until FINISHED (if IN_PROGRESS)
        /// 3. POST /{ig-user-id}/media_publish (creation_id) -> media_id
        /// Includes transient error retry (max 2 retries with short backoff).
        /// </summary>
        public async Task<InstagramPublishResult> PublishImagePostAsync(
            string igUserId,
            string pageAccessToken,
            string imageUrl,
            string caption,
            string? graphVersionOverride = null)
        {
            var version = graphVersionOverride ?? _fbService.GetGraphApiVersion();
            string? lastContainerId = null;
            string? lastError = null;
            bool lastTransient = false;

            for (int attempt = 0; attempt < 2; attempt++)
            {
                try
                {
                    if (attempt > 0)
                    {
                        await Task.Delay(TimeSpan.FromSeconds(3 * attempt));
                    }

                    // Step 1: Create media container
                    using var createReq = new HttpRequestMessage(HttpMethod.Post, $"https://graph.facebook.com/{version}/{igUserId}/media");
                    createReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", pageAccessToken);
                    createReq.Content = new FormUrlEncodedContent(new Dictionary<string, string>
                    {
                        ["image_url"] = imageUrl,
                        ["caption"] = caption
                    });

                    var createRes = await _httpClient.SendAsync(createReq);
                    var createBody = await createRes.Content.ReadAsStringAsync();

                    if (!createRes.IsSuccessStatusCode)
                    {
                        lastError = ExtractMetaError(createBody, pageAccessToken);
                        lastTransient = (int)createRes.StatusCode >= 500 || (int)createRes.StatusCode == 429;
                        if (!lastTransient) return new InstagramPublishResult(false, null, null, lastError, false);
                        continue;
                    }

                    using var createDoc = JsonDocument.Parse(createBody);
                    var containerId = createDoc.RootElement.TryGetProperty("id", out var idEl) ? idEl.GetString() : null;
                    if (string.IsNullOrWhiteSpace(containerId))
                    {
                        return new InstagramPublishResult(false, null, null, "Instagram did not return a container ID.", false);
                    }
                    lastContainerId = containerId;

                    // Step 2: Check container status (wait briefly if IN_PROGRESS)
                    var ready = await WaitForContainerReadyAsync(containerId, pageAccessToken, version);
                    if (!ready.Ready)
                    {
                        lastError = ready.Error ?? "Media container did not finish processing.";
                        lastTransient = ready.IsTransient;
                        if (!lastTransient) return new InstagramPublishResult(false, containerId, null, lastError, false);
                        continue;
                    }

                    // Step 3: Publish media container
                    using var pubReq = new HttpRequestMessage(HttpMethod.Post, $"https://graph.facebook.com/{version}/{igUserId}/media_publish");
                    pubReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", pageAccessToken);
                    pubReq.Content = new FormUrlEncodedContent(new Dictionary<string, string>
                    {
                        ["creation_id"] = containerId
                    });

                    var pubRes = await _httpClient.SendAsync(pubReq);
                    var pubBody = await pubRes.Content.ReadAsStringAsync();

                    if (pubRes.IsSuccessStatusCode)
                    {
                        string? mediaId = null;
                        try
                        {
                            using var pubDoc = JsonDocument.Parse(pubBody);
                            mediaId = pubDoc.RootElement.TryGetProperty("id", out var mEl) ? mEl.GetString() : null;
                        }
                        catch { }
                        return new InstagramPublishResult(true, containerId, mediaId, null, false);
                    }

                    lastError = ExtractMetaError(pubBody, pageAccessToken);
                    lastTransient = (int)pubRes.StatusCode >= 500 || (int)pubRes.StatusCode == 429;
                    if (!lastTransient) return new InstagramPublishResult(false, containerId, null, lastError, false);
                }
                catch (Exception ex)
                {
                    lastError = ex.Message;
                    lastTransient = true;
                }
            }

            return new InstagramPublishResult(false, lastContainerId, null, lastError ?? "Unknown Instagram publish error.", lastTransient);
        }

        private async Task<(bool Ready, string? Error, bool IsTransient)> WaitForContainerReadyAsync(string containerId, string token, string version)
        {
            for (int poll = 0; poll < 4; poll++)
            {
                try
                {
                    using var statusReq = new HttpRequestMessage(HttpMethod.Get, $"https://graph.facebook.com/{version}/{containerId}?fields=status_code,status");
                    statusReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
                    var statusRes = await _httpClient.SendAsync(statusReq);
                    var statusBody = await statusRes.Content.ReadAsStringAsync();

                    if (!statusRes.IsSuccessStatusCode)
                    {
                        return (false, ExtractMetaError(statusBody, token), (int)statusRes.StatusCode >= 500);
                    }

                    using var doc = JsonDocument.Parse(statusBody);
                    var code = doc.RootElement.TryGetProperty("status_code", out var sc) ? sc.GetString()?.ToUpperInvariant() : "FINISHED";

                    if (code is "FINISHED" or "PUBLISHED")
                    {
                        return (true, null, false);
                    }
                    if (code is "ERROR" or "EXPIRED")
                    {
                        var detail = doc.RootElement.TryGetProperty("status", out var st) ? st.GetString() : code;
                        return (false, $"Container status: {detail}", false);
                    }

                    await Task.Delay(TimeSpan.FromSeconds(2));
                }
                catch (Exception ex)
                {
                    return (false, ex.Message, true);
                }
            }

            return (false, "Timed out waiting for Instagram media container processing.", true);
        }

        /// <summary>
        /// Unified scheduler hook called after FacebookAutoPostJob runs Facebook.
        /// Independently respects each IG account's IsActive, daily cap, spacing, deduplication,
        /// brand-safety, and valid public JPEG/PNG image requirement.
        /// </summary>
        public async Task<List<InstagramAutoPostResult>> RunScheduledAutoPostCycleAsync(bool ignoreSpacing = false)
        {
            var results = new List<InstagramAutoPostResult>();
            List<InstagramAccountSetting> activeAccounts;
            try
            {
                activeAccounts = await _context.InstagramAccountSettings.Where(a => a.IsActive).ToListAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[InstagramAutoPost] Failed querying accounts: {ex.Message}");
                return results;
            }

            if (activeAccounts.Count == 0)
            {
                return results;
            }

            var pageMap = await _context.FacebookPageSettings
                .AsNoTracking()
                .ToDictionaryAsync(p => p.PageId, p => p);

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
            var graphVersion = _fbService.GetGraphApiVersion();

            foreach (var account in activeAccounts)
            {
                try
                {
                    if (!pageMap.TryGetValue(account.LinkedPageId, out var linkedPage) || string.IsNullOrWhiteSpace(linkedPage.AccessToken))
                    {
                        results.Add(new InstagramAutoPostResult(account.IgUserId, account.Username, "skipped", "Linked Facebook Page token missing"));
                        continue;
                    }

                    // Daily cap check
                    if (account.MaxPostsPerDay > 0)
                    {
                        int postedToday = await _context.InstagramPostLogs
                            .AsNoTracking()
                            .CountAsync(l => l.IgUserId == account.IgUserId && l.Status == "Posted" && l.PostedAtUtc >= utcToday);
                        if (postedToday >= account.MaxPostsPerDay)
                        {
                            results.Add(new InstagramAutoPostResult(account.IgUserId, account.Username, "skipped", $"Daily cap reached ({postedToday}/{account.MaxPostsPerDay})"));
                            continue;
                        }
                    }

                    // Spacing check
                    if (!ignoreSpacing && account.MinIntervalMinutes > 0 && account.LastPostTime.HasValue)
                    {
                        var lastUtc = account.LastPostTime.Value.Kind == DateTimeKind.Utc
                            ? account.LastPostTime.Value
                            : DateTime.SpecifyKind(account.LastPostTime.Value, DateTimeKind.Utc);
                        var minutesSince = (DateTime.UtcNow - lastUtc).TotalMinutes;
                        if (minutesSince < account.MinIntervalMinutes)
                        {
                            var remaining = Math.Ceiling(account.MinIntervalMinutes - minutesSince);
                            results.Add(new InstagramAutoPostResult(account.IgUserId, account.Username, "skipped", $"Spacing active ({remaining}m remaining)"));
                            continue;
                        }
                    }

                    var postedOrExhaustedUrls = (await _context.InstagramPostLogs
                        .AsNoTracking()
                        .Where(l => l.IgUserId == account.IgUserId &&
                                    (l.Status == "Posted" || l.RetryCount >= 2) &&
                                    !string.IsNullOrEmpty(l.ArticleUrl))
                        .Select(l => l.ArticleUrl)
                        .ToListAsync()).ToHashSet(StringComparer.OrdinalIgnoreCase);

                    // Pick newest eligible article WITH a valid public HTTPS JPEG/PNG image
                    NewsArticle? pickedArticle = null;
                    string pickedCategory = "discover";
                    string? pickedSlug = null;
                    string? pickedHook = null;
                    string? pickedImageUrl = null;

                    foreach (var art in newsCandidates)
                    {
                        var url = (art.Url ?? string.Empty).Trim();
                        if (string.IsNullOrEmpty(url) || postedOrExhaustedUrls.Contains(url)) continue;
                        var cat = (art.Category?.Name ?? "discover").Trim().ToLowerInvariant();
                        if (!MatchesAccount(account, art, cat)) continue;
                        if (!FacebookService.IsSafeForPublishing(art)) continue;

                        var matchEnriched = enrichedCandidates.FirstOrDefault(e => string.Equals(e.Url, url, StringComparison.OrdinalIgnoreCase));
                        var candidateImg = !string.IsNullOrWhiteSpace(matchEnriched?.RefinedImageUrl) ? matchEnriched!.RefinedImageUrl : art.ImageUrl;
                        if (!await IsValidPublicHttpsImageAsync(candidateImg)) continue;

                        pickedArticle = art;
                        pickedCategory = cat;
                        pickedSlug = matchEnriched?.Slug;
                        pickedHook = matchEnriched?.SocialMediaHook;
                        pickedImageUrl = candidateImg!.Trim();
                        break;
                    }

                    // Fallback to EnrichedArticles
                    if (pickedArticle == null)
                    {
                        foreach (var e in enrichedCandidates)
                        {
                            var url = (e.Url ?? string.Empty).Trim();
                            if (string.IsNullOrEmpty(url) || postedOrExhaustedUrls.Contains(url)) continue;
                            var cat = string.IsNullOrWhiteSpace(e.Category) ? "discover" : e.Category.Trim().ToLowerInvariant();
                            if (SlugHelper.IsDealOrShoppingContent(e.Headline, cat, e.Summary) &&
                                !account.AssignedCategories.Contains("shopping", StringComparison.OrdinalIgnoreCase))
                            {
                                continue;
                            }

                            var pseudo = new NewsArticle
                            {
                                Title = e.Headline,
                                Description = !string.IsNullOrWhiteSpace(e.SocialMediaHook) ? e.SocialMediaHook : e.Summary,
                                Url = url,
                                ImageUrl = e.RefinedImageUrl,
                                PublishedAt = e.PublishedAt ?? e.EnrichedAt
                            };
                            if (!MatchesAccount(account, pseudo, cat)) continue;
                            if (!FacebookService.IsSafeForPublishing(pseudo)) continue;
                            if (!await IsValidPublicHttpsImageAsync(e.RefinedImageUrl)) continue;

                            pickedArticle = pseudo;
                            pickedCategory = cat;
                            pickedSlug = e.Slug;
                            pickedHook = e.SocialMediaHook;
                            pickedImageUrl = e.RefinedImageUrl!.Trim();
                            break;
                        }
                    }

                    if (pickedArticle == null || string.IsNullOrWhiteSpace(pickedImageUrl))
                    {
                        results.Add(new InstagramAutoPostResult(account.IgUserId, account.Username, "skipped", "No fresh unposted matching article with valid HTTPS JPEG/PNG image"));
                        continue;
                    }

                    var shareLink = BuildArticleShareUrl(pickedArticle, pickedSlug, pickedCategory);
                    var canonicalUrl = BuildCleanCanonicalUrl(pickedArticle, pickedSlug);
                    var caption = BuildInstagramCaption(
                        pickedArticle.Title,
                        !string.IsNullOrWhiteSpace(pickedHook) ? pickedHook : pickedArticle.Description,
                        canonicalUrl,
                        pickedCategory);

                    var publishResult = await PublishImagePostAsync(account.IgUserId, linkedPage.AccessToken, pickedImageUrl, caption, graphVersion);

                    var existingFailed = await _context.InstagramPostLogs
                        .FirstOrDefaultAsync(l => l.IgUserId == account.IgUserId && l.ArticleUrl == pickedArticle.Url && l.Status != "Posted");

                    if (existingFailed != null)
                    {
                        existingFailed.RetryCount += 1;
                        existingFailed.ContainerId = publishResult.ContainerId;
                        existingFailed.InstagramMediaId = publishResult.MediaId;
                        existingFailed.Status = publishResult.Success ? "Posted" : (publishResult.IsTransientError && existingFailed.RetryCount < 2 ? "Retrying" : "Failed");
                        existingFailed.ErrorMessage = publishResult.Success ? null : Truncate(publishResult.Error);
                        existingFailed.PostedAtUtc = DateTime.UtcNow;
                    }
                    else
                    {
                        _context.InstagramPostLogs.Add(new InstagramPostLog
                        {
                            IgUserId = account.IgUserId,
                            Username = account.Username,
                            Category = pickedCategory,
                            ArticleTitle = pickedArticle.Title,
                            ArticleUrl = pickedArticle.Url ?? string.Empty,
                            ImageUrl = pickedImageUrl,
                            SharedLink = shareLink,
                            ContainerId = publishResult.ContainerId,
                            InstagramMediaId = publishResult.MediaId,
                            Status = publishResult.Success ? "Posted" : (publishResult.IsTransientError ? "Retrying" : "Failed"),
                            RetryCount = publishResult.Success ? 0 : 1,
                            ErrorMessage = publishResult.Success ? null : Truncate(publishResult.Error),
                            PostedAtUtc = DateTime.UtcNow
                        });
                    }

                    var dbAccount = await _context.InstagramAccountSettings.FindAsync(account.IgUserId);
                    if (dbAccount != null)
                    {
                        if (publishResult.Success)
                        {
                            dbAccount.LastPostTime = DateTime.UtcNow;
                            dbAccount.LastError = null;
                        }
                        else
                        {
                            dbAccount.LastError = Truncate(publishResult.Error);
                        }
                    }

                    await _context.SaveChangesAsync();

                    if (publishResult.Success)
                    {
                        Console.WriteLine($"[InstagramAutoPost] Posted to '@{account.Username}' [{pickedCategory}]: {pickedArticle.Title}");
                        results.Add(new InstagramAutoPostResult(account.IgUserId, account.Username, "posted", $"Posted [{pickedCategory}]", pickedArticle.Title, shareLink));
                    }
                    else
                    {
                        Console.WriteLine($"[InstagramAutoPost] Failed '@{account.Username}': {publishResult.Error}");
                        results.Add(new InstagramAutoPostResult(account.IgUserId, account.Username, "failed", Truncate(publishResult.Error) ?? "Instagram API error", pickedArticle.Title, shareLink));
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[InstagramAutoPost] Exception for '@{account.Username}': {ex.Message}");
                    results.Add(new InstagramAutoPostResult(account.IgUserId, account.Username, "failed", ex.Message));
                }
            }

            return results;
        }

        private static string ExtractMetaError(string body, string? secretToRedact)
        {
            string msg = body;
            try
            {
                using var doc = JsonDocument.Parse(body);
                if (doc.RootElement.TryGetProperty("error", out var err))
                {
                    var m = err.TryGetProperty("message", out var mEl) ? mEl.GetString() : null;
                    var c = err.TryGetProperty("code", out var cEl) ? cEl.ToString() : null;
                    if (!string.IsNullOrWhiteSpace(m))
                    {
                        msg = !string.IsNullOrWhiteSpace(c) ? $"Code {c}: {m}" : m;
                    }
                }
            }
            catch { }

            if (!string.IsNullOrEmpty(secretToRedact))
            {
                msg = msg.Replace(secretToRedact, "[redacted]");
            }
            return Truncate(msg) ?? "Meta Graph API error";
        }

        private static string? Truncate(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            return value.Length > 500 ? value.Substring(0, 500) : value;
        }
    }
}
