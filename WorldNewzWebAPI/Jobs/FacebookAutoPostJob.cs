using System;
using System.Threading.Tasks;
using Quartz;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Jobs
{
    [DisallowConcurrentExecution]
    public class FacebookAutoPostJob : IJob
    {
        private readonly FacebookService _fbService;

        public FacebookAutoPostJob(FacebookService fbService)
        {
            _fbService = fbService;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            try
            {
                var results = await _fbService.RunScheduledAutoPostCycleAsync(ignoreSpacing: false);
                foreach (var r in results)
                {
                    Console.WriteLine($"[Quartz][FacebookAutoPostJob] {r.PageName}: {r.Action} — {r.Reason}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Quartz][FacebookAutoPostJob] Failed: {ex.Message}");
            }
        }
    }
}
