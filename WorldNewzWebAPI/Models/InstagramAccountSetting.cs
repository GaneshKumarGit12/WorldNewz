using System;
using System.ComponentModel.DataAnnotations;

namespace WorldNewzWebAPI.Models
{
    /// <summary>
    /// Stores independent publishing rules for an Instagram Business/Creator account.
    /// Reuses the linked Facebook Page's stored long-lived Page Access Token at runtime —
    /// no duplicate credentials are stored here or exposed to the frontend.
    /// </summary>
    public class InstagramAccountSetting
    {
        [Key]
        public string IgUserId { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? ProfilePictureUrl { get; set; }

        /// <summary>Linked Facebook Page ID in FacebookPageSettings whose access token powers IG publishing.</summary>
        public string LinkedPageId { get; set; } = string.Empty;

        /// <summary>Defaults to false so admins verify with a Test Post before enabling automatic publishing.</summary>
        public bool IsActive { get; set; } = false;

        /// <summary>Comma-separated category slugs (e.g. "technology,ai") or "*" for all categories.</summary>
        public string AssignedCategories { get; set; } = "*";

        /// <summary>Optional comma-separated keyword filters matched against article title/description.</summary>
        public string KeywordFilters { get; set; } = string.Empty;

        /// <summary>Conservative daily cap aligned with Instagram engagement best practices (Meta hard limit is 50-100/24h).</summary>
        public int MaxPostsPerDay { get; set; } = 6;

        /// <summary>Minimum minutes between automated Instagram posts for this account.</summary>
        public int MinIntervalMinutes { get; set; } = 60;

        public DateTime? LastPostTime { get; set; }
        public string? LastError { get; set; }
    }
}
