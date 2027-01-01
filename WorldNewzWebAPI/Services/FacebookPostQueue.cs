using System.Threading;
using System.Threading.Channels;
using System.Threading.Tasks;
using WorldNewzWebAPI.Models;

namespace WorldNewzWebAPI.Services
{
    public record FacebookPostJob(NewsArticle Article, string Category);

    public interface IFacebookPostQueue
    {
        ValueTask EnqueuePostAsync(NewsArticle article, string category = "discover");
        ValueTask<FacebookPostJob> DequeuePostAsync(CancellationToken cancellationToken);
    }

    public class FacebookPostQueue : IFacebookPostQueue
    {
        private readonly Channel<FacebookPostJob> _queue;

        public FacebookPostQueue()
        {
            var options = new BoundedChannelOptions(500)
            {
                FullMode = BoundedChannelFullMode.DropOldest
            };
            _queue = Channel.CreateBounded<FacebookPostJob>(options);
        }

        public async ValueTask EnqueuePostAsync(NewsArticle article, string category = "discover")
        {
            var normalized = string.IsNullOrWhiteSpace(category) ? "discover" : category.Trim().ToLowerInvariant();
            await _queue.Writer.WriteAsync(new FacebookPostJob(article, normalized));
        }

        public async ValueTask<FacebookPostJob> DequeuePostAsync(CancellationToken cancellationToken)
        {
            return await _queue.Reader.ReadAsync(cancellationToken);
        }
    }
}
