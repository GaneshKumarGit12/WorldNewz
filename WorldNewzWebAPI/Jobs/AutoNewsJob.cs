using System;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using Quartz;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Jobs
{
    /// <summary>
    /// Scheduled Quartz job that invokes AutoNewsService when enabled and its configured interval has elapsed.
    /// Decorated with DisallowConcurrentExecution to guarantee no overlapping cycles.
    /// </summary>
    [DisallowConcurrentExecution]
    public class AutoNewsJob : IJob
    {
        private readonly IAutoNewsService _autoNewsService;
        private readonly AutoNewsConfigStore _configStore;
        private readonly ILogger<AutoNewsJob> _logger;

        public AutoNewsJob(
            IAutoNewsService autoNewsService,
            AutoNewsConfigStore configStore,
            ILogger<AutoNewsJob> logger)
        {
            _autoNewsService = autoNewsService;
            _configStore = configStore;
            _logger = logger;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            var config = _configStore.GetSnapshot();
            if (!config.Enabled)
            {
                return; // Safe rollout: disabled until explicitly turned on
            }

            if (_configStore.LastRunAtUtc.HasValue)
            {
                var elapsed = DateTime.UtcNow - _configStore.LastRunAtUtc.Value;
                if (elapsed.TotalHours < config.RefreshIntervalHours)
                {
                    return; // Respect configurable refresh interval
                }
            }

            try
            {
                var log = await _autoNewsService.RunCollectionCycleAsync("Scheduled", config.DryRunMode, context.CancellationToken);
                _logger.LogInformation("[AutoNewsJob] {Summary}", log.SummaryMessage);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "[AutoNewsJob] Scheduled cycle failed.");
            }
        }
    }
}
