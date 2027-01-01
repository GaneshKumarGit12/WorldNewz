using System;
using System.ComponentModel.DataAnnotations;

namespace WorldNewzWebAPI.Models
{
    public class FacebookPageSetting
    {
        [Key]
        public string PageId { get; set; } = string.Empty;
        public string PageName { get; set; } = string.Empty;
        public string AccessToken { get; set; } = string.Empty;
        public bool IsActive { get; set; } = true;
        public DateTime? LastPostTime { get; set; }

        /// <summary>Comma-separated category slugs (e.g. "technology,ai") or "*" for all categories.</summary>
        public string AssignedCategories { get; set; } = "*";

        /// <summary>Optional comma-separated keyword filters matched against article title/description.</summary>
        public string KeywordFilters { get; set; } = string.Empty;

        /// <summary>Maximum number of automated posts per UTC day for this page (0 = unlimited).</summary>
        public int MaxPostsPerDay { get; set; } = 10;

        /// <summary>Minimum delay in minutes between automated posts to this page (0 = no spacing).</summary>
        public int MinIntervalMinutes { get; set; } = 30;

        /// <summary>Whether the stored Page Access Token was obtained via a long-lived User Token exchange.</summary>
        public bool IsLongLivedToken { get; set; } = false;

        /// <summary>Optional expiration timestamp reported by Meta (null for non-expiring page tokens).</summary>
        public DateTime? TokenExpiresAtUtc { get; set; }

        /// <summary>Most recent Graph API error message, cleared on the next successful post.</summary>
        public string? LastError { get; set; }
    }
}
