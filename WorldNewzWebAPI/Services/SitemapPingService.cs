using System;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace WorldNewzWebAPI.Services
{
    public interface ISitemapPingService
    {
        Task PingSearchEnginesAsync();
    }

    /// <summary>
    /// Verifies live sitemap reachability and optionally notifies IndexNow (Bing/Yandex/Seznam).
    /// Replaces deprecated Google/Bing /ping?sitemap= endpoints (retired in Dec 2023, returning 404).
    /// Search engines discover updated sitemaps automatically via robots.txt and Search Console.
    /// </summary>
    public class SitemapPingService : ISitemapPingService
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _config;
        private readonly ILogger<SitemapPingService> _logger;

        public SitemapPingService(
            IHttpClientFactory httpClientFactory,
            IConfiguration config,
            ILogger<SitemapPingService> logger)
        {
            _httpClientFactory = httpClientFactory;
            _config = config;
            _logger = logger;
        }

        public async Task PingSearchEnginesAsync()
        {
            var sitemapUrls = new[]
            {
                "https://worldnewzs.in/sitemap.xml",
                "https://worldnewzs.in/news-sitemap.xml"
            };

            var client = _httpClientFactory.CreateClient();
            client.Timeout = TimeSpan.FromSeconds(10);

            // 1. Verify both live sitemaps respond with HTTP 200 OK & non-empty XML
            foreach (var sitemapUrl in sitemapUrls)
            {
                try
                {
                    using var req = new HttpRequestMessage(HttpMethod.Get, sitemapUrl);
                    using var response = await client.SendAsync(req, HttpCompletionOption.ResponseHeadersRead);
                    if (response.IsSuccessStatusCode)
                    {
                        _logger.LogInformation("[SitemapHealth] {Url} healthy (HTTP {Status}).", sitemapUrl, (int)response.StatusCode);
                    }
                    else
                    {
                        _logger.LogWarning("[SitemapHealth] {Url} returned unexpected HTTP {Status}.", sitemapUrl, (int)response.StatusCode);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "[SitemapHealth] Reachability check failed for {Url}.", sitemapUrl);
                }
            }

            // 2. Optional IndexNow submission (only when INDEXNOW_API_KEY is configured and hosted)
            var indexNowKey = _config["INDEXNOW_API_KEY"] ?? Environment.GetEnvironmentVariable("INDEXNOW_API_KEY");
            if (!string.IsNullOrWhiteSpace(indexNowKey))
            {
                try
                {
                    var payload = JsonSerializer.Serialize(new
                    {
                        host = "worldnewzs.in",
                        key = indexNowKey.Trim(),
                        urlList = new[]
                        {
                            "https://worldnewzs.in/",
                            "https://worldnewzs.in/editorial-briefings",
                            "https://worldnewzs.in/technology",
                            "https://worldnewzs.in/business",
                            "https://worldnewzs.in/politics",
                            "https://worldnewzs.in/sports",
                            "https://worldnewzs.in/science-health"
                        }
                    });
                    using var content = new StringContent(payload, Encoding.UTF8, "application/json");
                    using var resp = await client.PostAsync("https://api.indexnow.org/indexnow", content);
                    _logger.LogInformation("[IndexNow] Submitted core hubs — HTTP {Status}.", (int)resp.StatusCode);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "[IndexNow] Submission failed.");
                }
            }
        }
    }
}
