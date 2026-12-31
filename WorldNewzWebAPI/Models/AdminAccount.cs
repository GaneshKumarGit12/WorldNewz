using System;
using System.ComponentModel.DataAnnotations;

namespace WorldNewzWebAPI.Models
{
    public class AdminAccount
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string Username { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string NormalizedUsername { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string RecoveryEmail { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string NormalizedRecoveryEmail { get; set; } = string.Empty;

        /// <summary>
        /// Salted PBKDF2-SHA256 hash encoded as "{iterations}.{saltBase64}.{hashBase64}".
        /// Plaintext passwords are never stored.
        /// </summary>
        [Required]
        [MaxLength(512)]
        public string PasswordHash { get; set; } = string.Empty;

        /// <summary>
        /// Incremented on password/username/email change to immediately revoke all previously issued tokens.
        /// </summary>
        public int TokenVersion { get; set; } = 1;

        public int FailedLoginAttempts { get; set; } = 0;
        public DateTime? LockoutUntilUtc { get; set; }

        /// <summary>
        /// SHA-256 hex digest of the single-use password reset token. Raw reset token is never stored.
        /// </summary>
        [MaxLength(128)]
        public string? ResetTokenHash { get; set; }

        public DateTime? ResetTokenExpiresAtUtc { get; set; }
        public bool ResetTokenUsed { get; set; } = false;

        public DateTime? LastLoginAtUtc { get; set; }
        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    }
}
