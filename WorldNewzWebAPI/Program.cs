using DotNetEnv;
using WorldNewzWebAPI.Extensions;

// Prevent Linux inotify limit (128) IOException crash (Exit Status 139) in containerized environments like Render.com
Environment.SetEnvironmentVariable("DOTNET_USE_POLLING_FILE_WATCHER", "true");

var builder = WebApplication.CreateBuilder(args);

// Try to load local .env file (safe for production if missing)
try
{
    Env.Load(builder.Environment.ContentRootPath + "/.env");
}
catch (Exception ex)
{
    Console.WriteLine($"⚠️ No .env file found: {ex.Message}");
}

// Add environment variables into configuration
builder.Configuration.AddEnvironmentVariables();

// Verify required environment variables at startup
DatabaseExtensions.VerifyRequiredEnvVars();

// Configure Databases
builder.Services.AddAppDatabases(builder.Configuration);

// Add Application Services
builder.Services.AddAppServices();

// Add Quartz Scheduler
builder.Services.AddAppQuartz();

// Add Compression, Security headers, and HSTS
builder.Services.AddAppCompressionAndSecurity();

// Add CORS policy using explicit origin allowlist (prevents arbitrary cross-origin credential access)
var extraOriginsRaw = Environment.GetEnvironmentVariable("CORS_ALLOWED_ORIGINS") ?? builder.Configuration["CORS_ALLOWED_ORIGINS"] ?? "";
var extraOrigins = extraOriginsRaw
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
    .Select(o => o.TrimEnd('/').ToLowerInvariant())
    .ToHashSet(StringComparer.OrdinalIgnoreCase);

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.SetIsOriginAllowed(origin =>
        {
            if (string.IsNullOrWhiteSpace(origin)) return false;
            if (extraOrigins.Contains(origin.TrimEnd('/').ToLowerInvariant())) return true;
            if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri)) return false;
            var host = uri.Host.ToLowerInvariant();
            return host == "worldnewzs.in"
                || host == "www.worldnewzs.in"
                || host == "world-newz.vercel.app"
                || (host.StartsWith("world-newz-") && host.EndsWith(".vercel.app"))
                || host == "localhost"
                || host == "127.0.0.1";
        })
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddSignalR();

var app = builder.Build();

// Initialize database tables, verify schema alterations, and run seed data
app.InitializeDatabaseSchema();

// Bind to Render's dynamic port or local default
var port = Environment.GetEnvironmentVariable("PORT") ?? "5005";
app.Urls.Add($"http://*:{port}");

// CORS MUST be first, followed by compression
app.UseCors("AllowFrontend");
app.UseResponseCompression();

// Configure custom middleware pipeline
app.UseAppExceptionHandler(app.Environment);
app.UseAppSecurityHeaders();
app.UseAppTelemetry();
app.UseAppOptimizedETag();
app.UseAppCacheControl();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Worldnewz API v1");
        c.RoutePrefix = string.Empty;
    });
}
else
{
    app.UseHsts();
    // Swagger UI disabled in production to avoid exposing API schema publicly
}

app.UseAuthorization();

// Map minimal routes, controllers, and SignalR hubs
app.MapAppEndpoints();

app.Run();
