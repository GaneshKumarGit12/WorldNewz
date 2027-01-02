using System;
using System.ComponentModel.DataAnnotations;

namespace WorldNewzWebAPI.Models
{
    public class InstagramPostLog
    {
        [Key]
        public int Id { get; set; }
        public string IgUserId { get; set; } = string.Empty;
        public string Username { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public string ArticleTitle { get; set; } = string.Empty;
        public string ArticleUrl { get; set; } = string.Empty;
        public string ImageUrl { get; set; } = string.Empty;
        public string SharedLink { get; set; } = string.Empty;
        public string? ContainerId { get; set; }
        public string? InstagramMediaId { get; set; }
        /// <summary>Posted | Failed | Retrying</summary>
        public string Status { get; set; } = "Posted";
        public int RetryCount { get; set; } = 0;
        public string? ErrorMessage { get; set; }
        public DateTime PostedAtUtc { get; set; } = DateTime.UtcNow;
    }
}
