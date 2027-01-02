using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Threading.Tasks;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;
using WorldNewzWebAPI.Services;
using WorldNewzWebAPI.Shared;

namespace WorldNewzWebAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AdminController : ControllerBase
    {
        private readonly UserPollsDbContext _userDb;
        private readonly IEmailService _emailService;
        private readonly IConfiguration _configuration;
        private readonly AdminAuthService _authService;
        private readonly ILogger<AdminController> _logger;

        public AdminController(
            UserPollsDbContext userDb,
            IEmailService emailService,
            IConfiguration configuration,
            AdminAuthService authService,
            ILogger<AdminController> logger)
        {
            _userDb = userDb;
            _emailService = emailService;
            _configuration = configuration;
            _authService = authService;
            _logger = logger;
        }

        public class LoginRequest
        {
            public string Username { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        public class ForgotUsernameRequest
        {
            public string RecoveryEmail { get; set; } = string.Empty;
        }

        public class ForgotPasswordRequest
        {
            public string Identifier { get; set; } = string.Empty; // RecoveryEmail or Username
        }

        public class ResetPasswordRequest
        {
            public string Token { get; set; } = string.Empty;
            public string NewPassword { get; set; } = string.Empty;
            public string ConfirmPassword { get; set; } = string.Empty;
        }

        public class ChangePasswordRequest
        {
            public string CurrentPassword { get; set; } = string.Empty;
            public string NewPassword { get; set; } = string.Empty;
            public string ConfirmPassword { get; set; } = string.Empty;
        }

        public class UpdateAccountRequest
        {
            public string CurrentPassword { get; set; } = string.Empty;
            public string? NewUsername { get; set; }
            public string? NewRecoveryEmail { get; set; }
        }

        public class TestEmailRequest
        {
            public string Email { get; set; } = string.Empty;
        }

        private string GetSiteBaseUrl()
        {
            var origin = Request.Headers["Origin"].ToString();
            if (!string.IsNullOrWhiteSpace(origin) &&
                (origin.StartsWith("http://localhost", StringComparison.OrdinalIgnoreCase) ||
                 origin.StartsWith("https://worldnewzs.in", StringComparison.OrdinalIgnoreCase)))
            {
                return origin.TrimEnd('/');
            }
            return (_configuration["SITE_URL"] ?? Environment.GetEnvironmentVariable("SITE_URL") ?? "https://worldnewzs.in").TrimEnd('/');
        }

        private string GetClientKey(string prefix)
        {
            var ip = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
            return $"{prefix}:{ip}";
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.Password))
            {
                return BadRequest(new { error = "Username and password are required." });
            }

            var normUser = request.Username.Trim().ToLowerInvariant();
            var account = await _userDb.AdminAccounts.FirstOrDefaultAsync(a => a.NormalizedUsername == normUser);

            if (account == null)
            {
                var anyAdmin = await _userDb.AdminAccounts.AnyAsync();
                if (!anyAdmin)
                {
                    return StatusCode(503, new { error = "Admin account is not configured. Set ADMIN_USERNAME and ADMIN_PASSWORD in .env and restart the server." });
                }
                return Unauthorized(new { error = "Invalid administrator credentials." });
            }

            if (_authService.IsAccountLockedOut(account, out var remainingMinutes))
            {
                return StatusCode(423, new { error = $"Account temporarily locked due to repeated failed attempts. Try again in {remainingMinutes} minute(s)." });
            }

            if (!AdminAuthService.VerifyPassword(request.Password, account.PasswordHash))
            {
                _authService.RecordFailedLogin(account);
                await _userDb.SaveChangesAsync();
                return Unauthorized(new { error = "Invalid administrator credentials." });
            }

            _authService.RecordSuccessfulLogin(account);
            await _userDb.SaveChangesAsync();

            var issued = _authService.IssueToken(account);
            return Ok(new
            {
                success = true,
                token = issued.Token,
                expiresAt = issued.ExpiresAtUtc.ToString("o"),
                username = account.Username,
                recoveryEmailMasked = AdminAuthService.MaskEmail(account.RecoveryEmail)
            });
        }

        [HttpGet("me")]
        [AdminAuthorize]
        public async Task<IActionResult> GetCurrentAdmin()
        {
            var adminId = (int)HttpContext.Items[AdminAuthorizeAttribute.AdminIdItemKey]!;
            var account = await _userDb.AdminAccounts.AsNoTracking().FirstOrDefaultAsync(a => a.Id == adminId);
            if (account == null) return Unauthorized(new { error = "Account not found." });

            return Ok(new
            {
                username = account.Username,
                recoveryEmail = account.RecoveryEmail,
                recoveryEmailMasked = AdminAuthService.MaskEmail(account.RecoveryEmail),
                tokenVersion = account.TokenVersion,
                failedLoginAttempts = account.FailedLoginAttempts,
                lastLoginAtUtc = account.LastLoginAtUtc?.ToString("o"),
                updatedAtUtc = account.UpdatedAtUtc.ToString("o"),
                emailDeliveryConfigured = _emailService.IsConfigured(),
                emailTransport = _emailService.GetActiveTransport()
            });
        }

        [HttpPost("forgot-username")]
        public async Task<IActionResult> ForgotUsername([FromBody] ForgotUsernameRequest request)
        {
            const string genericMessage = "If that recovery email matches an administrator account, your username has been sent.";

            if (request == null || string.IsNullOrWhiteSpace(request.RecoveryEmail))
            {
                return BadRequest(new { error = "Recovery email is required." });
            }

            if (!_authService.CheckAndRecordRecoveryRateLimit(GetClientKey("forgot-username")))
            {
                return StatusCode(429, new { error = "Too many recovery requests. Please wait 15 minutes and try again." });
            }

            var normEmail = request.RecoveryEmail.Trim().ToLowerInvariant();
            var account = await _userDb.AdminAccounts.AsNoTracking()
                .FirstOrDefaultAsync(a => a.NormalizedRecoveryEmail == normEmail);

            if (account != null && _emailService.IsConfigured())
            {
                try
                {
                    var safeUser = WebUtility.HtmlEncode(account.Username);
                    var body = $@"
<div style=""font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;"">
    <h2 style=""color: #0F172A; margin-top: 0;"">WorldNewzs Admin — Username Reminder</h2>
    <p>You requested your WorldNewzs administrator username.</p>
    <p style=""font-size: 16px; background: #F8FAFC; padding: 12px 16px; border-radius: 6px; border: 1px solid #E2E8F0;"">
        <strong>Username:</strong> {safeUser}
    </p>
    <p style=""color: #64748B; font-size: 13px;"">If you did not make this request, please ignore this email and consider rotating your admin password.</p>
</div>";
                    await _emailService.SendEmailAsync(account.RecoveryEmail, "WorldNewzs Admin Username Reminder", body, isSensitive: true);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "[AdminAuth] Failed to deliver forgot-username email.");
                }
            }

            return Ok(new { success = true, message = genericMessage, emailConfigured = _emailService.IsConfigured() });
        }

        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
        {
            const string genericMessage = "If that account exists, a single-use password reset link (valid for 15 minutes) has been sent to the recovery email.";

            if (request == null || string.IsNullOrWhiteSpace(request.Identifier))
            {
                return BadRequest(new { error = "Recovery email or username is required." });
            }

            if (!_authService.CheckAndRecordRecoveryRateLimit(GetClientKey("forgot-password")))
            {
                return StatusCode(429, new { error = "Too many password reset requests. Please wait 15 minutes and try again." });
            }

            var norm = request.Identifier.Trim().ToLowerInvariant();
            var account = await _userDb.AdminAccounts
                .FirstOrDefaultAsync(a => a.NormalizedRecoveryEmail == norm || a.NormalizedUsername == norm);

            if (account != null && !string.IsNullOrWhiteSpace(account.RecoveryEmail) && _emailService.IsConfigured())
            {
                var rawToken = AdminAuthService.GenerateResetToken();
                account.ResetTokenHash = AdminAuthService.HashResetToken(rawToken);
                account.ResetTokenExpiresAtUtc = _authService.GetResetTokenExpiryUtc();
                account.ResetTokenUsed = false;
                account.UpdatedAtUtc = DateTime.UtcNow;
                await _userDb.SaveChangesAsync();

                var resetUrl = $"{GetSiteBaseUrl()}/admin?resetToken={Uri.EscapeDataString(rawToken)}";
                try
                {
                    var safeUrl = WebUtility.HtmlEncode(resetUrl);
                    var body = $@"
<div style=""font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;"">
    <h2 style=""color: #0F172A; margin-top: 0;"">WorldNewzs Admin — Password Reset</h2>
    <p>A password reset was requested for your WorldNewzs administrator account.</p>
    <p style=""margin: 24px 0;"">
        <a href=""{safeUrl}"" style=""display: inline-block; background: #2563EB; color: #FFFFFF; padding: 12px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;"">Reset Admin Password</a>
    </p>
    <p style=""font-size: 13px; color: #475569;"">This link expires in <strong>15 minutes</strong> and can only be used once.</p>
    <p style=""font-size: 12px; color: #64748B;"">If you did not request a reset, ignore this email — your password has not been changed.</p>
</div>";
                    await _emailService.SendEmailAsync(account.RecoveryEmail, "WorldNewzs Admin Password Reset", body, isSensitive: true);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "[AdminAuth] Failed to deliver forgot-password email.");
                }
            }

            return Ok(new { success = true, message = genericMessage, emailConfigured = _emailService.IsConfigured() });
        }

        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Token))
            {
                return BadRequest(new { error = "Reset token is required." });
            }

            if (request.NewPassword != request.ConfirmPassword)
            {
                return BadRequest(new { error = "New password and confirm password do not match." });
            }

            var strengthError = AdminAuthService.ValidatePasswordStrength(request.NewPassword);
            if (strengthError != null)
            {
                return BadRequest(new { error = strengthError });
            }

            var tokenHash = AdminAuthService.HashResetToken(request.Token);
            var account = await _userDb.AdminAccounts.FirstOrDefaultAsync(a => a.ResetTokenHash == tokenHash);

            if (account == null || account.ResetTokenUsed || !account.ResetTokenExpiresAtUtc.HasValue || account.ResetTokenExpiresAtUtc.Value <= DateTime.UtcNow)
            {
                return BadRequest(new { error = "This password reset link is invalid or has expired." });
            }

            account.PasswordHash = AdminAuthService.HashPassword(request.NewPassword);
            account.ResetTokenUsed = true;
            account.ResetTokenHash = null;
            account.ResetTokenExpiresAtUtc = null;
            account.FailedLoginAttempts = 0;
            account.LockoutUntilUtc = null;
            account.TokenVersion += 1; // Revoke all old active sessions
            account.UpdatedAtUtc = DateTime.UtcNow;

            await _userDb.SaveChangesAsync();

            return Ok(new { success = true, message = "Password reset successfully. Please sign in with your new password." });
        }

        [HttpPost("change-password")]
        [AdminAuthorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.CurrentPassword))
            {
                return BadRequest(new { error = "Current password is required." });
            }

            if (request.NewPassword != request.ConfirmPassword)
            {
                return BadRequest(new { error = "New password and confirm password do not match." });
            }

            var strengthError = AdminAuthService.ValidatePasswordStrength(request.NewPassword);
            if (strengthError != null)
            {
                return BadRequest(new { error = strengthError });
            }

            var adminId = (int)HttpContext.Items[AdminAuthorizeAttribute.AdminIdItemKey]!;
            var account = await _userDb.AdminAccounts.FirstOrDefaultAsync(a => a.Id == adminId);
            if (account == null) return Unauthorized(new { error = "Account not found." });

            if (!AdminAuthService.VerifyPassword(request.CurrentPassword, account.PasswordHash))
            {
                return BadRequest(new { error = "Current password is incorrect." });
            }

            account.PasswordHash = AdminAuthService.HashPassword(request.NewPassword);
            account.TokenVersion += 1; // Invalidate all other active sessions
            account.ResetTokenHash = null;
            account.ResetTokenExpiresAtUtc = null;
            account.ResetTokenUsed = false;
            account.UpdatedAtUtc = DateTime.UtcNow;

            await _userDb.SaveChangesAsync();

            if (!string.IsNullOrWhiteSpace(account.RecoveryEmail) && _emailService.IsConfigured())
            {
                try
                {
                    var body = $@"<div style=""font-family: Arial, sans-serif; padding: 20px;""><h2 style=""color:#0F172A;"">WorldNewzs Admin Security Alert</h2><p>Your administrator password was changed on <strong>{DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC</strong>. All other active sessions have been signed out.</p></div>";
                    await _emailService.SendEmailAsync(account.RecoveryEmail, "WorldNewzs Admin Password Changed", body, isSensitive: false);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "[AdminAuth] Security alert email failed after password change.");
                }
            }

            var refreshed = _authService.IssueToken(account);
            return Ok(new
            {
                success = true,
                message = "Password updated successfully. All other sessions have been signed out.",
                token = refreshed.Token,
                expiresAt = refreshed.ExpiresAtUtc.ToString("o")
            });
        }

        [HttpPut("account")]
        [AdminAuthorize]
        public async Task<IActionResult> UpdateAccount([FromBody] UpdateAccountRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.CurrentPassword))
            {
                return BadRequest(new { error = "Current password is required to update account credentials." });
            }

            var adminId = (int)HttpContext.Items[AdminAuthorizeAttribute.AdminIdItemKey]!;
            var account = await _userDb.AdminAccounts.FirstOrDefaultAsync(a => a.Id == adminId);
            if (account == null) return Unauthorized(new { error = "Account not found." });

            if (!AdminAuthService.VerifyPassword(request.CurrentPassword, account.PasswordHash))
            {
                return BadRequest(new { error = "Current password is incorrect." });
            }

            var previousEmail = account.RecoveryEmail;
            bool changed = false;

            if (!string.IsNullOrWhiteSpace(request.NewUsername))
            {
                var trimmedUser = request.NewUsername.Trim();
                if (trimmedUser.Length < 4 || trimmedUser.Length > 60)
                {
                    return BadRequest(new { error = "Username must be between 4 and 60 characters." });
                }
                var normUser = trimmedUser.ToLowerInvariant();
                if (normUser != account.NormalizedUsername)
                {
                    var exists = await _userDb.AdminAccounts.AnyAsync(a => a.NormalizedUsername == normUser && a.Id != account.Id);
                    if (exists) return Conflict(new { error = "That username is already in use." });
                    account.Username = trimmedUser;
                    account.NormalizedUsername = normUser;
                    changed = true;
                }
            }

            if (!string.IsNullOrWhiteSpace(request.NewRecoveryEmail))
            {
                var trimmedEmail = request.NewRecoveryEmail.Trim();
                if (!ValidationHelpers.IsValidEmail(trimmedEmail))
                {
                    return BadRequest(new { error = "Please enter a valid recovery email address." });
                }
                var normEmail = trimmedEmail.ToLowerInvariant();
                if (normEmail != account.NormalizedRecoveryEmail)
                {
                    account.RecoveryEmail = trimmedEmail;
                    account.NormalizedRecoveryEmail = normEmail;
                    changed = true;
                }
            }

            if (!changed)
            {
                return Ok(new { success = true, message = "No changes detected.", username = account.Username, recoveryEmail = account.RecoveryEmail });
            }

            account.TokenVersion += 1;
            account.UpdatedAtUtc = DateTime.UtcNow;
            await _userDb.SaveChangesAsync();

            if (_emailService.IsConfigured())
            {
                var notifyTargets = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                if (!string.IsNullOrWhiteSpace(previousEmail)) notifyTargets.Add(previousEmail);
                if (!string.IsNullOrWhiteSpace(account.RecoveryEmail)) notifyTargets.Add(account.RecoveryEmail);

                foreach (var target in notifyTargets)
                {
                    try
                    {
                        var body = $@"<div style=""font-family: Arial, sans-serif; padding: 20px;""><h2 style=""color:#0F172A;"">WorldNewzs Admin Security Alert</h2><p>Your administrator account details were updated on <strong>{DateTime.UtcNow:yyyy-MM-dd HH:mm} UTC</strong>.</p></div>";
                        await _emailService.SendEmailAsync(target, "WorldNewzs Admin Account Updated", body, isSensitive: false);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogWarning(ex, "[AdminAuth] Failed sending account update notification.");
                    }
                }
            }

            var refreshed = _authService.IssueToken(account);
            return Ok(new
            {
                success = true,
                message = "Admin account updated successfully.",
                username = account.Username,
                recoveryEmail = account.RecoveryEmail,
                token = refreshed.Token,
                expiresAt = refreshed.ExpiresAtUtc.ToString("o")
            });
        }

        [HttpGet("settings/status")]
        [AdminAuthorize]
        public IActionResult GetSettingsStatus()
        {
            bool Has(string key) => !string.IsNullOrWhiteSpace(_configuration[key] ?? Environment.GetEnvironmentVariable(key));

            return Ok(new
            {
                items = new[]
                {
                    new { key = "NEWS_API_KEY", label = "NewsAPI", group = "News APIs", configured = Has("NEWS_API_KEY") },
                    new { key = "WORLDNEWS_API_KEY", label = "WorldNewsAPI", group = "News APIs", configured = Has("WORLDNEWS_API_KEY") },
                    new { key = "NEWSDATA_API_KEY", label = "WorldNewzs Data IO (NewsData.io)", group = "News APIs", configured = Has("NEWSDATA_API_KEY") },
                    new { key = "GNEWS_API_KEY", label = "GNews API", group = "News APIs", configured = Has("GNEWS_API_KEY") },
                    new { key = "AUTO_NEWS_ENABLED", label = "AutoNews Scheduler Enabled", group = "AutoNews Pipeline", configured = Has("AUTO_NEWS_ENABLED") },
                    new { key = "AUTO_NEWS_DRY_RUN", label = "AutoNews Dry-Run Mode", group = "AutoNews Pipeline", configured = Has("AUTO_NEWS_DRY_RUN") },
                    new { key = "AUTO_NEWS_MIN_QUALITY_SCORE", label = "AutoNews Min Quality Score", group = "AutoNews Pipeline", configured = Has("AUTO_NEWS_MIN_QUALITY_SCORE") },
                    new { key = "GEMINI_API_KEY", label = "Gemini AI", group = "AI & Enrichment", configured = Has("GEMINI_API_KEY") },
                    new { key = "ADMIN_TOKEN_SECRET", label = "Persistent Token Secret", group = "Security", configured = Has("ADMIN_TOKEN_SECRET") },
                    new { key = "ADMIN_RECOVERY_EMAIL", label = "Bootstrap Recovery Email", group = "Security", configured = Has("ADMIN_RECOVERY_EMAIL") },
                    new { key = "BREVO_API_KEY", label = "Brevo HTTP API", group = "Email Delivery", configured = Has("BREVO_API_KEY") || Has("SENDINBLUE_API_KEY") },
                    new { key = "SMTP_FROM", label = "Verified Sender Email", group = "Email Delivery", configured = Has("BREVO_SENDER_EMAIL") || Has("SMTP_FROM") },
                    new { key = "SENDGRID_API_KEY", label = "SendGrid HTTP API", group = "Email Delivery", configured = Has("SENDGRID_API_KEY") },
                    new { key = "SMTP_PASS", label = "Gmail / SMTP App Password", group = "Email Delivery", configured = Has("SMTP_PASS") },
                    new { key = "GA4_PROPERTY_ID", label = "GA4 Property ID", group = "Analytics", configured = Has("GA4_PROPERTY_ID") },
                    new { key = "GSC_SITE_URL", label = "Search Console Site URL", group = "Analytics", configured = Has("GSC_SITE_URL") },
                    new { key = "GOOGLE_SERVICE_ACCOUNT_JSON", label = "Google Service Account JSON", group = "Analytics", configured = Has("GOOGLE_SERVICE_ACCOUNT_JSON") },
                    new { key = "FACEBOOK_APP_ID", label = "Meta App ID (Long-lived tokens)", group = "Social Media", configured = Has("FACEBOOK_APP_ID") || Has("META_APP_ID") },
                    new { key = "FACEBOOK_APP_SECRET", label = "Meta App Secret", group = "Social Media", configured = Has("FACEBOOK_APP_SECRET") || Has("META_APP_SECRET") },
                    new { key = "FACEBOOK_GRAPH_API_VERSION", label = "Graph API Version Override", group = "Social Media", configured = Has("FACEBOOK_GRAPH_API_VERSION") || Has("META_GRAPH_API_VERSION") },
                },
                activeEmailTransport = _emailService.GetActiveTransport(),
                emailDeliveryConfigured = _emailService.IsConfigured()
            });
        }

        [HttpGet("storage")]
        [AdminAuthorize]
        public async Task<IActionResult> GetStorageDetails()
        {
            long dbSizeInBytes = 0;
            string providerName = _userDb.Database.ProviderName ?? "Unknown";
            bool isPostgres = providerName.Contains("PostgreSQL", StringComparison.OrdinalIgnoreCase);
            bool isSqlite = providerName.Contains("Sqlite", StringComparison.OrdinalIgnoreCase);

            try
            {
                using var command = _userDb.Database.GetDbConnection().CreateCommand();
                bool opened = false;
                if (_userDb.Database.GetDbConnection().State != System.Data.ConnectionState.Open)
                {
                    await _userDb.Database.OpenConnectionAsync();
                    opened = true;
                }

                try
                {
                    if (isPostgres)
                    {
                        command.CommandText = "SELECT pg_database_size(current_database());";
                        var result = await command.ExecuteScalarAsync();
                        if (result != null) dbSizeInBytes = Convert.ToInt64(result);
                    }
                    else if (isSqlite)
                    {
                        command.CommandText = "PRAGMA page_count;";
                        var pageCountObj = await command.ExecuteScalarAsync();
                        command.CommandText = "PRAGMA page_size;";
                        var pageSizeObj = await command.ExecuteScalarAsync();
                        if (pageCountObj != null && pageSizeObj != null)
                        {
                            dbSizeInBytes = Convert.ToInt64(pageCountObj) * Convert.ToInt64(pageSizeObj);
                        }
                    }
                }
                finally
                {
                    if (opened) await _userDb.Database.CloseConnectionAsync();
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Error querying DB storage size.");
                long recordsCount = await _userDb.QuizSubmissions.CountAsync() + await _userDb.PollSubmissions.CountAsync();
                dbSizeInBytes = 5000000 + (recordsCount * 500);
            }

            long maxSizeBytes = 1073741824; // 1 GB
            double percentageUsed = ((double)dbSizeInBytes / maxSizeBytes) * 100.0;

            string formattedSize = dbSizeInBytes >= 1024 * 1024 * 1024
                ? $"{(double)dbSizeInBytes / (1024 * 1024 * 1024):F2} GB"
                : dbSizeInBytes >= 1024 * 1024
                    ? $"{(double)dbSizeInBytes / (1024 * 1024):F2} MB"
                    : $"{(double)dbSizeInBytes / 1024:F2} KB";

            return Ok(new
            {
                dbProvider = providerName,
                databaseSizeInBytes = dbSizeInBytes,
                percentageUsed = Math.Round(percentageUsed, 4),
                formattedSize,
                maxSizeBytes,
                formattedMaxSize = "1 GB"
            });
        }

        [HttpGet("poll-history")]
        [AdminAuthorize]
        public async Task<IActionResult> GetAdminPollHistory([FromQuery] int page = 1, [FromQuery] int pageSize = 200)
        {
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 500) pageSize = 200;

            var submissions = await _userDb.PollSubmissions
                .AsNoTracking()
                .OrderByDescending(s => s.SubmittedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return Ok(submissions.Select(s => new
            {
                id = s.Id,
                name = s.Name,
                email = s.Email,
                percentage = s.Percentage,
                status = s.Status,
                submittedAt = DateTime.SpecifyKind(s.SubmittedAt, DateTimeKind.Utc).ToString("o")
            }));
        }

        [HttpGet("quiz-history")]
        [AdminAuthorize]
        public async Task<IActionResult> GetAdminQuizHistory()
        {
            var submissions = await _userDb.QuizSubmissions
                .AsNoTracking()
                .OrderByDescending(s => s.SubmittedAt)
                .ToListAsync();

            return Ok(submissions.Select(s => new
            {
                id = s.Id,
                name = s.Name,
                email = s.Email,
                score = s.Score,
                coins = s.Coins,
                percentage = s.Percentage,
                status = s.Status,
                submittedAt = DateTime.SpecifyKind(s.SubmittedAt, DateTimeKind.Utc).ToString("o")
            }));
        }

        [HttpDelete("quiz-history/{id}")]
        [AdminAuthorize]
        public async Task<IActionResult> DeleteQuizHistory(int id)
        {
            try
            {
                var submission = await _userDb.QuizSubmissions.FindAsync(id);
                if (submission == null) return NotFound(new { error = "Quiz submission not found." });

                _userDb.QuizSubmissions.Remove(submission);
                await _userDb.SaveChangesAsync();

                return Ok(new { success = true, message = "Quiz submission deleted successfully." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting quiz history item {Id}", id);
                return StatusCode(500, new { error = "Failed to delete item." });
            }
        }

        [HttpDelete("poll-history/{id}")]
        [AdminAuthorize]
        public async Task<IActionResult> DeletePollHistory(int id)
        {
            try
            {
                var submission = await _userDb.PollSubmissions.FindAsync(id);
                if (submission == null) return NotFound(new { error = "Poll submission not found." });

                _userDb.PollSubmissions.Remove(submission);
                await _userDb.SaveChangesAsync();

                return Ok(new { success = true, message = "Poll submission deleted successfully." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting poll history item {Id}", id);
                return StatusCode(500, new { error = "Failed to delete item." });
            }
        }

        [HttpGet("subscribers")]
        [AdminAuthorize]
        public async Task<IActionResult> GetSubscribers()
        {
            try
            {
                var subscribers = await _userDb.NewsletterSubscribers
                    .AsNoTracking()
                    .OrderByDescending(s => s.SubscribedAt)
                    .ToListAsync();
                return Ok(subscribers);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching subscribers");
                return StatusCode(500, new { error = "Failed to load subscribers." });
            }
        }

        [HttpDelete("subscribers/{id}")]
        [AdminAuthorize]
        public async Task<IActionResult> DeleteSubscriber(int id)
        {
            try
            {
                var subscriber = await _userDb.NewsletterSubscribers.FindAsync(id);
                if (subscriber == null) return NotFound(new { error = "Subscriber not found." });

                _userDb.NewsletterSubscribers.Remove(subscriber);
                await _userDb.SaveChangesAsync();

                return Ok(new { success = true, message = "Subscriber removed successfully." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting subscriber {Id}", id);
                return StatusCode(500, new { error = "Failed to delete subscriber." });
            }
        }

        [HttpPost("subscribers/{id}/verify")]
        [AdminAuthorize]
        public async Task<IActionResult> VerifySubscriber(int id)
        {
            try
            {
                var subscriber = await _userDb.NewsletterSubscribers.FindAsync(id);
                if (subscriber == null) return NotFound(new { error = "Subscriber not found." });

                subscriber.IsVerified = true;
                subscriber.VerificationToken = null;
                await _userDb.SaveChangesAsync();

                return Ok(new { success = true, message = "Subscriber verified successfully." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error verifying subscriber {Id}", id);
                return StatusCode(500, new { error = "Failed to verify subscriber." });
            }
        }

        [HttpPost("test-email")]
        [AdminAuthorize]
        public async Task<IActionResult> TestEmail([FromBody] TestEmailRequest request)
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Email))
            {
                return BadRequest(new { error = "Email address is required." });
            }

            if (!_emailService.IsConfigured())
            {
                return BadRequest(new { error = "No email delivery provider is configured. Set BREVO_API_KEY, SENDGRID_API_KEY, or Gmail SMTP_USER/SMTP_PASS (App Password) in .env." });
            }

            try
            {
                var subject = "WorldNewzs Email Delivery Test";
                var body = $@"
<div style=""font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #ffffff;"">
    <h2 style=""color: #0F172A; margin-top: 0;"">WORLDNEWZS</h2>
    <p>This is a test email sent from the WorldNewzs Admin Dashboard to verify your email configuration.</p>
    <p><strong>Transport:</strong> {WebUtility.HtmlEncode(_emailService.GetActiveTransport())}</p>
    <p><strong>Time sent (UTC):</strong> {DateTime.UtcNow:f}</p>
</div>";

                await _emailService.SendEmailAsync(request.Email.Trim(), subject, body);
                return Ok(new { success = true, message = $"Test email sent successfully to {request.Email} via {_emailService.GetActiveTransport()}." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Admin test email failed.");
                return StatusCode(500, new { error = $"Email delivery failed: {ex.Message}" });
            }
        }
    }
}
