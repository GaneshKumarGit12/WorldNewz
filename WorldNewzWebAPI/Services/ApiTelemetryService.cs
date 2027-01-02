using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;

namespace WorldNewzWebAPI.Services
{
    public sealed class RequestTelemetryEntry
    {
        public DateTime TimestampUtc { get; init; }
        public string Method { get; init; } = string.Empty;
        public string Path { get; init; } = string.Empty;
        public int StatusCode { get; init; }
        public long DurationMs { get; init; }
        public string DeviceClass { get; init; } = "desktop"; // desktop | mobile | bot
        public string ReferrerHost { get; init; } = "direct";
        public string? Category { get; init; }
    }

    public sealed class ProviderTelemetryEntry
    {
        public DateTime TimestampUtc { get; init; }
        public string Provider { get; init; } = string.Empty;
        public bool Success { get; init; }
        public int? StatusCode { get; init; }
        public long DurationMs { get; init; }
    }

    public sealed class ProviderHealthSnapshot
    {
        public string Provider { get; init; } = string.Empty;
        public string Status { get; init; } = "Idle"; // Healthy | Degraded | Suspended | Idle
        public int TotalCalls { get; init; }
        public int SuccessCount { get; init; }
        public int ErrorCount { get; init; }
        public double AvgLatencyMs { get; init; }
        public DateTime? LastSuccessUtc { get; init; }
        public DateTime? LastErrorUtc { get; init; }
        public int? LastStatusCode { get; init; }
        public DateTime? SuspendedUntilUtc { get; init; }
    }

    /// <summary>
    /// Thread-safe in-memory ring buffer capturing real runtime HTTP and News API provider telemetry.
    /// Does NOT store IP addresses, tokens, cookies, request bodies, or simulated data.
    /// </summary>
    public class ApiTelemetryService
    {
        private const int MaxRequestEntries = 2000;
        private const int MaxProviderEntries = 1000;

        private readonly object _reqLock = new();
        private readonly Queue<RequestTelemetryEntry> _requests = new();

        private readonly object _provLock = new();
        private readonly Queue<ProviderTelemetryEntry> _providerCalls = new();
        private readonly ConcurrentDictionary<string, DateTime?> _suspendedUntil = new(StringComparer.OrdinalIgnoreCase);

        public DateTime StartedAtUtc { get; } = DateTime.UtcNow;

        public void RecordRequest(RequestTelemetryEntry entry)
        {
            lock (_reqLock)
            {
                _requests.Enqueue(entry);
                while (_requests.Count > MaxRequestEntries)
                {
                    _requests.Dequeue();
                }
            }
        }

        public void RecordProviderCall(string provider, bool success, int? statusCode, long durationMs)
        {
            lock (_provLock)
            {
                _providerCalls.Enqueue(new ProviderTelemetryEntry
                {
                    TimestampUtc = DateTime.UtcNow,
                    Provider = provider,
                    Success = success,
                    StatusCode = statusCode,
                    DurationMs = durationMs
                });
                while (_providerCalls.Count > MaxProviderEntries)
                {
                    _providerCalls.Dequeue();
                }
            }
        }

        public void SetProviderSuspension(string provider, DateTime? suspendedUntilUtc)
        {
            _suspendedUntil[provider] = suspendedUntilUtc;
        }

        public List<RequestTelemetryEntry> GetRequestsSince(DateTime cutoffUtc)
        {
            lock (_reqLock)
            {
                return _requests.Where(r => r.TimestampUtc >= cutoffUtc).ToList();
            }
        }

        public List<ProviderHealthSnapshot> GetProviderSnapshots()
        {
            List<ProviderTelemetryEntry> calls;
            lock (_provLock)
            {
                calls = _providerCalls.ToList();
            }

            var knownProviders = new[] { "NewsAPI", "WorldNewsAPI", NewsDataIoService.ProviderName, "GNews", "SauravTech", "DBFallback" };
            var allNames = knownProviders
                .Concat(calls.Select(c => c.Provider))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            var now = DateTime.UtcNow;
            var result = new List<ProviderHealthSnapshot>();

            var sauravEnabled = string.Equals(Environment.GetEnvironmentVariable("ENABLE_SAURAVTECH_BACKUP"), "true", StringComparison.OrdinalIgnoreCase);
            var newsDataConfigured = !string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("NEWSDATA_API_KEY"));

            foreach (var name in allNames)
            {
                var pCalls = calls.Where(c => c.Provider.Equals(name, StringComparison.OrdinalIgnoreCase)).ToList();
                var succ = pCalls.Count(c => c.Success);
                var errs = pCalls.Count - succ;
                var last = pCalls.LastOrDefault();
                var lastSucc = pCalls.LastOrDefault(c => c.Success)?.TimestampUtc;
                var lastErr = pCalls.LastOrDefault(c => !c.Success)?.TimestampUtc;
                _suspendedUntil.TryGetValue(name, out var susp);
                var isSuspended = susp.HasValue && susp.Value > now;

                string status = (name.Equals("SauravTech", StringComparison.OrdinalIgnoreCase) && !sauravEnabled)
                    ? "Disabled"
                    : (name.Equals(NewsDataIoService.ProviderName, StringComparison.OrdinalIgnoreCase) && !newsDataConfigured)
                        ? "Not Configured"
                        : isSuspended
                            ? "Suspended"
                            : pCalls.Count == 0
                                ? "Idle"
                                : errs == 0 || (double)succ / pCalls.Count >= 0.8
                                    ? "Healthy"
                                    : "Degraded";

                result.Add(new ProviderHealthSnapshot
                {
                    Provider = name,
                    Status = status,
                    TotalCalls = pCalls.Count,
                    SuccessCount = succ,
                    ErrorCount = errs,
                    AvgLatencyMs = pCalls.Count > 0 ? Math.Round(pCalls.Average(c => c.DurationMs), 1) : 0,
                    LastSuccessUtc = lastSucc,
                    LastErrorUtc = lastErr,
                    LastStatusCode = last?.StatusCode,
                    SuspendedUntilUtc = isSuspended ? susp : null
                });
            }

            return result;
        }
    }
}
