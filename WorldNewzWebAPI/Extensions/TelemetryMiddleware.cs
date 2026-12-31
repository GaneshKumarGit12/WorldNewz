using System;
using System.Diagnostics;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Extensions
{
    public static class TelemetryMiddlewareExtensions
    {
        public static IApplicationBuilder UseAppTelemetry(this IApplicationBuilder app)
        {
            return app.Use(async (context, next) =>
            {
                var path = context.Request.Path.Value ?? "/";

                // Skip noisy health/hub/swagger/admin-telemetry self-polling paths
                if (path.StartsWith("/hubs/", StringComparison.OrdinalIgnoreCase) ||
                    path.StartsWith("/swagger", StringComparison.OrdinalIgnoreCase) ||
                    path.StartsWith("/api/admin/analytics", StringComparison.OrdinalIgnoreCase) ||
                    path.Equals("/health", StringComparison.OrdinalIgnoreCase))
                {
                    await next();
                    return;
                }

                var sw = Stopwatch.StartNew();
                try
                {
                    await next();
                }
                finally
                {
                    sw.Stop();
                    var telemetry = context.RequestServices.GetService(typeof(ApiTelemetryService)) as ApiTelemetryService;
                    if (telemetry != null)
                    {
                        var ua = context.Request.Headers["User-Agent"].ToString().ToLowerInvariant();
                        var device = (ua.Contains("bot") || ua.Contains("crawler") || ua.Contains("spider") || ua.Contains("slurp"))
                            ? "bot"
                            : (ua.Contains("mobile") || ua.Contains("android") || ua.Contains("iphone") || ua.Contains("ipad"))
                                ? "mobile"
                                : "desktop";

                        string refHost = "direct";
                        var referer = context.Request.Headers["Referer"].ToString();
                        if (!string.IsNullOrWhiteSpace(referer) && Uri.TryCreate(referer, UriKind.Absolute, out var refUri))
                        {
                            refHost = refUri.Host.ToLowerInvariant();
                        }

                        string? category = null;
                        if (path.StartsWith("/api/news/", StringComparison.OrdinalIgnoreCase))
                        {
                            var seg = path.Substring("/api/news/".Length).Split('/')[0].ToLowerInvariant();
                            if (!string.IsNullOrWhiteSpace(seg) && seg != "full-content" && seg != "enriched" && seg != "admin")
                            {
                                category = seg;
                            }
                        }

                        telemetry.RecordRequest(new RequestTelemetryEntry
                        {
                            TimestampUtc = DateTime.UtcNow,
                            Method = context.Request.Method,
                            Path = path.Length > 120 ? path.Substring(0, 120) : path,
                            StatusCode = context.Response.StatusCode,
                            DurationMs = sw.ElapsedMilliseconds,
                            DeviceClass = device,
                            ReferrerHost = refHost,
                            Category = category
                        });
                    }
                }
            });
        }
    }
}
