using Quartz;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Jobs
{
    [DisallowConcurrentExecution]
    public class ArticleLifecycleJob : IJob
    {
        private readonly ArticleLifecycleService _lifecycle;
        private readonly ILogger<ArticleLifecycleJob> _log;

        public ArticleLifecycleJob(ArticleLifecycleService lifecycle, ILogger<ArticleLifecycleJob> log)
        {
            _lifecycle = lifecycle;
            _log = log;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            try
            {
                _log.LogInformation("[Quartz] Starting nightly ArticleLifecycleJob (30d compaction / 90d retention)...");
                await _lifecycle.RunLifecycleAsync(dryRun: false, backfillBatchSize: 1000);
                _log.LogInformation("[Quartz] ArticleLifecycleJob completed.");
            }
            catch (Exception ex)
            {
                _log.LogError(ex, "[Quartz] ArticleLifecycleJob failed.");
            }
        }
    }
}
