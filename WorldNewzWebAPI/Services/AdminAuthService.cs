using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;

namespace WorldNewzWebAPI.Services
{
    public sealed record AdminTokenValidationResult(bool IsValid, int AdminId, string Username, int TokenVersion);

    public sealed record AdminIssuedToken(string Token, DateTime ExpiresAtUtc);

    public class AdminAuthService
    {
        private const int Pbkdf2Iterations = 100_000;
        private const int SaltBytes = 16;
        private const int HashBytes = 32;
        private const int MaxFailedAttempts = 5;
        private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);
        private static readonly TimeSpan TokenLifetime = TimeSpan.FromHours(24);
        private static readonly TimeSpan ResetTokenLifetime = TimeSpan.FromMinutes(15);
        private static readonly TimeSpan RateLimitWindow = TimeSpan.FromMinutes(15);
        private const int MaxRecoveryRequestsPerWindow = 3;

        private static readonly ConcurrentDictionary<string, List<DateTime>> RecoveryAttempts = new(StringComparer.OrdinalIgnoreCase);

        // Process-ephemeral fallback secret when ADMIN_TOKEN_SECRET is unset (never hardcoded; forces re-login on restart).
        private static readonly byte[] EphemeralSecret = RandomNumberGenerator.GetBytes(32);

        private readonly IConfiguration _config;
        private readonly ILogger<AdminAuthService> _logger;

        public AdminAuthService(IConfiguration config, ILogger<AdminAuthService> logger)
        {
            _config = config;
            _logger = logger;
        }

        private byte[] GetSigningKey()
        {
            var configured = GetConfigValue("ADMIN_TOKEN_SECRET");
            if (!string.IsNullOrWhiteSpace(configured) && configured.Length >= 16)
            {
                return SHA256.HashData(Encoding.UTF8.GetBytes(configured));
            }
            return EphemeralSecret;
        }

        private string? GetConfigValue(string key)
        {
            var val = _config[key];
            if (string.IsNullOrWhiteSpace(val))
            {
                val = Environment.GetEnvironmentVariable(key);
            }
            return string.IsNullOrWhiteSpace(val) ? null : val.Trim();
        }

        public bool IsBootstrapConfigured()
        {
            return !string.IsNullOrWhiteSpace(GetConfigValue("ADMIN_USERNAME"))
                && !string.IsNullOrWhiteSpace(GetConfigValue("ADMIN_PASSWORD"));
        }

        public static string HashPassword(string password)
        {
            var salt = RandomNumberGenerator.GetBytes(SaltBytes);
            var hash = Rfc2898DeriveBytes.Pbkdf2(
                Encoding.UTF8.GetBytes(password),
                salt,
                Pbkdf2Iterations,
                HashAlgorithmName.SHA256,
                HashBytes);
            return $"{Pbkdf2Iterations}.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}";
        }

        public static bool VerifyPassword(string password, string storedHash)
        {
            if (string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(storedHash))
                return false;

            var parts = storedHash.Split('.');
            if (parts.Length != 3 || !int.TryParse(parts[0], out var iterations) || iterations < 10_000)
                return false;

            try
            {
                var salt = Convert.FromBase64String(parts[1]);
                var expectedHash = Convert.FromBase64String(parts[2]);
                var actualHash = Rfc2898DeriveBytes.Pbkdf2(
                    Encoding.UTF8.GetBytes(password),
                    salt,
                    iterations,
                    HashAlgorithmName.SHA256,
                    expectedHash.Length);

                return CryptographicOperations.FixedTimeEquals(actualHash, expectedHash);
            }
            catch
            {
                return false;
            }
        }

        public static string? ValidatePasswordStrength(string password)
        {
            if (string.IsNullOrEmpty(password) || password.Length < 10)
                return "Password must be at least 10 characters long.";
            if (!password.Any(char.IsUpper))
                return "Password must contain at least one uppercase letter.";
            if (!password.Any(char.IsLower))
                return "Password must contain at least one lowercase letter.";
            if (!password.Any(char.IsDigit))
                return "Password must contain at least one number.";
            if (!password.Any(c => !char.IsLetterOrDigit(c)))
                return "Password must contain at least one special character.";
            return null;
        }

        public static string GenerateResetToken()
        {
            var bytes = RandomNumberGenerator.GetBytes(32);
            return Base64UrlEncode(bytes);
        }

        public static string HashResetToken(string rawToken)
        {
            var hash = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken.Trim()));
            return Convert.ToHexString(hash).ToLowerInvariant();
        }

        public static string MaskEmail(string? email)
        {
            if (string.IsNullOrWhiteSpace(email)) return string.Empty;
            var trimmed = email.Trim();
            var at = trimmed.IndexOf('@');
            if (at <= 0) return "***";
            var local = trimmed.Substring(0, at);
            var domain = trimmed.Substring(at);
            if (local.Length <= 2) return $"{local[0]}***{domain}";
            return $"{local[0]}***{local[^1]}{domain}";
        }

        public bool CheckAndRecordRecoveryRateLimit(string key)
        {
            var now = DateTime.UtcNow;
            var bucket = RecoveryAttempts.GetOrAdd(key, _ => new List<DateTime>());
            lock (bucket)
            {
                bucket.RemoveAll(ts => now - ts > RateLimitWindow);
                if (bucket.Count >= MaxRecoveryRequestsPerWindow)
                {
                    return false;
                }
                bucket.Add(now);
                return true;
            }
        }

        public async Task EnsureSeededOrResetAsync(UserPollsDbContext userDb)
        {
            var envUser = GetConfigValue("ADMIN_USERNAME");
            var envPass = GetConfigValue("ADMIN_PASSWORD");
            var envEmail = GetConfigValue("ADMIN_RECOVERY_EMAIL") ?? GetConfigValue("SMTP_FROM") ?? GetConfigValue("SMTP_USER") ?? string.Empty;
            var forceReset = string.Equals(GetConfigValue("ADMIN_RESET_FROM_ENV"), "true", StringComparison.OrdinalIgnoreCase);

            var existing = await userDb.AdminAccounts.OrderBy(a => a.Id).FirstOrDefaultAsync();

            if (existing == null)
            {
                if (string.IsNullOrWhiteSpace(envUser) || string.IsNullOrWhiteSpace(envPass))
                {
                    _logger.LogWarning("[AdminAuth] No admin account exists in DB and ADMIN_USERNAME/ADMIN_PASSWORD are not configured in environment/.env. Admin login will remain disabled (fail-closed) until configured.");
                    return;
                }

                var account = new AdminAccount
                {
                    Username = envUser,
                    NormalizedUsername = envUser.ToLowerInvariant(),
                    RecoveryEmail = envEmail,
                    NormalizedRecoveryEmail = envEmail.ToLowerInvariant(),
                    PasswordHash = HashPassword(envPass),
                    TokenVersion = 1,
                    CreatedAtUtc = DateTime.UtcNow,
                    UpdatedAtUtc = DateTime.UtcNow
                };

                userDb.AdminAccounts.Add(account);
                await userDb.SaveChangesAsync();
                _logger.LogInformation("[AdminAuth] Bootstrapped admin account '{Username}' from environment into DB (hashed with PBKDF2-SHA256).", envUser);
                return;
            }

            if (forceReset)
            {
                if (string.IsNullOrWhiteSpace(envUser) || string.IsNullOrWhiteSpace(envPass))
                {
                    _logger.LogWarning("[AdminAuth] ADMIN_RESET_FROM_ENV=true ignored because ADMIN_USERNAME or ADMIN_PASSWORD is missing.");
                    return;
                }

                existing.Username = envUser;
                existing.NormalizedUsername = envUser.ToLowerInvariant();
                if (!string.IsNullOrWhiteSpace(envEmail))
                {
                    existing.RecoveryEmail = envEmail;
                    existing.NormalizedRecoveryEmail = envEmail.ToLowerInvariant();
                }
                existing.PasswordHash = HashPassword(envPass);
                existing.TokenVersion += 1;
                existing.FailedLoginAttempts = 0;
                existing.LockoutUntilUtc = null;
                existing.ResetTokenHash = null;
                existing.ResetTokenExpiresAtUtc = null;
                existing.ResetTokenUsed = false;
                existing.UpdatedAtUtc = DateTime.UtcNow;

                await userDb.SaveChangesAsync();
                _logger.LogWarning("[AdminAuth] Break-glass ADMIN_RESET_FROM_ENV executed. Please remove ADMIN_RESET_FROM_ENV from .env/environment immediately.");
            }
        }

        public bool IsAccountLockedOut(AdminAccount account, out int remainingMinutes)
        {
            remainingMinutes = 0;
            if (account.LockoutUntilUtc.HasValue && account.LockoutUntilUtc.Value > DateTime.UtcNow)
            {
                remainingMinutes = Math.Max(1, (int)Math.Ceiling((account.LockoutUntilUtc.Value - DateTime.UtcNow).TotalMinutes));
                return true;
            }
            return false;
        }

        public void RecordFailedLogin(AdminAccount account)
        {
            account.FailedLoginAttempts += 1;
            if (account.FailedLoginAttempts >= MaxFailedAttempts)
            {
                account.LockoutUntilUtc = DateTime.UtcNow.Add(LockoutDuration);
                account.FailedLoginAttempts = 0;
            }
            account.UpdatedAtUtc = DateTime.UtcNow;
        }

        public void RecordSuccessfulLogin(AdminAccount account)
        {
            account.FailedLoginAttempts = 0;
            account.LockoutUntilUtc = null;
            account.LastLoginAtUtc = DateTime.UtcNow;
        }

        public DateTime GetResetTokenExpiryUtc() => DateTime.UtcNow.Add(ResetTokenLifetime);

        public AdminIssuedToken IssueToken(AdminAccount account)
        {
            var now = DateTime.UtcNow;
            var expires = now.Add(TokenLifetime);

            var payload = new AdminTokenPayload
            {
                Sub = account.Username,
                Aid = account.Id,
                Role = "admin",
                Ver = account.TokenVersion,
                Iat = new DateTimeOffset(now).ToUnixTimeSeconds(),
                Exp = new DateTimeOffset(expires).ToUnixTimeSeconds()
            };

            var payloadJson = JsonSerializer.Serialize(payload);
            var payloadB64 = Base64UrlEncode(Encoding.UTF8.GetBytes(payloadJson));
            var sigBytes = ComputeHmac(payloadB64);
            var token = $"{payloadB64}.{Base64UrlEncode(sigBytes)}";

            return new AdminIssuedToken(token, expires);
        }

        public async Task<AdminTokenValidationResult> ValidateBearerTokenAsync(string? authorizationHeader, UserPollsDbContext userDb)
        {
            if (string.IsNullOrWhiteSpace(authorizationHeader) ||
                !authorizationHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            {
                return new AdminTokenValidationResult(false, 0, string.Empty, 0);
            }

            var rawToken = authorizationHeader.Substring("Bearer ".Length).Trim();
            var dotIdx = rawToken.IndexOf('.');
            if (dotIdx <= 0 || dotIdx != rawToken.LastIndexOf('.'))
            {
                return new AdminTokenValidationResult(false, 0, string.Empty, 0);
            }

            var payloadB64 = rawToken.Substring(0, dotIdx);
            var sigB64 = rawToken.Substring(dotIdx + 1);

            byte[] providedSig;
            try
            {
                providedSig = Base64UrlDecode(sigB64);
            }
            catch
            {
                return new AdminTokenValidationResult(false, 0, string.Empty, 0);
            }

            var expectedSig = ComputeHmac(payloadB64);
            if (!CryptographicOperations.FixedTimeEquals(providedSig, expectedSig))
            {
                return new AdminTokenValidationResult(false, 0, string.Empty, 0);
            }

            AdminTokenPayload? payload;
            try
            {
                var json = Encoding.UTF8.GetString(Base64UrlDecode(payloadB64));
                payload = JsonSerializer.Deserialize<AdminTokenPayload>(json);
            }
            catch
            {
                return new AdminTokenValidationResult(false, 0, string.Empty, 0);
            }

            if (payload == null || !string.Equals(payload.Role, "admin", StringComparison.Ordinal))
            {
                return new AdminTokenValidationResult(false, 0, string.Empty, 0);
            }

            var nowUnix = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            if (payload.Exp <= nowUnix)
            {
                return new AdminTokenValidationResult(false, 0, string.Empty, 0);
            }

            var account = await userDb.AdminAccounts.AsNoTracking().FirstOrDefaultAsync(a => a.Id == payload.Aid);
            if (account == null || account.TokenVersion != payload.Ver)
            {
                return new AdminTokenValidationResult(false, 0, string.Empty, 0);
            }

            return new AdminTokenValidationResult(true, account.Id, account.Username, account.TokenVersion);
        }

        private byte[] ComputeHmac(string payloadB64)
        {
            using var hmac = new HMACSHA256(GetSigningKey());
            return hmac.ComputeHash(Encoding.UTF8.GetBytes(payloadB64));
        }

        private static string Base64UrlEncode(byte[] input)
        {
            return Convert.ToBase64String(input)
                .TrimEnd('=')
                .Replace('+', '-')
                .Replace('/', '_');
        }

        private static byte[] Base64UrlDecode(string input)
        {
            var padded = input.Replace('-', '+').Replace('_', '/');
            switch (padded.Length % 4)
            {
                case 2: padded += "=="; break;
                case 3: padded += "="; break;
            }
            return Convert.FromBase64String(padded);
        }

        private sealed class AdminTokenPayload
        {
            public string Sub { get; set; } = string.Empty;
            public int Aid { get; set; }
            public string Role { get; set; } = string.Empty;
            public int Ver { get; set; }
            public long Iat { get; set; }
            public long Exp { get; set; }
        }
    }

    /// <summary>
    /// Shared backend authorization filter enforcing signed expiring admin tokens across all admin endpoints.
    /// </summary>
    [AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
    public sealed class AdminAuthorizeAttribute : Attribute, IAsyncActionFilter
    {
        public const string AdminIdItemKey = "WorldNewz.AdminId";
        public const string AdminUsernameItemKey = "WorldNewz.AdminUsername";

        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var authService = context.HttpContext.RequestServices.GetRequiredService<AdminAuthService>();
            var userDb = context.HttpContext.RequestServices.GetRequiredService<UserPollsDbContext>();
            var authHeader = context.HttpContext.Request.Headers["Authorization"].ToString();

            var result = await authService.ValidateBearerTokenAsync(authHeader, userDb);
            if (!result.IsValid)
            {
                context.Result = new UnauthorizedObjectResult(new { error = "Unauthorized admin access. Please sign in." });
                return;
            }

            context.HttpContext.Items[AdminIdItemKey] = result.AdminId;
            context.HttpContext.Items[AdminUsernameItemKey] = result.Username;

            await next();
        }
    }
}
