using System;
using System.Collections.Generic;
using System.Globalization;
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
    /// Tokens are cached strictly per OAuth scope so GA4 and GSC never overwrite each other's access token.
    /// </summary>
    public class GoogleAnalyticsService
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _config;
        private readonly ILogger<GoogleAnalyticsService> _logger;

        private readonly Dictionary<string, (string Token, DateTime ExpiresAtUtc)> _tokenCache = new();
        private readonly object _tokenLock = new();

        private readonly Dictionary<string, (object Data, DateTime ExpiresAtUtc)> _gscCache = new();
        private readonly object _gscCacheLock = new();

        private static readonly HashSet<string> AllowedSearchTypes = new(StringComparer.OrdinalIgnoreCase)
        {
            "web", "news", "image", "video", "discover"
        };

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
            var scopeString = string.Join(" ", scopes.OrderBy(s => s, StringComparer.Ordinal));

            lock (_tokenLock)
            {
                if (_tokenCache.TryGetValue(scopeString, out var cached) &&
                    !string.IsNullOrEmpty(cached.Token) &&
                    cached.ExpiresAtUtc > DateTime.UtcNow.AddMinutes(2))
                {
                    return cached.Token;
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
                    scope = scopeString,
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
                    _logger.LogWarning("[GoogleAnalytics] OAuth token exchange failed with status {Status} for scope {Scope}", resp.StatusCode, scopeString);
                    return null;
                }

                var respBody = await resp.Content.ReadAsStringAsync();
                using var tokDoc = JsonDocument.Parse(respBody);
                var accessToken = tokDoc.RootElement.GetProperty("access_token").GetString();
                var expiresIn = tokDoc.RootElement.TryGetProperty("expires_in", out var expEl) ? expEl.GetInt32() : 3600;

                if (!string.IsNullOrEmpty(accessToken))
                {
                    lock (_tokenLock)
                    {
                        _tokenCache[scopeString] = (accessToken, DateTime.UtcNow.AddSeconds(expiresIn));
                    }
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

        private sealed class GscRow
        {
            public string Key { get; set; } = "";
            public double Clicks { get; set; }
            public double Impressions { get; set; }
            public double Ctr { get; set; }
            public double Position { get; set; }
        }

        private sealed class GscQueryResult
        {
            public bool Ok { get; set; }
            public int StatusCode { get; set; }
            public string? ErrorMessage { get; set; }
            public List<GscRow> Rows { get; set; } = new();
        }

        private async Task<GscQueryResult> QueryGscAsync(
            HttpClient client,
            string endpointUrl,
            string startDate,
            string endDate,
            string dimension,
            string searchType,
            int rowLimit)
        {
            try
            {
                var body = JsonSerializer.Serialize(new
                {
                    startDate,
                    endDate,
                    dimensions = new[] { dimension },
                    type = searchType,
                    dataState = "all",
                    rowLimit
                });

                using var resp = await client.PostAsync(endpointUrl, new StringContent(body, Encoding.UTF8, "application/json"));
                var json = await resp.Content.ReadAsStringAsync();

                if (!resp.IsSuccessStatusCode)
                {
                    string safeError = $"HTTP {(int)resp.StatusCode}";
                    try
                    {
                        using var errDoc = JsonDocument.Parse(json);
                        if (errDoc.RootElement.TryGetProperty("error", out var errObj) &&
                            errObj.TryGetProperty("message", out var msgEl))
                        {
                            safeError = $"{safeError}: {msgEl.GetString()}";
                        }
                    }
                    catch { /* keep status code only */ }

                    return new GscQueryResult { Ok = false, StatusCode = (int)resp.StatusCode, ErrorMessage = safeError };
                }

                var rowsList = new List<GscRow>();
                using var doc = JsonDocument.Parse(json);
                if (doc.RootElement.TryGetProperty("rows", out var rows))
                {
                    foreach (var row in rows.EnumerateArray())
                    {
                        var key = row.GetProperty("keys")[0].GetString() ?? "";
                        var c = row.GetProperty("clicks").GetDouble();
                        var imp = row.GetProperty("impressions").GetDouble();
                        var ctr = row.GetProperty("ctr").GetDouble();
                        var pos = row.GetProperty("position").GetDouble();
                        rowsList.Add(new GscRow
                        {
                            Key = key,
                            Clicks = c,
                            Impressions = imp,
                            Ctr = Math.Round(ctr * 100, 2),
                            Position = Math.Round(pos, 1)
                        });
                    }
                }

                return new GscQueryResult { Ok = true, StatusCode = (int)resp.StatusCode, Rows = rowsList };
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "[GoogleAnalytics] GSC dimension '{Dimension}' query failed.", dimension);
                return new GscQueryResult { Ok = false, StatusCode = 500, ErrorMessage = $"Request failed for {dimension}." };
            }
        }

        public async Task<object> GetGscReportAsync(int days, string searchType = "web")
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

            var safeDays = Math.Clamp(days, 1, 90);
            var safeType = AllowedSearchTypes.Contains(searchType ?? "") ? searchType!.ToLowerInvariant() : "web";
            var cacheKey = $"{safeDays}:{safeType}";

            lock (_gscCacheLock)
            {
                if (_gscCache.TryGetValue(cacheKey, out var cached) && cached.ExpiresAtUtc > DateTime.UtcNow)
                {
                    return cached.Data;
                }
            }

            var token = await GetAccessTokenAsync(new[] { "https://www.googleapis.com/auth/webmasters.readonly" });
            if (string.IsNullOrEmpty(token))
            {
                return new { configured = false, message = "GSC authentication failed. Verify GOOGLE_SERVICE_ACCOUNT_JSON." };
            }

            var rawSiteUrl = GetEnv("GSC_SITE_URL")!;
            var siteUrl = Uri.EscapeDataString(rawSiteUrl);
            var endpointUrl = $"https://searchconsole.googleapis.com/webmasters/v3/sites/{siteUrl}/searchAnalytics/query";

            // GSC date range (dataState=all includes recent provisional data)
            var endDt = DateTime.UtcNow.Date;
            var startDt = endDt.AddDays(-(safeDays - 1));
            var startDate = startDt.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var endDate = endDt.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

            var client = _httpClientFactory.CreateClient();
            client.Timeout = TimeSpan.FromSeconds(20);
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

            try
            {
                // Fetch all Search Console dimensions in parallel just like the official Performance report
                var dateTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "date", safeType, 120);
                var queryTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "query", safeType, 50);
                var pageTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "page", safeType, 50);
                var countryTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "country", safeType, 30);
                var deviceTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "device", safeType, 10);
                var appearanceTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "searchAppearance", safeType, 20);

                await Task.WhenAll(dateTask, queryTask, pageTask, countryTask, deviceTask, appearanceTask);

                var dateRes = dateTask.Result;

                // If 403 and the service account was already verified via Site Verification API,
                // register the site once via Search Console sites.add (PUT) and retry immediately.
                string? sitesDiag = null;
                if (!dateRes.Ok && dateRes.StatusCode == 403)
                {
                    var rwToken = await GetAccessTokenAsync(new[] { "https://www.googleapis.com/auth/webmasters" });
                    if (!string.IsNullOrEmpty(rwToken))
                    {
                        try
                        {
                            using var rwClient = _httpClientFactory.CreateClient();
                            rwClient.Timeout = TimeSpan.FromSeconds(15);
                            rwClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", rwToken);

                            using var addResp = await rwClient.PutAsync(
                                $"https://searchconsole.googleapis.com/webmasters/v3/sites/{siteUrl}",
                                new StringContent("", Encoding.UTF8, "application/json"));

                            _logger.LogInformation("[GoogleAnalytics] GSC sites.add for '{Site}' returned {Status}.", rawSiteUrl, (int)addResp.StatusCode);

                            if (addResp.IsSuccessStatusCode)
                            {
                                // Wait briefly and retry the full query set with the read-write token
                                client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", rwToken);
                                dateTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "date", safeType, 120);
                                queryTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "query", safeType, 50);
                                pageTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "page", safeType, 50);
                                countryTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "country", safeType, 30);
                                deviceTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "device", safeType, 10);
                                appearanceTask = QueryGscAsync(client, endpointUrl, startDate, endDate, "searchAppearance", safeType, 20);
                                await Task.WhenAll(dateTask, queryTask, pageTask, countryTask, deviceTask, appearanceTask);
                                dateRes = dateTask.Result;
                            }
                            else
                            {
                                var addErr = await addResp.Content.ReadAsStringAsync();
                                _logger.LogWarning("[GoogleAnalytics] GSC sites.add failed ({Status}): {Body}", (int)addResp.StatusCode, addErr);
                            }

                            // Also list currently accessible sites for crystal-clear diagnostics if still 403
                            if (!dateRes.Ok && dateRes.StatusCode == 403)
                            {
                                using var listResp = await rwClient.GetAsync("https://searchconsole.googleapis.com/webmasters/v3/sites");
                                if (listResp.IsSuccessStatusCode)
                                {
                                    var listJson = await listResp.Content.ReadAsStringAsync();
                                    using var listDoc = JsonDocument.Parse(listJson);
                                    if (listDoc.RootElement.TryGetProperty("siteEntry", out var entries) && entries.GetArrayLength() > 0)
                                    {
                                        var names = entries.EnumerateArray()
                                            .Select(e => $"{e.GetProperty("siteUrl").GetString()} ({e.GetProperty("permissionLevel").GetString()})")
                                            .ToList();
                                        sitesDiag = $"Accessible sites for this service account: {string.Join(", ", names)}.";
                                    }
                                    else
                                    {
                                        sitesDiag = "This service account currently has 0 accessible properties in Google Search Console (sites.list returned empty).";
                                    }
                                }
                            }
                        }
                        catch (Exception ex)
                        {
                            _logger.LogWarning(ex, "[GoogleAnalytics] GSC auto-registration / sites.list diagnostic failed.");
                        }
                    }
                }

                if (!dateRes.Ok)
                {
                    var baseHint = dateRes.StatusCode == 403
                        ? "Ensure your Google Cloud service account email is added as a user (Restricted or Full) in Google Search Console → Settings → Users and permissions, and that the Search Console API is enabled."
                        : dateRes.StatusCode == 404
                            ? "Verify GSC_SITE_URL exactly matches your verified property (e.g. sc-domain:worldnewzs.in or https://worldnewzs.in/)."
                            : "Verify your Search Console API configuration and try again.";

                    var hint = string.IsNullOrEmpty(sitesDiag) ? baseHint : $"{sitesDiag} {baseHint}";

                    return new
                    {
                        configured = true,
                        error = $"GSC API returned {dateRes.ErrorMessage}",
                        errorCode = dateRes.StatusCode,
                        hint
                    };
                }

                // Fill continuous calendar dates so X-axis matches Google Search Console's true timeline
                var rawByDate = dateRes.Rows.ToDictionary(r => r.Key, r => r, StringComparer.Ordinal);
                var daily = new List<object>();
                double totalClicks = 0;
                double totalImpressions = 0;
                double weightedPosSum = 0;
                int activeDays = 0;
                int currentStreak = 0;
                int bestStreak = 0;
                string? peakImpressionsDate = null;
                double peakImpressionsVal = 0;
                string? peakClicksDate = null;
                double peakClicksVal = 0;
                string? bestPositionDate = null;
                double bestPositionVal = double.MaxValue;

                var dailyRawList = new List<(string Date, double Clicks, double Impressions)>();

                for (var d = startDt; d <= endDt; d = d.AddDays(1))
                {
                    var key = d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
                    if (rawByDate.TryGetValue(key, out var row))
                    {
                        totalClicks += row.Clicks;
                        totalImpressions += row.Impressions;
                        if (row.Impressions > 0)
                        {
                            weightedPosSum += row.Position * row.Impressions;
                            activeDays++;
                            currentStreak++;
                            if (currentStreak > bestStreak) bestStreak = currentStreak;

                            if (row.Impressions > peakImpressionsVal)
                            {
                                peakImpressionsVal = row.Impressions;
                                peakImpressionsDate = key;
                            }
                            if (row.Position > 0 && row.Position < bestPositionVal)
                            {
                                bestPositionVal = row.Position;
                                bestPositionDate = key;
                            }
                        }
                        else
                        {
                            currentStreak = 0;
                        }

                        if (row.Clicks > peakClicksVal)
                        {
                            peakClicksVal = row.Clicks;
                            peakClicksDate = key;
                        }

                        dailyRawList.Add((key, row.Clicks, row.Impressions));
                        daily.Add(new
                        {
                            date = key,
                            clicks = row.Clicks,
                            impressions = row.Impressions,
                            ctr = row.Ctr,
                            position = row.Impressions > 0 ? (double?)row.Position : null
                        });
                    }
                    else
                    {
                        currentStreak = 0;
                        dailyRawList.Add((key, 0, 0));
                        daily.Add(new
                        {
                            date = key,
                            clicks = 0d,
                            impressions = 0d,
                            ctr = 0d,
                            position = (double?)null
                        });
                    }
                }

                var avgCtr = totalImpressions > 0 ? Math.Round((totalClicks / totalImpressions) * 100, 2) : 0;
                var avgPosition = totalImpressions > 0 ? Math.Round(weightedPosSum / totalImpressions, 1) : 0;
                var consistencyScore = safeDays > 0 ? (int)Math.Round((double)activeDays / safeDays * 100) : 0;

                // Momentum: compare second half vs first half of the selected window
                double firstHalfImp = 0, secondHalfImp = 0;
                int half = dailyRawList.Count / 2;
                if (half > 0)
                {
                    firstHalfImp = dailyRawList.Take(half).Sum(x => x.Impressions);
                    secondHalfImp = dailyRawList.Skip(half).Sum(x => x.Impressions);
                }
                double? momentumPct = firstHalfImp > 0
                    ? Math.Round(((secondHalfImp - firstHalfImp) / firstHalfImp) * 100, 1)
                    : (secondHalfImp > 0 ? 100 : null);

                // Sort breakdowns neatly (clicks desc, then impressions desc)
                static List<object> MapBreakdown(GscQueryResult res) =>
                    res.Ok
                        ? res.Rows
                            .OrderByDescending(r => r.Clicks)
                            .ThenByDescending(r => r.Impressions)
                            .Select(r => (object)new
                            {
                                key = r.Key,
                                clicks = r.Clicks,
                                impressions = r.Impressions,
                                ctr = r.Ctr,
                                position = r.Position
                            })
                            .ToList()
                        : new List<object>();

                // Find biggest SEO opportunity: query with highest impressions & low CTR (< 2%)
                var topOpportunity = queryTask.Result.Ok
                    ? queryTask.Result.Rows
                        .Where(r => r.Impressions >= 10 && r.Ctr < 2.0)
                        .OrderByDescending(r => r.Impressions)
                        .Select(r => new { query = r.Key, impressions = r.Impressions, clicks = r.Clicks, ctr = r.Ctr, position = r.Position })
                        .FirstOrDefault()
                    : null;

                var result = new
                {
                    configured = true,
                    searchType = safeType,
                    startDate,
                    endDate,
                    days = safeDays,
                    fetchedAtUtc = DateTime.UtcNow.ToString("o"),
                    totalClicks = Math.Round(totalClicks, 0),
                    totalImpressions = Math.Round(totalImpressions, 0),
                    avgCtr,
                    avgPosition,
                    insights = new
                    {
                        activeDays,
                        totalDays = safeDays,
                        consistencyScore,
                        bestStreakDays = bestStreak,
                        firstHalfImpressions = Math.Round(firstHalfImp, 0),
                        secondHalfImpressions = Math.Round(secondHalfImp, 0),
                        momentumPct,
                        peakImpressionsDate,
                        peakImpressions = Math.Round(peakImpressionsVal, 0),
                        peakClicksDate,
                        peakClicks = Math.Round(peakClicksVal, 0),
                        bestPositionDate,
                        bestPosition = bestPositionVal < double.MaxValue ? (double?)bestPositionVal : null,
                        topOpportunity
                    },
                    daily,
                    queries = MapBreakdown(queryTask.Result),
                    pages = MapBreakdown(pageTask.Result),
                    countries = MapBreakdown(countryTask.Result),
                    devices = MapBreakdown(deviceTask.Result),
                    searchAppearance = MapBreakdown(appearanceTask.Result)
                };

                lock (_gscCacheLock)
                {
                    _gscCache[cacheKey] = (result, DateTime.UtcNow.AddMinutes(5));
                }

                return result;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "[GoogleAnalytics] GSC report query failed.");
                return new { configured = true, error = "GSC report query failed." };
            }
        }

        private static string Base64Url(byte[] bytes) =>
            Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    }
}
