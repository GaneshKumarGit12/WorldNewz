using System.Text;

namespace WorldNewzWebAPI.Services
{
    /// <summary>
    /// Shared canonical slug generator used across SeoController, NewsEnrichmentService,
    /// NewsController, and ArticleLifecycleJob so sitemap URLs and DB lookups never drift.
    /// </summary>
    public static class SlugHelper
    {
        private static readonly HashSet<string> TrailingStopWords = new(StringComparer.OrdinalIgnoreCase)
        {
            "a", "an", "and", "are", "as", "at", "be", "before", "after", "but", "by",
            "for", "from", "how", "in", "into", "is", "it", "its", "of", "on", "or",
            "our", "some", "that", "the", "their", "they", "this", "to", "was", "were",
            "when", "where", "which", "who", "will", "with", "you", "your"
        };

        public static string GenerateSlug(string? title)
        {
            if (string.IsNullOrWhiteSpace(title)) return "article";

            var sb = new StringBuilder();
            bool lastWasDash = false;
            foreach (char c in title)
            {
                if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9'))
                {
                    sb.Append(char.ToLowerInvariant(c));
                    lastWasDash = false;
                }
                else if (!lastWasDash && sb.Length > 0)
                {
                    sb.Append('-');
                    lastWasDash = true;
                }
            }

            var slug = sb.ToString().Trim('-');
            if (slug.Length > 60)
            {
                var sliced = slug.Substring(0, 60);
                var lastDash = sliced.LastIndexOf('-');
                slug = (lastDash > 30 ? sliced.Substring(0, lastDash) : sliced).Trim('-');

                // Trim dangling stopwords so truncated future slugs read cleanly (e.g. avoid "-before-they" or "-some-are")
                var parts = slug.Split('-', StringSplitOptions.RemoveEmptyEntries).ToList();
                while (parts.Count > 3 && TrailingStopWords.Contains(parts[^1]))
                {
                    parts.RemoveAt(parts.Count - 1);
                }
                slug = string.Join("-", parts);
            }

            return string.IsNullOrEmpty(slug) ? "article" : slug;
        }

        public static bool IsDealOrShoppingContent(string? title, string? category, string? summary = null)
        {
            var text = $"{title} {summary}";
            // Short-lived seasonal flash events (Cyber Monday, Black Friday, Prime Day, Boxing Day)
            // should expire under the normal retention lifecycle instead of staying permanently evergreen.
            bool isSeasonalSale = System.Text.RegularExpressions.Regex.IsMatch(
                text,
                @"\b(cyber[- ]monday|black[- ]friday|cyber[- ]week|prime[- ]day|boxing[- ]day[- ]sale)\b",
                System.Text.RegularExpressions.RegexOptions.IgnoreCase);
            if (isSeasonalSale) return false;

            var cat = (category ?? string.Empty).Trim().ToLowerInvariant();
            if (cat == "shopping" || cat == "amazon-products" || cat == "deals") return true;

            return System.Text.RegularExpressions.Regex.IsMatch(
                text,
                @"\b(amazon[- ]deals?|deals[- ]202\d|\d+[- ]off|price[- ]drop)\b",
                System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        }
    }
}
