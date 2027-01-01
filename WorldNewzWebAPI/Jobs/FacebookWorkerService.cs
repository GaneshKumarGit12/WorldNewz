using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.DependencyInjection;
using System;
using System.Threading;
using System.Threading.Tasks;
using WorldNewzWebAPI.Services;

namespace WorldNewzWebAPI.Jobs
{
    public class FacebookWorkerService : BackgroundService
    {
        private readonly IFacebookPostQueue _queue;
        private readonly IServiceProvider _serviceProvider;

        public FacebookWorkerService(IFacebookPostQueue queue, IServiceProvider serviceProvider)
        {
            _queue = queue;
            _serviceProvider = serviceProvider;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            Console.WriteLine("[FacebookWorkerService] Started queue processing.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    var job = await _queue.DequeuePostAsync(stoppingToken);

                    using var scope = _serviceProvider.CreateScope();
                    var fbService = scope.ServiceProvider.GetRequiredService<FacebookService>();

                    Console.WriteLine($"[FacebookWorkerService] Processing post [{job.Category}]: {job.Article.Title}");
                    await fbService.PostSingleArticleAsync(job.Article, job.Category);

                    // Pace outbound Graph API requests to reduce rate-limit/spam risk
                    await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[FacebookWorkerService] Error processing queue: {ex.Message}");
                }
            }

            Console.WriteLine("[FacebookWorkerService] Stopped.");
        }
    }
}
