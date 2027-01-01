using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [AdminAuthorize]
    public class FacebookSettingsController : ControllerBase
    {
        private readonly WorldNewsDbContext _context;
        private readonly HttpClient _httpClient;
        private readonly IConfiguration _config;
        private readonly FacebookService _fbService;

        public FacebookSettingsController(
            WorldNewsDbContext context,
            HttpClient httpClient,
            IConfiguration config,
            FacebookService fbService)
        {
            _context = context;
            _httpClient = httpClient;
            _config = config;
            _fbService = fbService;
        }

        public class FacebookPageSettingDto
        {
            public string PageId { get; set; } = string.Empty;
            public string PageName { get; set; } = string.Empty;
            public string MaskedToken { get; set; } = string.Empty;
            public bool IsActive { get; set; }
            public DateTime? LastPostTime { get; set; }
            public string AssignedCategories { get; set; } = "*";
            public string KeywordFilters { get; set; } = string.Empty;
            public int MaxPostsPerDay { get; set; } = 10;
            public int MinIntervalMinutes { get; set; } = 30;
            public bool IsLongLivedToken { get; set; }
            public DateTime? TokenExpiresAtUtc { get; set; }
            public string? LastError { get; set; }
            public int PostsToday { get; set; }
        }

        public class FetchPagesRequest
        {
            public string UserAccessToken { get; set; } = string.Empty;
        }

        public class SavePageSettingsRequest
        {
            public string PageId { get; set; } = string.Empty;
            public string PageName { get; set; } = string.Empty;
            public string AccessToken { get; set; } = string.Empty;
            public bool IsActive { get; set; } = true;
            public string AssignedCategories { get; set; } = "*";
            public string KeywordFilters { get; set; } = string.Empty;
            public int MaxPostsPerDay { get; set; } = 10;
            public int MinIntervalMinutes { get; set; } = 30;
            public bool IsLongLivedToken { get; set; }
            public DateTime? TokenExpiresAtUtc { get; set; }
        }

        public class UpdatePageSettingsRequest
        {
            public bool? IsActive { get; set; }
            public string? AssignedCategories { get; set; }
            public string? KeywordFilters { get; set; }
            public int? MaxPostsPerDay { get; set; }
            public int? MinIntervalMinutes { get; set; }
        }

        private string? GetEnvOrConfig(string key) =>
            _config[key] ?? Environment.GetEnvironmentVariable(key);

        private static string MaskToken(string token)
        {
            if (string.IsNullOrEmpty(token)) return string.Empty;
            if (token.Length <= 8) return "********";
            return $"{token.Substring(0, 6)}...{token.Substring(token.Length - 5)}";
        }

        private static bool IsMasked(string token) =>
            !string.IsNullOrEmpty(token) && token.Contains("...");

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
        public IActionResult GetConfigStatus()
        {
            var hasAppId = !string.IsNullOrWhiteSpace(GetEnvOrConfig("FACEBOOK_APP_ID") ?? GetEnvOrConfig("META_APP_ID"));
            var hasAppSecret = !string.IsNullOrWhiteSpace(GetEnvOrConfig("FACEBOOK_APP_SECRET") ?? GetEnvOrConfig("META_APP_SECRET"));
            var hasFallbackPage = !string.IsNullOrWhiteSpace(GetEnvOrConfig("FACEBOOK_PAGE_ID"))
                                  && !string.IsNullOrWhiteSpace(GetEnvOrConfig("FACEBOOK_ACCESS_TOKEN"));

            return Ok(new
            {
                appConfigured = hasAppId && hasAppSecret,
                hasAppId,
                hasAppSecret,
                hasEnvFallback = hasFallbackPage,
                graphApiVersion = _fbService.GetGraphApiVersion()
            });
        }

        [HttpGet]
        public async Task<IActionResult> GetSettings()
        {
            try
            {
                var utcToday = DateTime.UtcNow.Date;
                var settings = await _context.FacebookPageSettings.AsNoTracking().ToListAsync();
                var countsByPage = await _context.FacebookPostLogs
                    .AsNoTracking()
                    .Where(l => l.Status == "Posted" && l.PostedAtUtc >= utcToday)
                    .GroupBy(l => l.PageId)
                    .Select(g => new { PageId = g.Key, Count = g.Count() })
                    .ToDictionaryAsync(x => x.PageId, x => x.Count);

                var dtos = settings.Select(s => new FacebookPageSettingDto
                {
                    PageId = s.PageId,
                    PageName = s.PageName,
                    MaskedToken = MaskToken(s.AccessToken),
                    IsActive = s.IsActive,
                    LastPostTime = s.LastPostTime,
                    AssignedCategories = string.IsNullOrWhiteSpace(s.AssignedCategories) ? "*" : s.AssignedCategories,
                    KeywordFilters = s.KeywordFilters ?? string.Empty,
                    MaxPostsPerDay = s.MaxPostsPerDay,
                    MinIntervalMinutes = s.MinIntervalMinutes,
                    IsLongLivedToken = s.IsLongLivedToken,
                    TokenExpiresAtUtc = s.TokenExpiresAtUtc,
                    LastError = s.LastError,
                    PostsToday = countsByPage.TryGetValue(s.PageId, out var c) ? c : 0
                }).ToList();

                return Ok(dtos);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to retrieve settings", details = ex.Message });
            }
        }

        [HttpGet("logs")]
        public async Task<IActionResult> GetPostLogs([FromQuery] string? pageId = null, [FromQuery] int limit = 50)
        {
            try
            {
                limit = Math.Clamp(limit, 1, 200);
                var query = _context.FacebookPostLogs.AsNoTracking();
                if (!string.IsNullOrWhiteSpace(pageId))
                {
                    query = query.Where(l => l.PageId == pageId.Trim());
                }

                var logs = await query
                    .OrderByDescending(l => l.PostedAtUtc)
                    .Take(limit)
                    .ToListAsync();

                return Ok(logs);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to retrieve post logs", details = ex.Message });
            }
        }

        [HttpPost("fetch-pages")]
        public async Task<IActionResult> FetchPages([FromBody] FetchPagesRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.UserAccessToken))
            {
                return BadRequest(new { error = "User Access Token is required" });
            }

            var graphVersion = _fbService.GetGraphApiVersion();
            var userToken = request.UserAccessToken.Trim();
            var appId = (GetEnvOrConfig("FACEBOOK_APP_ID") ?? GetEnvOrConfig("META_APP_ID"))?.Trim().Trim('"', '\'');
            var appSecret = (GetEnvOrConfig("FACEBOOK_APP_SECRET") ?? GetEnvOrConfig("META_APP_SECRET"))?.Trim().Trim('"', '\'');

            bool exchangedLongLived = false;
            DateTime? userTokenExpiresAtUtc = null;
            string? exchangeWarning = null;

            try
            {
                // Exchange short-lived User Token for long-lived User Token when Meta App credentials are configured.
                // Page Access Tokens fetched from /me/accounts with a long-lived User Token do not expire unless revoked.
                if (!string.IsNullOrWhiteSpace(appId) && !string.IsNullOrWhiteSpace(appSecret))
                {
                    var exchangeUrl =
                        $"https://graph.facebook.com/{graphVersion}/oauth/access_token" +
                        $"?grant_type=fb_exchange_token" +
                        $"&client_id={Uri.EscapeDataString(appId)}" +
                        $"&client_secret={Uri.EscapeDataString(appSecret)}" +
                        $"&fb_exchange_token={Uri.EscapeDataString(userToken)}";

                    var exchangeRes = await _httpClient.GetAsync(exchangeUrl);
                    var exchangeBody = await exchangeRes.Content.ReadAsStringAsync();

                    if (exchangeRes.IsSuccessStatusCode)
                    {
                        using var exDoc = JsonDocument.Parse(exchangeBody);
                        if (exDoc.RootElement.TryGetProperty("access_token", out var longTokEl) &&
                            !string.IsNullOrWhiteSpace(longTokEl.GetString()))
                        {
                            userToken = longTokEl.GetString()!;
                            exchangedLongLived = true;
                            if (exDoc.RootElement.TryGetProperty("expires_in", out var expEl) && expEl.TryGetInt64(out var expSec))
                            {
                                userTokenExpiresAtUtc = DateTime.UtcNow.AddSeconds(expSec);
                            }
                        }
                    }
                    else
                    {
                        string metaErr = $"HTTP {(int)exchangeRes.StatusCode}";
                        try
                        {
                            using var errDoc = JsonDocument.Parse(exchangeBody);
                            if (errDoc.RootElement.TryGetProperty("error", out var errObj))
                            {
                                var msg = errObj.TryGetProperty("message", out var m) ? m.GetString() : null;
                                var code = errObj.TryGetProperty("code", out var c) ? c.ToString() : null;
                                if (!string.IsNullOrWhiteSpace(msg))
                                {
                                    metaErr = !string.IsNullOrWhiteSpace(code) ? $"Code {code}: {msg}" : msg;
                                }
                            }
                        }
                        catch { }

                        if (!string.IsNullOrEmpty(appSecret)) metaErr = metaErr.Replace(appSecret, "[redacted]");
                        if (!string.IsNullOrEmpty(userToken)) metaErr = metaErr.Replace(userToken, "[redacted]");

                        exchangeWarning = $"Long-lived token exchange failed ({metaErr}). Verify FACEBOOK_APP_ID / FACEBOOK_APP_SECRET on Render and confirm the token came from the same Meta App. Proceeding with the provided token.";
                    }
                }
                else
                {
                    exchangeWarning = "FACEBOOK_APP_ID / FACEBOOK_APP_SECRET are not set on the server. Fetched Page tokens may be short-lived (~1-2 hours).";
                }

                using var accountsReq = new HttpRequestMessage(HttpMethod.Get, $"https://graph.facebook.com/{graphVersion}/me/accounts?fields=id,name,access_token,category&limit=100");
                accountsReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", userToken);

                var response = await _httpClient.SendAsync(accountsReq);
                var content = await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    return BadRequest(new { error = "Facebook API returned an error", details = content });
                }

                using var doc = JsonDocument.Parse(content);
                var root = doc.RootElement;
                var pagesList = new List<object>();

                if (root.TryGetProperty("data", out var dataProp) && dataProp.ValueKind == JsonValueKind.Array)
                {
                    foreach (var element in dataProp.EnumerateArray())
                    {
                        var id = element.TryGetProperty("id", out var idProp) ? idProp.GetString() ?? "" : "";
                        var name = element.TryGetProperty("name", out var nameProp) ? nameProp.GetString() ?? "" : "";
                        var token = element.TryGetProperty("access_token", out var tokProp) ? tokProp.GetString() ?? "" : "";
                        var category = element.TryGetProperty("category", out var catProp) ? catProp.GetString() : "";

                        pagesList.Add(new
                        {
                            pageId = id,
                            pageName = name,
                            accessToken = token,
                            maskedToken = MaskToken(token),
                            category,
                            isLongLivedToken = exchangedLongLived,
                            tokenExpiresAtUtc = exchangedLongLived ? (DateTime?)null : userTokenExpiresAtUtc
                        });
                    }
                }

                return Ok(new
                {
                    pages = pagesList,
                    exchangedLongLived,
                    warning = exchangeWarning,
                    graphApiVersion = graphVersion
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to fetch pages from Facebook", details = ex.Message });
            }
        }

        [HttpPost("save")]
        public async Task<IActionResult> SaveSettings([FromBody] List<SavePageSettingsRequest> request)
        {
            if (request == null)
            {
                return BadRequest(new { error = "Invalid request payload" });
            }

            try
            {
                foreach (var item in request)
                {
                    if (string.IsNullOrWhiteSpace(item.PageId)) continue;

                    if (!Regex.IsMatch(item.PageId, @"^\d+$"))
                    {
                        return BadRequest(new { error = $"Invalid Facebook Page ID '{item.PageId}'. It must be numeric." });
                    }

                    var sanitizedPageName = Regex.Replace(item.PageName ?? "", @"<[^>]*>", "").Trim();
                    var assignedCategories = NormalizeCategories(item.AssignedCategories);
                    var keywordFilters = NormalizeKeywords(item.KeywordFilters);
                    var maxPostsPerDay = Math.Clamp(item.MaxPostsPerDay, 0, 100);
                    var minIntervalMinutes = Math.Clamp(item.MinIntervalMinutes, 0, 1440);

                    var existing = await _context.FacebookPageSettings.FindAsync(item.PageId);
                    var tokenToSave = item.AccessToken;

                    if (existing != null)
                    {
                        if (!IsMasked(tokenToSave) && !string.IsNullOrWhiteSpace(tokenToSave))
                        {
                            existing.AccessToken = tokenToSave;
                            existing.IsLongLivedToken = item.IsLongLivedToken;
                            existing.TokenExpiresAtUtc = item.TokenExpiresAtUtc;
                            existing.LastError = null;
                        }

                        existing.PageName = sanitizedPageName;
                        existing.IsActive = item.IsActive;
                        existing.AssignedCategories = assignedCategories;
                        existing.KeywordFilters = keywordFilters;
                        existing.MaxPostsPerDay = maxPostsPerDay;
                        existing.MinIntervalMinutes = minIntervalMinutes;
                        _context.FacebookPageSettings.Update(existing);
                    }
                    else
                    {
                        if (IsMasked(tokenToSave) || string.IsNullOrWhiteSpace(tokenToSave))
                        {
                            return BadRequest(new { error = $"Cannot save new page '{sanitizedPageName}' without a valid token. Please re-authenticate." });
                        }

                        var newSetting = new FacebookPageSetting
                        {
                            PageId = item.PageId,
                            PageName = sanitizedPageName,
                            AccessToken = tokenToSave,
                            IsActive = item.IsActive,
                            AssignedCategories = assignedCategories,
                            KeywordFilters = keywordFilters,
                            MaxPostsPerDay = maxPostsPerDay,
                            MinIntervalMinutes = minIntervalMinutes,
                            IsLongLivedToken = item.IsLongLivedToken,
                            TokenExpiresAtUtc = item.TokenExpiresAtUtc
                        };
                        await _context.FacebookPageSettings.AddAsync(newSetting);
                    }
                }

                await _context.SaveChangesAsync();
                return Ok(new { message = "Settings saved successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to save settings", details = ex.Message });
            }
        }

        [HttpPut("{pageId}")]
        public async Task<IActionResult> UpdatePage(string pageId, [FromBody] UpdatePageSettingsRequest request)
        {
            try
            {
                var page = await _context.FacebookPageSettings.FindAsync(pageId);
                if (page == null)
                {
                    return NotFound(new { error = "Page setting not found" });
                }

                if (request.IsActive.HasValue) page.IsActive = request.IsActive.Value;
                if (request.AssignedCategories != null) page.AssignedCategories = NormalizeCategories(request.AssignedCategories);
                if (request.KeywordFilters != null) page.KeywordFilters = NormalizeKeywords(request.KeywordFilters);
                if (request.MaxPostsPerDay.HasValue) page.MaxPostsPerDay = Math.Clamp(request.MaxPostsPerDay.Value, 0, 100);
                if (request.MinIntervalMinutes.HasValue) page.MinIntervalMinutes = Math.Clamp(request.MinIntervalMinutes.Value, 0, 1440);

                _context.FacebookPageSettings.Update(page);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Page routing settings updated successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to update page settings", details = ex.Message });
            }
        }

        [HttpPost("toggle/{pageId}")]
        public async Task<IActionResult> TogglePage(string pageId)
        {
            try
            {
                var page = await _context.FacebookPageSettings.FindAsync(pageId);
                if (page == null)
                {
                    return NotFound(new { error = "Page setting not found" });
                }

                page.IsActive = !page.IsActive;
                _context.FacebookPageSettings.Update(page);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Status toggled successfully", isActive = page.IsActive });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to toggle page status", details = ex.Message });
            }
        }

        [HttpDelete("{pageId}")]
        public async Task<IActionResult> DeletePage(string pageId)
        {
            try
            {
                var page = await _context.FacebookPageSettings.FindAsync(pageId);
                if (page == null)
                {
                    return NotFound(new { error = "Page setting not found" });
                }

                _context.FacebookPageSettings.Remove(page);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Page configuration deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to delete configuration", details = ex.Message });
            }
        }

        [HttpPost("run-now")]
        public async Task<IActionResult> RunAutoPostNow([FromQuery] bool ignoreSpacing = false)
        {
            try
            {
                var results = await _fbService.RunScheduledAutoPostCycleAsync(ignoreSpacing);
                var posted = results.Count(r => r.Action == "posted");
                var failed = results.Count(r => r.Action == "failed");
                var summary = results.Count == 0
                    ? "No active Facebook pages configured."
                    : string.Join(" | ", results.Select(r => $"{r.PageName}: {r.Action} ({r.Reason})"));

                return Ok(new
                {
                    posted,
                    failed,
                    summary,
                    results
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Failed to execute auto-post cycle", details = ex.Message });
            }
        }

        [HttpPost("test/{pageId}")]
        public async Task<IActionResult> TestPost(string pageId)
        {
            try
            {
                var page = await _context.FacebookPageSettings.FindAsync(pageId);
                if (page == null)
                {
                    return NotFound(new { error = "Page setting not found" });
                }

                // Prefer a recent real article that matches this page's routing rules
                var recentArticles = await _context.NewsArticles
                    .AsNoTracking()
                    .Include(a => a.Category)
                    .OrderByDescending(a => a.CachedAt)
                    .Take(40)
                    .ToListAsync();

                var matchedArticle = recentArticles.FirstOrDefault(a =>
                    FacebookService.MatchesPage(page, a, (a.Category?.Name ?? "discover").ToLowerInvariant()));

                string title;
                string category;
                string articleUrl;
                string shareLink;
                string message;

                if (matchedArticle != null)
                {
                    category = (matchedArticle.Category?.Name ?? "discover").ToLowerInvariant();
                    title = matchedArticle.Title;
                    articleUrl = matchedArticle.Url ?? string.Empty;
                    shareLink = FacebookService.BuildArticleShareUrl(matchedArticle, null, category);
                    message = FacebookService.BuildProfessionalPostMessage(title, matchedArticle.Description, category);
                }
                else
                {
                    category = "test";
                    title = "WorldNewzs News Update";
                    articleUrl = "https://worldnewzs.in";
                    shareLink = "https://worldnewzs.in?utm_source=facebook&utm_medium=social&utm_campaign=launch";
                    message = FacebookService.BuildProfessionalPostMessage(
                        "WorldNewzs — Verified News, Analysis & Daily Briefings",
                        "Stay updated with breaking stories across India, world politics, technology, AI, business, sports, and science.",
                        "discover");
                }

                var (success, fbPostId, errorDetails) = await _fbService.PublishFeedLinkAsync(page.PageId, page.AccessToken, message, shareLink);

                _context.FacebookPostLogs.Add(new FacebookPostLog
                {
                    PageId = page.PageId,
                    PageName = page.PageName,
                    Category = category,
                    ArticleTitle = title,
                    ArticleUrl = articleUrl,
                    SharedLink = shareLink,
                    FacebookPostId = fbPostId,
                    Status = success ? "Posted" : "Failed",
                    ErrorMessage = success ? null : (errorDetails?.Length > 500 ? errorDetails.Substring(0, 500) : errorDetails),
                    PostedAtUtc = DateTime.UtcNow
                });

                if (success)
                {
                    page.LastPostTime = DateTime.UtcNow;
                    page.LastError = null;
                    _context.FacebookPageSettings.Update(page);
                    await _context.SaveChangesAsync();

                    return Ok(new { message = "Test post successful! Check your Facebook Page timeline.", postId = fbPostId, sharedLink = shareLink });
                }

                page.LastError = errorDetails?.Length > 500 ? errorDetails.Substring(0, 500) : errorDetails;
                _context.FacebookPageSettings.Update(page);
                await _context.SaveChangesAsync();

                return BadRequest(new { error = "Failed to post to Facebook Page", details = errorDetails });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Exception during test post", details = ex.Message });
            }
        }
    }
}
