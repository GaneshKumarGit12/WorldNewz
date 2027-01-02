using System;
using System.Threading.Tasks;
using Quartz;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Jobs
{
    /// <summary>
    /// Unified social media auto-posting scheduler for both Facebook and Instagram.
    /// Each platform executes inside its own isolated try/catch block so an Instagram
    /// failure can never interrupt Facebook publishing (and vice versa).
    /// </summary>
    [DisallowConcurrentExecution]
    public class FacebookAutoPostJob : IJob
    {
        private readonly FacebookService _fbService;
        private readonly InstagramService _igService;

        public FacebookAutoPostJob(FacebookService fbService, InstagramService igService)
        {
            _fbService = fbService;
            _igService = igService;
        }

        public async Task Execute(IJobExecutionContext context)
        {
            // 1. Facebook (preserved first, fully isolated)
            try
            {
                var fbResults = await _fbService.RunScheduledAutoPostCycleAsync(ignoreSpacing: false);
                foreach (var r in fbResults)
                {
                    Console.WriteLine($"[Quartz][FacebookAutoPostJob] [FB] {r.PageName}: {r.Action} — {r.Reason}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Quartz][FacebookAutoPostJob] [FB] Failed: {ex.Message}");
            }

            // 2. Instagram (independent statuses, caps, spacing, and logs)
            try
            {
                var igResults = await _igService.RunScheduledAutoPostCycleAsync(ignoreSpacing: false);
                foreach (var r in igResults)
                {
                    Console.WriteLine($"[Quartz][FacebookAutoPostJob] [IG] @{r.Username}: {r.Action} — {r.Reason}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[Quartz][FacebookAutoPostJob] [IG] Failed: {ex.Message}");
            }
        }
    }
}
