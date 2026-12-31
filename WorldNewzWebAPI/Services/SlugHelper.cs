using System.Text;

namespace WorldNewzWebAPI.Services
{
    /// <summary>
    /// Shared canonical slug generator used across SeoController, NewsEnrichmentService,
    /// NewsController, and ArticleLifecycleJob so sitemap URLs and DB lookups never drift.
    /// </summary>
    public static class SlugHelper
    {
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
            }

            return string.IsNullOrEmpty(slug) ? "article" : slug;
        }

        public static bool IsDealOrShoppingContent(string? title, string? category, string? summary = null)
        {
            var cat = (category ?? string.Empty).Trim().ToLowerInvariant();
            if (cat == "shopping" || cat == "amazon-products" || cat == "deals") return true;

            var text = $"{title} {summary}";
            return System.Text.RegularExpressions.Regex.IsMatch(
                text,
                @"\b(cyber[- ]monday|black[- ]friday|cyber[- ]week|prime[- ]day|boxing[- ]day[- ]sale|amazon[- ]deals?|deals[- ]202\d|\d+[- ]off|price[- ]drop)\b",
                System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        }
    }
}
