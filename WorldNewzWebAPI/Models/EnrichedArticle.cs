using System;
using System.ComponentModel.DataAnnotations;

namespace WorldNewzWebAPI.Models
{
    public class EnrichedArticle
    {
        [Key]
        public string Url { get; set; } = string.Empty;

        public string Headline { get; set; } = string.Empty;

        public string Summary { get; set; } = string.Empty;

        public string Context { get; set; } = string.Empty;

        public string SocialMediaHook { get; set; } = string.Empty;

        public bool Verified { get; set; }

        public DateTime EnrichedAt { get; set; } = DateTime.UtcNow;

        public string? FullContent { get; set; }

        public string? RefinedImageUrl { get; set; }

        // --- SEO Archive & Rolling Lifecycle Fields (Option 1: 30d FullContent, 90d Non-Evergreen) ---
        public string? Slug { get; set; }

        public string? Category { get; set; }

        public DateTime? PublishedAt { get; set; }

        public int ViewCount { get; set; } = 0;

        public DateTime? LastViewedAtUtc { get; set; }

        /// <summary>hot (0-3d) | warm (4-30d) | evergreen (permanent) | expired (retired, HTTP 410)</summary>
        public string RetentionTier { get; set; } = "hot";

        public bool IsPinnedEvergreen { get; set; } = false;

        public DateTime? FullContentCompactedAtUtc { get; set; }

        public DateTime? ExpiresAtUtc { get; set; }
    }
}
