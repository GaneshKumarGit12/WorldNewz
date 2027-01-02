using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace WorldNewzWebAPI.Models
{
    /// <summary>
    /// Audit and deduplication history record for every article evaluated by AutoNewsService.
    /// Does not alter or replace existing NewsArticle / EnrichedArticle records.
    /// </summary>
    public class AutoNewsRecord
    {
        [Key]
        public int Id { get; set; }

        [MaxLength(1024)]
        public string OriginalUrl { get; set; } = string.Empty;

        [MaxLength(1024)]
        public string NormalizedUrl { get; set; } = string.Empty;

        [MaxLength(500)]
        public string Headline { get; set; } = string.Empty;

        [MaxLength(500)]
        public string NormalizedHeadline { get; set; } = string.Empty;

        /// <summary>Sorted unique headline tokens used for fast similarity &amp; event clustering.</summary>
        [MaxLength(600)]
        public string HeadlineTokenSignature { get; set; } = string.Empty;

        public string? Description { get; set; }

        [MaxLength(100)]
        public string Category { get; set; } = "Discover";

        [MaxLength(16)]
        public string Country { get; set; } = "us";

        [MaxLength(200)]
        public string SourceName { get; set; } = "Unknown";

        [MaxLength(200)]
        public string SourceDomain { get; set; } = string.Empty;

        public DateTime? PublishedAtUtc { get; set; }

        public DateTime ProcessedAtUtc { get; set; } = DateTime.UtcNow;

        [MaxLength(1024)]
        public string? ImageUrl { get; set; }

        [MaxLength(1024)]
        public string? NormalizedImageUrl { get; set; }

        [MaxLength(128)]
        public string? ImageUrlHash { get; set; }

        /// <summary>SHA-256 hash of downloaded image bytes (when probed) for cross-URL duplicate detection.</summary>
        [MaxLength(128)]
        public string? ImageContentHash { get; set; }

        /// <summary>Attribution &amp; rights note (e.g. "Publisher hotlink (Reuters) - attribution required").</summary>
        [MaxLength(300)]
        public string? ImageAttribution { get; set; }

        public bool ImageIsFallback { get; set; } = false;

        /// <summary>Groups articles covering the same real-world event across different publishers.</summary>
        [MaxLength(128)]
        public string? EventClusterKey { get; set; }

        /// <summary>0-100 composite score based on source reliability, freshness, completeness, and quality.</summary>
        public double QualityScore { get; set; }

        /// <summary>Accepted | Duplicate | Clustered | Rejected</summary>
        [MaxLength(32)]
        public string Status { get; set; } = "Accepted";

        [MaxLength(300)]
        public string? RejectionReason { get; set; }

        [MaxLength(1024)]
        public string? DuplicateOfUrl { get; set; }

        public double? SimilarityScore { get; set; }

        public int? RunLogId { get; set; }
    }

    /// <summary>
    /// Execution telemetry and summary log for each AutoNewsService cycle.
    /// </summary>
    public class AutoNewsRunLog
    {
        [Key]
        public int Id { get; set; }

        public DateTime StartedAtUtc { get; set; } = DateTime.UtcNow;

        public DateTime? CompletedAtUtc { get; set; }

        /// <summary>Manual | Scheduled | Sync</summary>
        [MaxLength(32)]
        public string TriggerSource { get; set; } = "Manual";

        public bool DryRun { get; set; } = true;

        [MaxLength(32)]
        public string Status { get; set; } = "Running";

        public int RegionsProcessed { get; set; }

        public int CategoriesProcessed { get; set; }

        public int CollectedCount { get; set; }

        public int AcceptedCount { get; set; }

        public int DuplicateCount { get; set; }

        public int ClusteredCount { get; set; }

        public int RejectedCount { get; set; }

        public int ErrorCount { get; set; }

        public long DurationMs { get; set; }

        [MaxLength(500)]
        public string SummaryMessage { get; set; } = string.Empty;

        public string? ErrorDetailsJson { get; set; }
    }

    /// <summary>
    /// Runtime-configurable options for AutoNewsService (safe rollout defaults: disabled + dry-run).
    /// </summary>
    public class AutoNewsConfig
    {
        public bool Enabled { get; set; } = false;
        public bool DryRunMode { get; set; } = true;
        public int RefreshIntervalHours { get; set; } = 6;
        public int MaxArticlesPerCycle { get; set; } = 80;
        public int MaxArticlesPerCategory { get; set; } = 10;
        public int MaxArticleAgeDays { get; set; } = 14;
        public int MinQualityScore { get; set; } = 45;
        public int MaxImageProbesPerRun { get; set; } = 20;
        public bool EnableImageByteHashing { get; set; } = true;
        public double DuplicateSimilarityThreshold { get; set; } = 0.78;
        public double ClusterSimilarityThreshold { get; set; } = 0.45;
        public int RetryCount { get; set; } = 2;
        public List<string> Countries { get; set; } = new() { "in", "us", "gb" };
        public List<string> Categories { get; set; } = new()
        {
            "Discover", "Technology", "Business", "Politics", "Sports",
            "Science-Health", "Entertainment", "Local-News"
        };
    }
}
