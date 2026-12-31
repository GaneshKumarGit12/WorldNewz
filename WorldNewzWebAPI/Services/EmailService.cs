using System;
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
            var senderEmail = GetConfig("SMTP_FROM") ?? GetConfig("SMTP_USER");
            if (string.IsNullOrWhiteSpace(senderEmail))
            {
                if (isSensitive)
                {
                    _logger.LogWarning("Email delivery is not configured (SMTP_FROM/SMTP_USER missing). Sensitive email suppressed.");
                    throw new InvalidOperationException("Email delivery is not configured on the server.");
                }
                _logger.LogWarning("Email delivery is not configured (SMTP_FROM/SMTP_USER missing). Email skipped.");
                return;
            }

            // 1. Try Brevo HTTP API (Port 443 — bypasses SMTP port blocking on cloud hosts like Render)
            var brevoApiKey = GetConfig("BREVO_API_KEY") ?? GetConfig("SENDINBLUE_API_KEY");
            if (!string.IsNullOrEmpty(brevoApiKey))
            {
                _logger.LogInformation("Attempting to send email via Brevo HTTP API (Port 443)...");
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
                throw new Exception($"Brevo API Error (Status {response.StatusCode}): {errContent}");
            }

            // 2. Try SendGrid HTTP API (Port 443)
            var sendGridApiKey = GetConfig("SENDGRID_API_KEY");
            if (!string.IsNullOrEmpty(sendGridApiKey))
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
                throw new Exception($"SendGrid API Error (Status {response.StatusCode}): {errContent}");
            }

            // 3. Fallback to MailKit SMTP (supports Gmail App Password on smtp.gmail.com:587/465)
            var smtpServer = GetConfig("SMTP_SERVER") ?? "smtp.gmail.com";
            var smtpPortStr = GetConfig("SMTP_PORT") ?? "587";
            var smtpUser = GetConfig("SMTP_USER") ?? senderEmail;
            var smtpPass = GetConfig("SMTP_PASS");

            if (string.IsNullOrEmpty(smtpPass))
            {
                if (isSensitive)
                {
                    _logger.LogWarning("SMTP_PASS is not configured. Sensitive email body/token suppressed from logs.");
                    throw new InvalidOperationException("Email delivery is not configured on the server.");
                }
                _logger.LogWarning("SMTP_PASS is not configured. Non-sensitive email skipped (body not logged).");
                return;
            }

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
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send email via SMTP.");
                throw;
            }
        }
    }
}
