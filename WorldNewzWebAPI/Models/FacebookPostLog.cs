using System;
using System.ComponentModel.DataAnnotations;

namespace WorldNewzWebAPI.Models
{
    public class FacebookPostLog
    {
        [Key]
        public int Id { get; set; }
        public string PageId { get; set; } = string.Empty;
        public string PageName { get; set; } = string.Empty;
        public string Category { get; set; } = string.Empty;
        public string ArticleTitle { get; set; } = string.Empty;
        public string ArticleUrl { get; set; } = string.Empty;
        public string SharedLink { get; set; } = string.Empty;
        public string? FacebookPostId { get; set; }
        /// <summary>Posted | Failed | Skipped</summary>
        public string Status { get; set; } = "Posted";
        public string? ErrorMessage { get; set; }
        public DateTime PostedAtUtc { get; set; } = DateTime.UtcNow;
    }
}
