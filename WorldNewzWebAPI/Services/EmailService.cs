using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace WorldNewzWebAPI.Services
{
    public interface IEmailService
    {
        Task SendEmailAsync(string toEmail, string subject, string body, bool isSensitive = false);
        bool IsConfigured();
        string GetActiveTransport();
    }

    public class EmailService : IEmailService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailService> _logger;
        private static readonly HttpClient _httpClient = new HttpClient();

        public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
        {
            _configuration = configuration;
            _logger = logger;
        }

        private string? GetConfig(string key)
        {
            var val = _configuration[key];
            if (string.IsNullOrWhiteSpace(val))
            {
                val = Environment.GetEnvironmentVariable(key);
            }
            return string.IsNullOrWhiteSpace(val) ? null : val.Trim();
        }

        /// <summary>
        /// Resolves a real sender address, avoiding Brevo's non-routable SMTP login ID (*@smtp-brevo.com).
        /// </summary>
        private string? ResolveSenderEmail()
        {
            var candidates = new[]
            {
                GetConfig("BREVO_SENDER_EMAIL"),
                GetConfig("SMTP_FROM"),
                GetConfig("SMTP_USER"),
                GetConfig("ADMIN_RECOVERY_EMAIL")
            };

            foreach (var c in candidates)
            {
                if (!string.IsNullOrWhiteSpace(c) && !c.EndsWith("@smtp-brevo.com", StringComparison.OrdinalIgnoreCase))
                {
                    return c;
                }
            }

            return GetConfig("SMTP_FROM") ?? GetConfig("SMTP_USER");
        }

        public string GetActiveTransport()
        {
            if (!string.IsNullOrEmpty(GetConfig("BREVO_API_KEY") ?? GetConfig("SENDINBLUE_API_KEY")))
                return "Brevo HTTP API (Port 443)";
            if (!string.IsNullOrEmpty(GetConfig("SENDGRID_API_KEY")))
                return "SendGrid HTTP API (Port 443)";
            if (!string.IsNullOrEmpty(GetConfig("SMTP_PASS")) &&
                !string.IsNullOrEmpty(GetConfig("SMTP_USER") ?? GetConfig("SMTP_FROM")))
            {
                var host = GetConfig("SMTP_SERVER") ?? "smtp.gmail.com";
                return host.Contains("gmail", StringComparison.OrdinalIgnoreCase)
                    ? "Gmail SMTP (App Password)"
                    : $"SMTP ({host})";
            }
            return "Not Configured";
        }

        public bool IsConfigured() => GetActiveTransport() != "Not Configured";

        public async Task SendEmailAsync(string toEmail, string subject, string body, bool isSensitive = false)
        {
            var senderEmail = ResolveSenderEmail();
            if (string.IsNullOrWhiteSpace(senderEmail))
            {
                if (isSensitive)
                {
                    _logger.LogWarning("Email delivery is not configured (no valid sender email). Sensitive email suppressed.");
                    throw new InvalidOperationException("Email delivery is not configured on the server.");
                }
                _logger.LogWarning("Email delivery is not configured (no valid sender email). Email skipped.");
                return;
            }

            var errors = new List<string>();
            bool attemptedAny = false;

            // 1. Try Brevo HTTP API (Port 443 — bypasses SMTP port blocking on cloud hosts like Render)
            var brevoApiKey = GetConfig("BREVO_API_KEY") ?? GetConfig("SENDINBLUE_API_KEY");
            if (!string.IsNullOrEmpty(brevoApiKey))
            {
                attemptedAny = true;
                try
                {
                    _logger.LogInformation("Attempting to send email via Brevo HTTP API (Port 443) using sender {Sender}...", senderEmail);
                    var payload = new
                    {
                        sender = new { name = "WorldNewzs System", email = senderEmail },
                        to = new[] { new { email = toEmail } },
                        subject = subject,
                        htmlContent = body
                    };

                    using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.brevo.com/v3/smtp/email");
                    request.Headers.Add("api-key", brevoApiKey);
                    request.Headers.Add("accept", "application/json");
                    request.Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

                    var response = await _httpClient.SendAsync(request);
                    if (response.IsSuccessStatusCode)
                    {
                        _logger.LogInformation("Email sent successfully via Brevo HTTP API.");
                        return;
                    }

                    var errContent = await response.Content.ReadAsStringAsync();
                    var errMsg = $"Brevo API Error ({(int)response.StatusCode}): {errContent}";
                    _logger.LogWarning("{ErrMsg}. Attempting fallback transport...", errMsg);
                    errors.Add(errMsg);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Brevo HTTP API failed. Attempting fallback transport...");
                    errors.Add($"Brevo exception: {ex.Message}");
                }
            }

            // 2. Try SendGrid HTTP API (Port 443)
            var sendGridApiKey = GetConfig("SENDGRID_API_KEY");
            if (!string.IsNullOrEmpty(sendGridApiKey))
            {
                attemptedAny = true;
                try
                {
                    _logger.LogInformation("Attempting to send email via SendGrid HTTP API (Port 443)...");
                    var payload = new
                    {
                        personalizations = new[] { new { to = new[] { new { email = toEmail } } } },
                        from = new { name = "WorldNewzs System", email = senderEmail },
                        subject = subject,
                        content = new[] { new { type = "text/html", value = body } }
                    };

                    using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.sendgrid.com/v3/mail/send");
                    request.Headers.Add("Authorization", $"Bearer {sendGridApiKey}");
                    request.Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");

                    var response = await _httpClient.SendAsync(request);
                    if (response.IsSuccessStatusCode)
                    {
                        _logger.LogInformation("Email sent successfully via SendGrid HTTP API.");
                        return;
                    }

                    var errContent = await response.Content.ReadAsStringAsync();
                    var errMsg = $"SendGrid API Error ({(int)response.StatusCode}): {errContent}";
                    _logger.LogWarning("{ErrMsg}. Attempting SMTP fallback...", errMsg);
                    errors.Add(errMsg);
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "SendGrid HTTP API failed. Attempting SMTP fallback...");
                    errors.Add($"SendGrid exception: {ex.Message}");
                }
            }

            // 3. Fallback to MailKit SMTP (supports Brevo relay or Gmail App Password)
            var smtpServer = GetConfig("SMTP_SERVER") ?? "smtp.gmail.com";
            var smtpPortStr = GetConfig("SMTP_PORT") ?? "587";
            var smtpUser = GetConfig("SMTP_USER") ?? senderEmail;
            var smtpPass = GetConfig("SMTP_PASS");

            if (!string.IsNullOrEmpty(smtpPass))
            {
                attemptedAny = true;
                try
                {
                    int smtpPort = int.TryParse(smtpPortStr, out var port) ? port : 587;
                    _logger.LogInformation("Attempting SMTP delivery via {Server}:{Port}...", smtpServer, smtpPort);

                    var message = new MimeMessage();
                    message.From.Add(new MailboxAddress("WorldNewzs System", senderEmail));
                    message.To.Add(new MailboxAddress("", toEmail));
                    message.Subject = subject;
                    message.Body = new BodyBuilder { HtmlBody = body }.ToMessageBody();

                    using var client = new SmtpClient();
                    client.Timeout = 10000;

                    SecureSocketOptions socketOptions = smtpPort == 465
                        ? SecureSocketOptions.SslOnConnect
                        : smtpPort == 587
                            ? SecureSocketOptions.StartTls
                            : SecureSocketOptions.Auto;

                    await client.ConnectAsync(smtpServer, smtpPort, socketOptions);
                    await client.AuthenticateAsync(smtpUser, smtpPass);
                    await client.SendAsync(message);
                    await client.DisconnectAsync(true);

                    _logger.LogInformation("Email sent successfully via SMTP.");
                    return;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to send email via SMTP.");
                    errors.Add($"SMTP error: {ex.Message}");
                }
            }

            if (!attemptedAny)
            {
                if (isSensitive)
                {
                    _logger.LogWarning("No email provider configured. Sensitive email body/token suppressed from logs.");
                    throw new InvalidOperationException("Email delivery is not configured on the server.");
                }
                _logger.LogWarning("No email provider configured. Non-sensitive email skipped.");
                return;
            }

            throw new InvalidOperationException(string.Join(" | ", errors));
        }
    }
}
