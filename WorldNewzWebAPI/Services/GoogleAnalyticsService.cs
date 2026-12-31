using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace WorldNewzWebAPI.Services
{
    /// <summary>
    /// Lightweight REST integration for Google Analytics 4 Data API and Google Search Console API.
    /// Returns real data ONLY when service-account credentials are configured in .env; never fabricates numbers.
    /// </summary>
    public class GoogleAnalyticsService
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _config;
        private readonly ILogger<GoogleAnalyticsService> _logger;

        private string? _cachedAccessToken;
        private DateTime _tokenExpiresAtUtc = DateTime.MinValue;
        private readonly object _tokenLock = new();

        public GoogleAnalyticsService(IHttpClientFactory httpClientFactory, IConfiguration config, ILogger<GoogleAnalyticsService> logger)
        {
            _httpClientFactory = httpClientFactory;
            _config = config;
            _logger = logger;
        }

        private string? GetEnv(string key)
        {
            var v = _config[key];
            if (string.IsNullOrWhiteSpace(v)) v = Environment.GetEnvironmentVariable(key);
            return string.IsNullOrWhiteSpace(v) ? null : v.Trim();
        }

        public bool IsGa4Configured() =>
            !string.IsNullOrWhiteSpace(GetEnv("GA4_PROPERTY_ID")) &&
            !string.IsNullOrWhiteSpace(GetEnv("GOOGLE_SERVICE_ACCOUNT_JSON"));

        public bool IsGscConfigured() =>
            !string.IsNullOrWhiteSpace(GetEnv("GSC_SITE_URL")) &&
            !string.IsNullOrWhiteSpace(GetEnv("GOOGLE_SERVICE_ACCOUNT_JSON"));

        private async Task<string?> GetAccessTokenAsync(string[] scopes)
        {
            lock (_tokenLock)
            {
                if (!string.IsNullOrEmpty(_cachedAccessToken) && _tokenExpiresAtUtc > DateTime.UtcNow.AddMinutes(2))
                {
                    return _cachedAccessToken;
                }
            }

            var jsonRaw = GetEnv("GOOGLE_SERVICE_ACCOUNT_JSON");
            if (string.IsNullOrWhiteSpace(jsonRaw)) return null;

            try
            {
                using var doc = JsonDocument.Parse(jsonRaw);
                var clientEmail = doc.RootElement.GetProperty("client_email").GetString();
                var privateKeyPem = doc.RootElement.GetProperty("private_key").GetString();
                if (string.IsNullOrWhiteSpace(clientEmail) || string.IsNullOrWhiteSpace(privateKeyPem)) return null;

                var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                var header = Base64Url(Encoding.UTF8.GetBytes("{\"alg\":\"RS256\",\"typ\":\"JWT\"}"));
                var claimJson = JsonSerializer.Serialize(new
                {
                    iss = clientEmail,
                    scope = string.Join(" ", scopes),
                    aud = "https://oauth2.googleapis.com/token",
                    iat = now,
                    exp = now + 3600
                });
                var claim = Base64Url(Encoding.UTF8.GetBytes(claimJson));
                var unsignedJwt = $"{header}.{claim}";

                using var rsa = RSA.Create();
                rsa.ImportFromPem(privateKeyPem.AsSpan());
                var sig = rsa.SignData(Encoding.UTF8.GetBytes(unsignedJwt), HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1);
                var assertion = $"{unsignedJwt}.{Base64Url(sig)}";

                var client = _httpClientFactory.CreateClient();
                using var content = new FormUrlEncodedContent(new[]
                {
                    new KeyValuePair<string, string>("grant_type", "urn:ietf:params:oauth:grant-type:jwt-bearer"),
                    new KeyValuePair<string, string>("assertion", assertion)
                });
                var resp = await client.PostAsync("https://oauth2.googleapis.com/token", content);
                if (!resp.IsSuccessStatusCode)
                {
                    _logger.LogWarning("[GoogleAnalytics] OAuth token exchange failed with status {Status}", resp.StatusCode);
                    return null;
                }

                var respBody = await resp.Content.ReadAsStringAsync();
                using var tokDoc = JsonDocument.Parse(respBody);
                var accessToken = tokDoc.RootElement.GetProperty("access_token").GetString();
                var expiresIn = tokDoc.RootElement.TryGetProperty("expires_in", out var expEl) ? expEl.GetInt32() : 3600;

                lock (_tokenLock)
                {
                    _cachedAccessToken = accessToken;
                    _tokenExpiresAtUtc = DateTime.UtcNow.AddSeconds(expiresIn);
                }
                return accessToken;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "[GoogleAnalytics] Failed parsing GOOGLE_SERVICE_ACCOUNT_JSON or exchanging token.");
                return null;
            }
        }

        public async Task<object> GetGa4ReportAsync(int days)
        {
            if (!IsGa4Configured())
            {
                return new
                {
                    configured = false,
                    message = "Connect GA4 Data API to view live visitors, new vs returning, countries, devices, and social referrals.",
                    requiredEnvVars = new[] { "GA4_PROPERTY_ID", "GOOGLE_SERVICE_ACCOUNT_JSON" }
                };
            }

            var token = await GetAccessTokenAsync(new[] { "https://www.googleapis.com/auth/analytics.readonly" });
            if (string.IsNullOrEmpty(token))
            {
                return new { configured = false, message = "GA4 authentication failed. Verify GOOGLE_SERVICE_ACCOUNT_JSON." };
            }

            var propertyId = GetEnv("GA4_PROPERTY_ID")!;
            var startDate = $"{Math.Max(1, days)}daysAgo";
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

            try
            {
                var summaryBody = JsonSerializer.Serialize(new
                {
                    dateRanges = new[] { new { startDate, endDate = "today" } },
                    dimensions = new[] { new { name = "date" } },
                    metrics = new[]
                    {
                        new { name = "activeUsers" },
                        new { name = "newUsers" },
                        new { name = "screenPageViews" },
                        new { name = "sessions" }
                    }
                });
                var resp = await client.PostAsync(
                    $"https://analyticsdata.googleapis.com/v1beta/properties/{propertyId}:runReport",
                    new StringContent(summaryBody, Encoding.UTF8, "application/json"));

                if (!resp.IsSuccessStatusCode)
                {
                    return new { configured = true, error = $"GA4 API returned {(int)resp.StatusCode}." };
                }

                var json = await resp.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);
                var daily = new List<object>();
                long totalUsers = 0, totalNew = 0, totalViews = 0, totalSessions = 0;

                if (doc.RootElement.TryGetProperty("rows", out var rows))
                {
                    foreach (var row in rows.EnumerateArray())
                    {
                        var date = row.GetProperty("dimensionValues")[0].GetProperty("value").GetString() ?? "";
                        var m = row.GetProperty("metricValues");
                        var u = long.Parse(m[0].GetProperty("value").GetString() ?? "0");
                        var nu = long.Parse(m[1].GetProperty("value").GetString() ?? "0");
                        var pv = long.Parse(m[2].GetProperty("value").GetString() ?? "0");
                        var s = long.Parse(m[3].GetProperty("value").GetString() ?? "0");
                        totalUsers += u;
                        totalNew += nu;
                        totalViews += pv;
                        totalSessions += s;
                        daily.Add(new { date, users = u, newUsers = nu, pageViews = pv, sessions = s });
                    }
                }

                return new
                {
                    configured = true,
                    totalUsers,
                    newUsers = totalNew,
                    returningUsers = Math.Max(0, totalUsers - totalNew),
                    pageViews = totalViews,
                    sessions = totalSessions,
                    daily = daily.OrderBy(d => ((dynamic)d).date).ToList()
                };
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "[GoogleAnalytics] GA4 query failed.");
                return new { configured = true, error = "GA4 report query failed." };
            }
        }

        public async Task<object> GetGscReportAsync(int days)
        {
            if (!IsGscConfigured())
            {
                return new
                {
                    configured = false,
                    message = "Connect Google Search Console API to view real search clicks, impressions, CTR, and average position.",
                    requiredEnvVars = new[] { "GSC_SITE_URL", "GOOGLE_SERVICE_ACCOUNT_JSON" }
                };
            }

            var token = await GetAccessTokenAsync(new[] { "https://www.googleapis.com/auth/webmasters.readonly" });
            if (string.IsNullOrEmpty(token))
            {
                return new { configured = false, message = "GSC authentication failed. Verify GOOGLE_SERVICE_ACCOUNT_JSON." };
            }

            var siteUrl = Uri.EscapeDataString(GetEnv("GSC_SITE_URL")!);
            var startDate = DateTime.UtcNow.AddDays(-Math.Max(1, days)).ToString("yyyy-MM-dd");
            var endDate = DateTime.UtcNow.ToString("yyyy-MM-dd");

            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

            try
            {
                var body = JsonSerializer.Serialize(new
                {
                    startDate,
                    endDate,
                    dimensions = new[] { "date" },
                    rowLimit = 90
                });
                var resp = await client.PostAsync(
                    $"https://searchconsole.googleapis.com/webmasters/v3/sites/{siteUrl}/searchAnalytics/query",
                    new StringContent(body, Encoding.UTF8, "application/json"));

                if (!resp.IsSuccessStatusCode)
                {
                    return new { configured = true, error = $"GSC API returned {(int)resp.StatusCode}." };
                }

                var json = await resp.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);
                var daily = new List<object>();
                double clicks = 0, impressions = 0;

                if (doc.RootElement.TryGetProperty("rows", out var rows))
                {
                    foreach (var row in rows.EnumerateArray())
                    {
                        var date = row.GetProperty("keys")[0].GetString() ?? "";
                        var c = row.GetProperty("clicks").GetDouble();
                        var imp = row.GetProperty("impressions").GetDouble();
                        var ctr = row.GetProperty("ctr").GetDouble();
                        var pos = row.GetProperty("position").GetDouble();
                        clicks += c;
                        impressions += imp;
                        daily.Add(new { date, clicks = c, impressions = imp, ctr = Math.Round(ctr * 100, 2), position = Math.Round(pos, 1) });
                    }
                }

                return new
                {
                    configured = true,
                    totalClicks = clicks,
                    totalImpressions = impressions,
                    avgCtr = impressions > 0 ? Math.Round((clicks / impressions) * 100, 2) : 0,
                    daily
                };
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "[GoogleAnalytics] GSC query failed.");
                return new { configured = true, error = "GSC report query failed." };
            }
        }

        private static string Base64Url(byte[] bytes) =>
            Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }
}
