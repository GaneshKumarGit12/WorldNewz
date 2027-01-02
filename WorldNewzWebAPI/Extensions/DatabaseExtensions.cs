using Microsoft.EntityFrameworkCore;
using WorldNewzWebAPI.Data;
using WorldNewzWebAPI.Models;
using WorldNewzWebAPI.Services;
using Microsoft.Extensions.Logging;

namespace WorldNewzWebAPI.Extensions
{
    public static class DatabaseExtensions
    {
        public static void VerifyRequiredEnvVars()
        {
            var requiredEnvVars = new[] { "NEWS_API_KEY" };
            var missingVars = new List<string>();

            foreach (var envVar in requiredEnvVars)
            {
                var value = Environment.GetEnvironmentVariable(envVar);
                if (string.IsNullOrEmpty(value))
                {
                    missingVars.Add(envVar);
                }
                else
                {
                    Console.WriteLine($"✓ {envVar} loaded");
                }
            }

            if (missingVars.Count > 0)
            {
                Console.WriteLine($"⚠️ WARNING: Missing required environment variables: {string.Join(", ", missingVars)}. Configure NEWS_API_KEY, WORLDNEWS_API_KEY, NEWSDATA_API_KEY, or GNEWS_API_KEY in .env for live news feeds (database cache fallback remains active).");
            }
        }

        public static void InitializeDatabaseSchema(this IApplicationBuilder app)
        {
            using (var scope = app.ApplicationServices.CreateScope())
            {
                var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DatabaseExtensions");
                var db = scope.ServiceProvider.GetRequiredService<WorldNewsDbContext>();
                var userDb = scope.ServiceProvider.GetRequiredService<UserPollsDbContext>();

                try
                {
                    db.Database.EnsureCreated();
                    logger.LogInformation("✓ WorldNewsDbContext EnsureCreated completed.");

                    try
                    {
                        db.Database.ExecuteSqlRaw("ALTER TABLE \"EnrichedArticles\" ADD COLUMN \"RefinedImageUrl\" TEXT;");
                        logger.LogInformation("✓ Added RefinedImageUrl column to EnrichedArticles table.");
                    }
                    catch (Exception)
                    {
                        // Column already exists, ignore
                    }
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "❌ WorldNewsDbContext EnsureCreated failed.");
                }

                try
                {
                    userDb.Database.EnsureCreated();
                    logger.LogInformation("✓ UserPollsDbContext EnsureCreated completed.");
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "❌ UserPollsDbContext EnsureCreated failed.");
                }

                // Ensure AdminAccounts table exists on PostgreSQL as well (SQLite is handled by EnsureCreated)
                try
                {
                    if (userDb.Database.ProviderName != null && userDb.Database.ProviderName.Contains("PostgreSQL"))
                    {
                        SafeExecuteSql(userDb, @"
                            CREATE TABLE IF NOT EXISTS ""AdminAccounts"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""Username"" VARCHAR(100) NOT NULL,
                                ""NormalizedUsername"" VARCHAR(100) NOT NULL UNIQUE,
                                ""RecoveryEmail"" VARCHAR(200) NOT NULL DEFAULT '',
                                ""NormalizedRecoveryEmail"" VARCHAR(200) NOT NULL DEFAULT '',
                                ""PasswordHash"" VARCHAR(512) NOT NULL,
                                ""TokenVersion"" INTEGER NOT NULL DEFAULT 1,
                                ""FailedLoginAttempts"" INTEGER NOT NULL DEFAULT 0,
                                ""LockoutUntilUtc"" TIMESTAMP WITH TIME ZONE NULL,
                                ""ResetTokenHash"" VARCHAR(128) NULL,
                                ""ResetTokenExpiresAtUtc"" TIMESTAMP WITH TIME ZONE NULL,
                                ""ResetTokenUsed"" BOOLEAN NOT NULL DEFAULT FALSE,
                                ""LastLoginAtUtc"" TIMESTAMP WITH TIME ZONE NULL,
                                ""CreatedAtUtc"" TIMESTAMP WITH TIME ZONE NOT NULL,
                                ""UpdatedAtUtc"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                        ", "AdminAccounts", logger);
                    }
                    else if (userDb.Database.ProviderName != null && userDb.Database.ProviderName.Contains("Sqlite"))
                    {
                        SafeExecuteSql(userDb, @"
                            CREATE TABLE IF NOT EXISTS ""AdminAccounts"" (
                                ""Id"" INTEGER PRIMARY KEY AUTOINCREMENT,
                                ""Username"" TEXT NOT NULL,
                                ""NormalizedUsername"" TEXT NOT NULL UNIQUE,
                                ""RecoveryEmail"" TEXT NOT NULL DEFAULT '',
                                ""NormalizedRecoveryEmail"" TEXT NOT NULL DEFAULT '',
                                ""PasswordHash"" TEXT NOT NULL,
                                ""TokenVersion"" INTEGER NOT NULL DEFAULT 1,
                                ""FailedLoginAttempts"" INTEGER NOT NULL DEFAULT 0,
                                ""LockoutUntilUtc"" TEXT NULL,
                                ""ResetTokenHash"" TEXT NULL,
                                ""ResetTokenExpiresAtUtc"" TEXT NULL,
                                ""ResetTokenUsed"" INTEGER NOT NULL DEFAULT 0,
                                ""LastLoginAtUtc"" TEXT NULL,
                                ""CreatedAtUtc"" TEXT NOT NULL,
                                ""UpdatedAtUtc"" TEXT NOT NULL
                            );
                        ", "AdminAccounts (SQLite)", logger);
                    }

                    var adminAuth = scope.ServiceProvider.GetRequiredService<AdminAuthService>();
                    adminAuth.EnsureSeededOrResetAsync(userDb).GetAwaiter().GetResult();
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "❌ AdminAccounts initialization failed.");
                }

                // Ensure AutoNewsService audit/history tables exist on PostgreSQL and SQLite
                try
                {
                    if (db.Database.ProviderName != null && db.Database.ProviderName.Contains("PostgreSQL"))
                    {
                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""AutoNewsRecords"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""OriginalUrl"" VARCHAR(1024) NOT NULL,
                                ""NormalizedUrl"" VARCHAR(1024) NOT NULL,
                                ""Headline"" VARCHAR(500) NOT NULL,
                                ""NormalizedHeadline"" VARCHAR(500) NOT NULL,
                                ""HeadlineTokenSignature"" VARCHAR(600) NOT NULL DEFAULT '',
                                ""Description"" TEXT NULL,
                                ""Category"" VARCHAR(100) NOT NULL DEFAULT 'Discover',
                                ""Country"" VARCHAR(16) NOT NULL DEFAULT 'us',
                                ""SourceName"" VARCHAR(200) NOT NULL DEFAULT 'Unknown',
                                ""SourceDomain"" VARCHAR(200) NOT NULL DEFAULT '',
                                ""PublishedAtUtc"" TIMESTAMP WITH TIME ZONE NULL,
                                ""ProcessedAtUtc"" TIMESTAMP WITH TIME ZONE NOT NULL,
                                ""ImageUrl"" VARCHAR(1024) NULL,
                                ""NormalizedImageUrl"" VARCHAR(1024) NULL,
                                ""ImageUrlHash"" VARCHAR(128) NULL,
                                ""ImageContentHash"" VARCHAR(128) NULL,
                                ""ImageAttribution"" VARCHAR(300) NULL,
                                ""ImageIsFallback"" BOOLEAN NOT NULL DEFAULT FALSE,
                                ""EventClusterKey"" VARCHAR(128) NULL,
                                ""QualityScore"" DOUBLE PRECISION NOT NULL DEFAULT 0,
                                ""Status"" VARCHAR(32) NOT NULL DEFAULT 'Accepted',
                                ""RejectionReason"" VARCHAR(300) NULL,
                                ""DuplicateOfUrl"" VARCHAR(1024) NULL,
                                ""SimilarityScore"" DOUBLE PRECISION NULL,
                                ""RunLogId"" INTEGER NULL
                            );
                        ", "AutoNewsRecords", logger);
                        SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS ""IX_AutoNewsRecords_NormalizedUrl"" ON ""AutoNewsRecords"" (""NormalizedUrl"");", "IX_AutoNewsRecords_NormalizedUrl", logger);
                        SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS ""IX_AutoNewsRecords_EventClusterKey"" ON ""AutoNewsRecords"" (""EventClusterKey"");", "IX_AutoNewsRecords_EventClusterKey", logger);
                        SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS ""IX_AutoNewsRecords_ProcessedAtUtc"" ON ""AutoNewsRecords"" (""ProcessedAtUtc"");", "IX_AutoNewsRecords_ProcessedAtUtc", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""AutoNewsRunLogs"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""StartedAtUtc"" TIMESTAMP WITH TIME ZONE NOT NULL,
                                ""CompletedAtUtc"" TIMESTAMP WITH TIME ZONE NULL,
                                ""TriggerSource"" VARCHAR(32) NOT NULL DEFAULT 'Manual',
                                ""DryRun"" BOOLEAN NOT NULL DEFAULT TRUE,
                                ""Status"" VARCHAR(32) NOT NULL DEFAULT 'Running',
                                ""RegionsProcessed"" INTEGER NOT NULL DEFAULT 0,
                                ""CategoriesProcessed"" INTEGER NOT NULL DEFAULT 0,
                                ""CollectedCount"" INTEGER NOT NULL DEFAULT 0,
                                ""AcceptedCount"" INTEGER NOT NULL DEFAULT 0,
                                ""DuplicateCount"" INTEGER NOT NULL DEFAULT 0,
                                ""ClusteredCount"" INTEGER NOT NULL DEFAULT 0,
                                ""RejectedCount"" INTEGER NOT NULL DEFAULT 0,
                                ""ErrorCount"" INTEGER NOT NULL DEFAULT 0,
                                ""DurationMs"" BIGINT NOT NULL DEFAULT 0,
                                ""SummaryMessage"" VARCHAR(500) NOT NULL DEFAULT '',
                                ""ErrorDetailsJson"" TEXT NULL
                            );
                        ", "AutoNewsRunLogs", logger);
                    }
                    else if (db.Database.ProviderName != null && db.Database.ProviderName.Contains("Sqlite"))
                    {
                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""AutoNewsRecords"" (
                                ""Id"" INTEGER PRIMARY KEY AUTOINCREMENT,
                                ""OriginalUrl"" TEXT NOT NULL,
                                ""NormalizedUrl"" TEXT NOT NULL,
                                ""Headline"" TEXT NOT NULL,
                                ""NormalizedHeadline"" TEXT NOT NULL,
                                ""HeadlineTokenSignature"" TEXT NOT NULL DEFAULT '',
                                ""Description"" TEXT NULL,
                                ""Category"" TEXT NOT NULL DEFAULT 'Discover',
                                ""Country"" TEXT NOT NULL DEFAULT 'us',
                                ""SourceName"" TEXT NOT NULL DEFAULT 'Unknown',
                                ""SourceDomain"" TEXT NOT NULL DEFAULT '',
                                ""PublishedAtUtc"" TEXT NULL,
                                ""ProcessedAtUtc"" TEXT NOT NULL,
                                ""ImageUrl"" TEXT NULL,
                                ""NormalizedImageUrl"" TEXT NULL,
                                ""ImageUrlHash"" TEXT NULL,
                                ""ImageContentHash"" TEXT NULL,
                                ""ImageAttribution"" TEXT NULL,
                                ""ImageIsFallback"" INTEGER NOT NULL DEFAULT 0,
                                ""EventClusterKey"" TEXT NULL,
                                ""QualityScore"" REAL NOT NULL DEFAULT 0,
                                ""Status"" TEXT NOT NULL DEFAULT 'Accepted',
                                ""RejectionReason"" TEXT NULL,
                                ""DuplicateOfUrl"" TEXT NULL,
                                ""SimilarityScore"" REAL NULL,
                                ""RunLogId"" INTEGER NULL
                            );
                        ", "AutoNewsRecords (SQLite)", logger);
                        SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS ""IX_AutoNewsRecords_NormalizedUrl"" ON ""AutoNewsRecords"" (""NormalizedUrl"");", "IX_AutoNewsRecords_NormalizedUrl (SQLite)", logger);
                        SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS ""IX_AutoNewsRecords_EventClusterKey"" ON ""AutoNewsRecords"" (""EventClusterKey"");", "IX_AutoNewsRecords_EventClusterKey (SQLite)", logger);
                        SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS ""IX_AutoNewsRecords_ProcessedAtUtc"" ON ""AutoNewsRecords"" (""ProcessedAtUtc"");", "IX_AutoNewsRecords_ProcessedAtUtc (SQLite)", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""AutoNewsRunLogs"" (
                                ""Id"" INTEGER PRIMARY KEY AUTOINCREMENT,
                                ""StartedAtUtc"" TEXT NOT NULL,
                                ""CompletedAtUtc"" TEXT NULL,
                                ""TriggerSource"" TEXT NOT NULL DEFAULT 'Manual',
                                ""DryRun"" INTEGER NOT NULL DEFAULT 1,
                                ""Status"" TEXT NOT NULL DEFAULT 'Running',
                                ""RegionsProcessed"" INTEGER NOT NULL DEFAULT 0,
                                ""CategoriesProcessed"" INTEGER NOT NULL DEFAULT 0,
                                ""CollectedCount"" INTEGER NOT NULL DEFAULT 0,
                                ""AcceptedCount"" INTEGER NOT NULL DEFAULT 0,
                                ""DuplicateCount"" INTEGER NOT NULL DEFAULT 0,
                                ""ClusteredCount"" INTEGER NOT NULL DEFAULT 0,
                                ""RejectedCount"" INTEGER NOT NULL DEFAULT 0,
                                ""ErrorCount"" INTEGER NOT NULL DEFAULT 0,
                                ""DurationMs"" INTEGER NOT NULL DEFAULT 0,
                                ""SummaryMessage"" TEXT NOT NULL DEFAULT '',
                                ""ErrorDetailsJson"" TEXT NULL
                            );
                        ", "AutoNewsRunLogs (SQLite)", logger);
                    }
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "❌ AutoNews table initialization failed.");
                }

                // Verify and create tables for PostgreSQL if provider matches
                try
                {
                    if (db.Database.ProviderName != null && db.Database.ProviderName.Contains("PostgreSQL"))
                    {
                        logger.LogInformation("✓ Running PostgreSQL table creation verification...");
                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""Polls"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""Question"" TEXT NOT NULL,
                                ""Description"" TEXT NOT NULL,
                                ""CreatedAt"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                        ", "Polls", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""PollOptions"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""PollId"" INTEGER NOT NULL,
                                ""OptionText"" TEXT NOT NULL,
                                ""Votes"" INTEGER NOT NULL DEFAULT 0,
                                ""IsCorrect"" BOOLEAN NOT NULL DEFAULT FALSE,
                                CONSTRAINT ""FK_PollOptions_Polls_PollId"" FOREIGN KEY (""PollId"") REFERENCES ""Polls"" (""Id"") ON DELETE CASCADE
                            );
                        ", "PollOptions", logger);

                        SafeExecuteSql(userDb, @"
                            CREATE TABLE IF NOT EXISTS ""PollSubmissions"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""Name"" TEXT NOT NULL,
                                ""Email"" TEXT NOT NULL,
                                ""Percentage"" DOUBLE PRECISION NOT NULL,
                                ""Status"" TEXT NOT NULL,
                                ""SubmittedAt"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                        ", "PollSubmissions", logger);

                        SafeExecuteSql(userDb, @"
                            CREATE TABLE IF NOT EXISTS ""QuizSubmissions"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""Name"" TEXT NOT NULL,
                                ""Email"" TEXT NOT NULL,
                                ""Score"" INTEGER NOT NULL,
                                ""Coins"" INTEGER NOT NULL,
                                ""Percentage"" DOUBLE PRECISION NOT NULL,
                                ""Status"" TEXT NOT NULL,
                                ""SubmittedAt"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                        ", "QuizSubmissions", logger);

                        SafeExecuteSql(userDb, @"
                            CREATE TABLE IF NOT EXISTS ""NewsletterSubscribers"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""Email"" TEXT NOT NULL UNIQUE,
                                ""Name"" TEXT NULL,
                                ""SubscriptionType"" TEXT NOT NULL,
                                ""SubscribedAt"" TIMESTAMP WITH TIME ZONE NOT NULL,
                                ""IsVerified"" BOOLEAN NOT NULL DEFAULT FALSE,
                                ""VerificationToken"" TEXT NULL
                            );
                        ", "NewsletterSubscribers", logger);

                        SafeExecuteSql(userDb, @"
                            CREATE TABLE IF NOT EXISTS ""Scores"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""Username"" TEXT NOT NULL,
                                ""Points"" INTEGER NOT NULL,
                                ""CompletionTimeMs"" INTEGER NULL,
                                ""CreatedAt"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                        ", "Scores", logger);

                        try
                        {
                            userDb.Database.ExecuteSqlRaw(@"ALTER TABLE ""Scores"" ADD COLUMN IF NOT EXISTS ""CompletionTimeMs"" INTEGER NULL;");
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"⚠️ Error altering PostgreSQL Scores table: {ex.Message}");
                        }

                        try
                        {
                            userDb.Database.ExecuteSqlRaw(@"ALTER TABLE ""NewsletterSubscribers"" ADD COLUMN IF NOT EXISTS ""IsVerified"" BOOLEAN NOT NULL DEFAULT FALSE;");
                            userDb.Database.ExecuteSqlRaw(@"ALTER TABLE ""NewsletterSubscribers"" ADD COLUMN IF NOT EXISTS ""VerificationToken"" TEXT;");
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"⚠️ Error altering PostgreSQL NewsletterSubscribers table: {ex.Message}");
                        }

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""AmazonProducts"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""Asin"" TEXT NOT NULL,
                                ""Title"" TEXT NOT NULL,
                                ""Description"" TEXT NOT NULL,
                                ""ImageUrl"" TEXT NOT NULL,
                                ""Price"" NUMERIC NOT NULL,
                                ""OriginalPrice"" NUMERIC NOT NULL,
                                ""Rating"" DOUBLE PRECISION NOT NULL,
                                ""ReviewCount"" INTEGER NOT NULL,
                                ""Category"" TEXT NOT NULL,
                                ""ProductUrl"" TEXT NOT NULL,
                                ""IsActive"" BOOLEAN NOT NULL DEFAULT TRUE,
                                ""DateAdded"" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                ""LastUpdated"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                        ", "AmazonProducts", logger);

                        try
                        {
                            db.Database.ExecuteSqlRaw(@"
                                ALTER TABLE ""AmazonProducts"" ADD COLUMN IF NOT EXISTS ""IsActive"" BOOLEAN NOT NULL DEFAULT TRUE;
                                ALTER TABLE ""AmazonProducts"" ADD COLUMN IF NOT EXISTS ""DateAdded"" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP;
                                ALTER TABLE ""AmazonProducts"" ADD COLUMN IF NOT EXISTS ""LastSyncedAt"" TIMESTAMP WITH TIME ZONE NULL;
                                ALTER TABLE ""AmazonProducts"" ADD COLUMN IF NOT EXISTS ""IsFallback"" BOOLEAN NOT NULL DEFAULT FALSE;
                            ");
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"⚠️ Error altering PostgreSQL AmazonProducts table: {ex.Message}");
                        }

                        // Idempotent PostgreSQL indexes for fast paginated catalog queries
                        SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS idx_amazonproducts_active_id ON ""AmazonProducts"" (""IsActive"", ""Id"" DESC);", "idx_amazonproducts_active_id", logger);
                        SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS idx_amazonproducts_category ON ""AmazonProducts"" (""Category"");", "idx_amazonproducts_category", logger);
                        SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS idx_amazonproducts_price ON ""AmazonProducts"" (""Price"");", "idx_amazonproducts_price", logger);
                        // Deduplicate case-insensitive ASINs and enforce unique ASIN index (avoids redundant non-unique ASIN index)
                        SafeExecuteSql(db, @"
                            DELETE FROM ""AmazonProducts"" a
                            USING ""AmazonProducts"" b
                            WHERE a.""Id"" < b.""Id"" AND LOWER(a.""Asin"") = LOWER(b.""Asin"");
                            DROP INDEX IF EXISTS idx_amazonproducts_asin;
                            CREATE UNIQUE INDEX IF NOT EXISTS uq_amazonproducts_asin ON ""AmazonProducts"" (""Asin"");
                        ", "uq_amazonproducts_asin", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""SeoKeywords"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""Category"" TEXT NOT NULL,
                                ""Primary"" TEXT NOT NULL,
                                ""Longtail"" TEXT NOT NULL,
                                ""Trending"" TEXT NOT NULL,
                                ""MetaDesc"" TEXT NOT NULL,
                                ""Date"" TIMESTAMP WITH TIME ZONE NOT NULL,
                                ""CreatedAt"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                        ", "SeoKeywords", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""JobPostings"" (
                                ""Slug"" TEXT PRIMARY KEY,
                                ""CompanyName"" TEXT NOT NULL,
                                ""Title"" TEXT NOT NULL,
                                ""Description"" TEXT NOT NULL,
                                ""Remote"" BOOLEAN NOT NULL,
                                ""Url"" TEXT NOT NULL,
                                ""Tags"" TEXT NULL,
                                ""JobTypes"" TEXT NULL,
                                ""Location"" TEXT NOT NULL,
                                ""CreatedAt"" BIGINT NOT NULL,
                                ""IsLocal"" BOOLEAN NOT NULL DEFAULT FALSE
                            );
                        ", "JobPostings", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""CabDrivers"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""Name"" TEXT NOT NULL,
                                ""VehicleType"" TEXT NOT NULL,
                                ""VehicleNumber"" TEXT NOT NULL,
                                ""Latitude"" DOUBLE PRECISION NOT NULL,
                                ""Longitude"" DOUBLE PRECISION NOT NULL,
                                ""IsAvailable"" BOOLEAN NOT NULL DEFAULT TRUE,
                                ""Rating"" DOUBLE PRECISION NOT NULL DEFAULT 4.5
                            );
                        ", "CabDrivers", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""RideBookings"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""UserEmail"" TEXT NOT NULL,
                                ""PickupLocation"" TEXT NOT NULL,
                                ""Destination"" TEXT NOT NULL,
                                ""VehicleType"" TEXT NOT NULL,
                                ""Price"" DOUBLE PRECISION NOT NULL,
                                ""Status"" TEXT NOT NULL,
                                ""CreatedAt"" TIMESTAMP WITH TIME ZONE NOT NULL,
                                ""ETA"" INTEGER NOT NULL,
                                ""MatchedDriverId"" INTEGER NULL,
                                ""DriverName"" TEXT NULL,
                                ""VehicleNumber"" TEXT NULL
                            );
                        ", "RideBookings", logger);

                        // PlayGames Tables
                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""PlayGamesPlayers"" (
                                ""Id"" TEXT PRIMARY KEY,
                                ""GoogleUserId"" TEXT NOT NULL,
                                ""DisplayName"" TEXT NOT NULL,
                                ""Email"" TEXT NOT NULL,
                                ""AvatarUrl"" TEXT NOT NULL,
                                ""Level"" INTEGER NOT NULL,
                                ""XpPoints"" BIGINT NOT NULL,
                                ""CreatedAt"" TIMESTAMP WITH TIME ZONE NOT NULL,
                                ""LastLoginAt"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                        ", "PlayGamesPlayers", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""PlayGamesLeaderboards"" (
                                ""Id"" TEXT PRIMARY KEY,
                                ""Title"" TEXT NOT NULL,
                                ""GameCategory"" TEXT NOT NULL,
                                ""IconUrl"" TEXT NOT NULL,
                                ""SortOrder"" TEXT NOT NULL
                            );
                        ", "PlayGamesLeaderboards", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""PlayGamesScores"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""LeaderboardId"" TEXT NOT NULL,
                                ""PlayerId"" TEXT NOT NULL,
                                ""PlayerName"" TEXT NOT NULL,
                                ""AvatarUrl"" TEXT NOT NULL,
                                ""ScoreValue"" BIGINT NOT NULL,
                                ""FormattedValue"" TEXT NOT NULL,
                                ""SubmittedAt"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                        ", "PlayGamesScores", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""PlayGamesAchievements"" (
                                ""Id"" TEXT PRIMARY KEY,
                                ""Title"" TEXT NOT NULL,
                                ""Description"" TEXT NOT NULL,
                                ""IconUrl"" TEXT NOT NULL,
                                ""UnlockedIconUrl"" TEXT NOT NULL,
                                ""Rarity"" TEXT NOT NULL,
                                ""TotalSteps"" INTEGER NOT NULL,
                                ""XpReward"" INTEGER NOT NULL
                            );
                        ", "PlayGamesAchievements", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""PlayGamesPlayerAchievements"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""PlayerId"" TEXT NOT NULL,
                                ""AchievementId"" TEXT NOT NULL,
                                ""CurrentSteps"" INTEGER NOT NULL,
                                ""IsUnlocked"" BOOLEAN NOT NULL,
                                ""UnlockedAt"" TIMESTAMP WITH TIME ZONE NULL
                            );
                        ", "PlayGamesPlayerAchievements", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""PlayGamesSavedGames"" (
                                ""Id"" TEXT PRIMARY KEY,
                                ""PlayerId"" TEXT NOT NULL,
                                ""SaveName"" TEXT NOT NULL,
                                ""GameId"" TEXT NOT NULL,
                                ""DataJson"" TEXT NOT NULL,
                                ""CoverImageUrl"" TEXT NOT NULL,
                                ""LastModifiedAt"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                        ", "PlayGamesSavedGames", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""FacebookPageSettings"" (
                                ""PageId"" TEXT PRIMARY KEY,
                                ""PageName"" TEXT NOT NULL,
                                ""AccessToken"" TEXT NOT NULL,
                                ""IsActive"" BOOLEAN NOT NULL DEFAULT TRUE,
                                ""LastPostTime"" TIMESTAMP WITH TIME ZONE NULL,
                                ""AssignedCategories"" TEXT NOT NULL DEFAULT '*',
                                ""KeywordFilters"" TEXT NOT NULL DEFAULT '',
                                ""MaxPostsPerDay"" INTEGER NOT NULL DEFAULT 10,
                                ""MinIntervalMinutes"" INTEGER NOT NULL DEFAULT 30,
                                ""IsLongLivedToken"" BOOLEAN NOT NULL DEFAULT FALSE,
                                ""TokenExpiresAtUtc"" TIMESTAMP WITH TIME ZONE NULL,
                                ""LastError"" TEXT NULL
                            );
                        ", "FacebookPageSettings", logger);

                        SafeExecuteSql(db, @"
                            ALTER TABLE ""FacebookPageSettings"" ADD COLUMN IF NOT EXISTS ""AssignedCategories"" TEXT NOT NULL DEFAULT '*';
                            ALTER TABLE ""FacebookPageSettings"" ADD COLUMN IF NOT EXISTS ""KeywordFilters"" TEXT NOT NULL DEFAULT '';
                            ALTER TABLE ""FacebookPageSettings"" ADD COLUMN IF NOT EXISTS ""MaxPostsPerDay"" INTEGER NOT NULL DEFAULT 10;
                            ALTER TABLE ""FacebookPageSettings"" ADD COLUMN IF NOT EXISTS ""MinIntervalMinutes"" INTEGER NOT NULL DEFAULT 30;
                            ALTER TABLE ""FacebookPageSettings"" ADD COLUMN IF NOT EXISTS ""IsLongLivedToken"" BOOLEAN NOT NULL DEFAULT FALSE;
                            ALTER TABLE ""FacebookPageSettings"" ADD COLUMN IF NOT EXISTS ""TokenExpiresAtUtc"" TIMESTAMP WITH TIME ZONE NULL;
                            ALTER TABLE ""FacebookPageSettings"" ADD COLUMN IF NOT EXISTS ""LastError"" TEXT NULL;
                        ", "FacebookPageSettingsColumns", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""FacebookPostLogs"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""PageId"" TEXT NOT NULL,
                                ""PageName"" TEXT NOT NULL,
                                ""Category"" TEXT NOT NULL,
                                ""ArticleTitle"" TEXT NOT NULL,
                                ""ArticleUrl"" TEXT NOT NULL,
                                ""SharedLink"" TEXT NOT NULL,
                                ""FacebookPostId"" TEXT NULL,
                                ""Status"" TEXT NOT NULL,
                                ""ErrorMessage"" TEXT NULL,
                                ""PostedAtUtc"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                            CREATE INDEX IF NOT EXISTS ""IX_FacebookPostLogs_PageId_PostedAtUtc"" ON ""FacebookPostLogs"" (""PageId"", ""PostedAtUtc"");
                            CREATE INDEX IF NOT EXISTS ""IX_FacebookPostLogs_PageId_ArticleUrl"" ON ""FacebookPostLogs"" (""PageId"", ""ArticleUrl"");
                        ", "FacebookPostLogs", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""InstagramAccountSettings"" (
                                ""IgUserId"" TEXT PRIMARY KEY,
                                ""Username"" TEXT NOT NULL,
                                ""Name"" TEXT NOT NULL,
                                ""ProfilePictureUrl"" TEXT NULL,
                                ""LinkedPageId"" TEXT NOT NULL,
                                ""IsActive"" BOOLEAN NOT NULL DEFAULT FALSE,
                                ""AssignedCategories"" TEXT NOT NULL DEFAULT '*',
                                ""KeywordFilters"" TEXT NOT NULL DEFAULT '',
                                ""MaxPostsPerDay"" INTEGER NOT NULL DEFAULT 6,
                                ""MinIntervalMinutes"" INTEGER NOT NULL DEFAULT 60,
                                ""LastPostTime"" TIMESTAMP WITH TIME ZONE NULL,
                                ""LastError"" TEXT NULL
                            );
                        ", "InstagramAccountSettings", logger);

                        SafeExecuteSql(db, @"
                            CREATE TABLE IF NOT EXISTS ""InstagramPostLogs"" (
                                ""Id"" SERIAL PRIMARY KEY,
                                ""IgUserId"" TEXT NOT NULL,
                                ""Username"" TEXT NOT NULL,
                                ""Category"" TEXT NOT NULL,
                                ""ArticleTitle"" TEXT NOT NULL,
                                ""ArticleUrl"" TEXT NOT NULL,
                                ""ImageUrl"" TEXT NOT NULL,
                                ""SharedLink"" TEXT NOT NULL,
                                ""ContainerId"" TEXT NULL,
                                ""InstagramMediaId"" TEXT NULL,
                                ""Status"" TEXT NOT NULL,
                                ""RetryCount"" INTEGER NOT NULL DEFAULT 0,
                                ""ErrorMessage"" TEXT NULL,
                                ""PostedAtUtc"" TIMESTAMP WITH TIME ZONE NOT NULL
                            );
                            CREATE INDEX IF NOT EXISTS ""IX_InstagramPostLogs_IgUserId_PostedAtUtc"" ON ""InstagramPostLogs"" (""IgUserId"", ""PostedAtUtc"");
                            CREATE INDEX IF NOT EXISTS ""IX_InstagramPostLogs_IgUserId_ArticleUrl"" ON ""InstagramPostLogs"" (""IgUserId"", ""ArticleUrl"");
                        ", "InstagramPostLogs", logger);

                        SafeExecuteSql(db, @"
                            DELETE FROM ""AmazonProducts"" 
                            WHERE ""Asin"" = 'B0GR1YWWQ6' OR ""Title"" ILIKE '%D-Force Vitamin D3 60000 IU%';
                        ", "PurgeExpiredAmazonProducts", logger);

                        logger.LogInformation("✓ PostgreSQL tables verified successfully.");
                    }
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "❌ PostgreSQL table creation verification failed.");
                }

                // Verify and create tables for SQLite if provider matches
                try
                {
                    if (db.Database.IsSqlite())
                    {
                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS EnrichedArticles (
                                Url TEXT PRIMARY KEY,
                                Headline TEXT NOT NULL,
                                Summary TEXT NOT NULL,
                                Context TEXT NOT NULL,
                                SocialMediaHook TEXT NOT NULL,
                                Verified INTEGER NOT NULL,
                                EnrichedAt TEXT NOT NULL,
                                FullContent TEXT NULL
                            );
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS FacebookPageSettings (
                                PageId TEXT PRIMARY KEY,
                                PageName TEXT NOT NULL,
                                AccessToken TEXT NOT NULL,
                                IsActive INTEGER NOT NULL,
                                LastPostTime TEXT,
                                AssignedCategories TEXT NOT NULL DEFAULT '*',
                                KeywordFilters TEXT NOT NULL DEFAULT '',
                                MaxPostsPerDay INTEGER NOT NULL DEFAULT 10,
                                MinIntervalMinutes INTEGER NOT NULL DEFAULT 30,
                                IsLongLivedToken INTEGER NOT NULL DEFAULT 0,
                                TokenExpiresAtUtc TEXT NULL,
                                LastError TEXT NULL
                            );
                        ");

                        var fbSqliteCols = new[]
                        {
                            "ALTER TABLE FacebookPageSettings ADD COLUMN AssignedCategories TEXT NOT NULL DEFAULT '*';",
                            "ALTER TABLE FacebookPageSettings ADD COLUMN KeywordFilters TEXT NOT NULL DEFAULT '';",
                            "ALTER TABLE FacebookPageSettings ADD COLUMN MaxPostsPerDay INTEGER NOT NULL DEFAULT 10;",
                            "ALTER TABLE FacebookPageSettings ADD COLUMN MinIntervalMinutes INTEGER NOT NULL DEFAULT 30;",
                            "ALTER TABLE FacebookPageSettings ADD COLUMN IsLongLivedToken INTEGER NOT NULL DEFAULT 0;",
                            "ALTER TABLE FacebookPageSettings ADD COLUMN TokenExpiresAtUtc TEXT NULL;",
                            "ALTER TABLE FacebookPageSettings ADD COLUMN LastError TEXT NULL;"
                        };
                        foreach (var sql in fbSqliteCols)
                        {
                            try { db.Database.ExecuteSqlRaw(sql); } catch { /* column already exists */ }
                        }

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS FacebookPostLogs (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                PageId TEXT NOT NULL,
                                PageName TEXT NOT NULL,
                                Category TEXT NOT NULL,
                                ArticleTitle TEXT NOT NULL,
                                ArticleUrl TEXT NOT NULL,
                                SharedLink TEXT NOT NULL,
                                FacebookPostId TEXT NULL,
                                Status TEXT NOT NULL,
                                ErrorMessage TEXT NULL,
                                PostedAtUtc TEXT NOT NULL
                            );
                            CREATE INDEX IF NOT EXISTS IX_FacebookPostLogs_PageId_PostedAtUtc ON FacebookPostLogs (PageId, PostedAtUtc);
                            CREATE INDEX IF NOT EXISTS IX_FacebookPostLogs_PageId_ArticleUrl ON FacebookPostLogs (PageId, ArticleUrl);
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS InstagramAccountSettings (
                                IgUserId TEXT PRIMARY KEY,
                                Username TEXT NOT NULL,
                                Name TEXT NOT NULL,
                                ProfilePictureUrl TEXT NULL,
                                LinkedPageId TEXT NOT NULL,
                                IsActive INTEGER NOT NULL DEFAULT 0,
                                AssignedCategories TEXT NOT NULL DEFAULT '*',
                                KeywordFilters TEXT NOT NULL DEFAULT '',
                                MaxPostsPerDay INTEGER NOT NULL DEFAULT 6,
                                MinIntervalMinutes INTEGER NOT NULL DEFAULT 60,
                                LastPostTime TEXT NULL,
                                LastError TEXT NULL
                            );
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS InstagramPostLogs (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                IgUserId TEXT NOT NULL,
                                Username TEXT NOT NULL,
                                Category TEXT NOT NULL,
                                ArticleTitle TEXT NOT NULL,
                                ArticleUrl TEXT NOT NULL,
                                ImageUrl TEXT NOT NULL,
                                SharedLink TEXT NOT NULL,
                                ContainerId TEXT NULL,
                                InstagramMediaId TEXT NULL,
                                Status TEXT NOT NULL,
                                RetryCount INTEGER NOT NULL DEFAULT 0,
                                ErrorMessage TEXT NULL,
                                PostedAtUtc TEXT NOT NULL
                            );
                            CREATE INDEX IF NOT EXISTS IX_InstagramPostLogs_IgUserId_PostedAtUtc ON InstagramPostLogs (IgUserId, PostedAtUtc);
                            CREATE INDEX IF NOT EXISTS IX_InstagramPostLogs_IgUserId_ArticleUrl ON InstagramPostLogs (IgUserId, ArticleUrl);
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS Polls (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                Question TEXT NOT NULL,
                                Description TEXT NOT NULL,
                                CreatedAt TEXT NOT NULL
                            );
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS PollOptions (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                PollId INTEGER NOT NULL,
                                OptionText TEXT NOT NULL,
                                Votes INTEGER NOT NULL DEFAULT 0,
                                IsCorrect INTEGER NOT NULL DEFAULT 0,
                                FOREIGN KEY (PollId) REFERENCES Polls(Id) ON DELETE CASCADE
                            );
                        ");

                        try
                        {
                            db.Database.ExecuteSqlRaw("ALTER TABLE PollOptions ADD COLUMN IsCorrect INTEGER NOT NULL DEFAULT 0;");
                        }
                        catch { /* Column already exists */ }

                        try
                        {
                            db.Database.ExecuteSqlRaw("ALTER TABLE Polls ADD COLUMN Category TEXT NOT NULL DEFAULT 'General';");
                        }
                        catch { /* Column already exists */ }

                        try
                        {
                            db.Database.ExecuteSqlRaw("ALTER TABLE Polls ADD COLUMN Subcategory TEXT NOT NULL DEFAULT 'General';");
                        }
                        catch { /* Column already exists */ }

                        userDb.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS PollSubmissions (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                Name TEXT NOT NULL,
                                Email TEXT NOT NULL,
                                Percentage REAL NOT NULL,
                                Status TEXT NOT NULL,
                                SubmittedAt TEXT NOT NULL
                            );
                        ");

                        userDb.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS QuizSubmissions (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                Name TEXT NOT NULL,
                                Email TEXT NOT NULL,
                                Score INTEGER NOT NULL,
                                Coins INTEGER NOT NULL,
                                Percentage REAL NOT NULL,
                                Status TEXT NOT NULL,
                                SubmittedAt TEXT NOT NULL
                            );
                        ");

                        userDb.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS NewsletterSubscribers (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                Email TEXT NOT NULL UNIQUE,
                                Name TEXT NULL,
                                SubscriptionType TEXT NOT NULL,
                                SubscribedAt TEXT NOT NULL,
                                IsVerified INTEGER NOT NULL DEFAULT 0,
                                VerificationToken TEXT NULL
                            );
                        ");

                        try
                        {
                            userDb.Database.ExecuteSqlRaw("ALTER TABLE NewsletterSubscribers ADD COLUMN IsVerified INTEGER NOT NULL DEFAULT 0;");
                        }
                        catch { /* Column already exists */ }

                        try
                        {
                            userDb.Database.ExecuteSqlRaw("ALTER TABLE NewsletterSubscribers ADD COLUMN VerificationToken TEXT;");
                        }
                        catch { /* Column already exists */ }

                        userDb.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS Scores (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                Username TEXT NOT NULL,
                                Points INTEGER NOT NULL,
                                CompletionTimeMs INTEGER NULL,
                                CreatedAt TEXT NOT NULL
                            );
                        ");

                        try
                        {
                            userDb.Database.ExecuteSqlRaw("ALTER TABLE Scores ADD COLUMN CompletionTimeMs INTEGER NULL;");
                        }
                        catch { /* Column already exists */ }

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS JobPostings (
                                Slug TEXT PRIMARY KEY,
                                CompanyName TEXT NOT NULL,
                                Title TEXT NOT NULL,
                                Description TEXT NOT NULL,
                                Remote INTEGER NOT NULL,
                                Url TEXT NOT NULL,
                                Tags TEXT NULL,
                                JobTypes TEXT NULL,
                                Location TEXT NOT NULL,
                                CreatedAt INTEGER NOT NULL,
                                IsLocal INTEGER NOT NULL DEFAULT 0
                            );
                        ");

                        db.Database.ExecuteSqlRaw("CREATE INDEX IF NOT EXISTS IX_NewsArticles_PublishedAt ON NewsArticles (PublishedAt);");
                        db.Database.ExecuteSqlRaw("CREATE INDEX IF NOT EXISTS IX_NewsArticles_CategoryId ON NewsArticles (CategoryId);");
                        db.Database.ExecuteSqlRaw("CREATE INDEX IF NOT EXISTS IX_NewsArticles_Url ON NewsArticles (Url);");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS AmazonProducts (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                Asin TEXT NOT NULL,
                                Title TEXT NOT NULL,
                                Description TEXT NOT NULL,
                                ImageUrl TEXT NOT NULL,
                                Price REAL NOT NULL,
                                OriginalPrice REAL NOT NULL,
                                Rating REAL NOT NULL,
                                ReviewCount INTEGER NOT NULL,
                                Category TEXT NOT NULL,
                                ProductUrl TEXT NOT NULL,
                                IsActive INTEGER NOT NULL DEFAULT 1,
                                DateAdded TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                LastUpdated TEXT NOT NULL
                            );
                        ");

                        try { db.Database.ExecuteSqlRaw("ALTER TABLE AmazonProducts ADD COLUMN IsActive INTEGER NOT NULL DEFAULT 1;"); } catch {}
                        try { db.Database.ExecuteSqlRaw("ALTER TABLE AmazonProducts ADD COLUMN DateAdded TEXT NULL;"); } catch {}
                        try { db.Database.ExecuteSqlRaw("ALTER TABLE AmazonProducts ADD COLUMN LastSyncedAt TEXT NULL;"); } catch {}
                        try { db.Database.ExecuteSqlRaw("ALTER TABLE AmazonProducts ADD COLUMN IsFallback INTEGER NOT NULL DEFAULT 0;"); } catch {}
                        try { db.Database.ExecuteSqlRaw("UPDATE AmazonProducts SET DateAdded = CURRENT_TIMESTAMP WHERE DateAdded IS NULL;"); } catch {}
                        try { db.Database.ExecuteSqlRaw("UPDATE AmazonProducts SET LastUpdated = CURRENT_TIMESTAMP WHERE LastUpdated IS NULL;"); } catch {}
                        try { db.Database.ExecuteSqlRaw("CREATE INDEX IF NOT EXISTS idx_amazonproducts_asin ON AmazonProducts (Asin);"); } catch {}
                        try { db.Database.ExecuteSqlRaw("CREATE INDEX IF NOT EXISTS idx_amazonproducts_active_id ON AmazonProducts (IsActive, Id DESC);"); } catch {}
                        try { db.Database.ExecuteSqlRaw("CREATE INDEX IF NOT EXISTS idx_amazonproducts_category ON AmazonProducts (Category);"); } catch {}
                        try { db.Database.ExecuteSqlRaw("CREATE INDEX IF NOT EXISTS idx_amazonproducts_price ON AmazonProducts (Price);"); } catch {}

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS SeoKeywords (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                Category TEXT NOT NULL,
                                [Primary] TEXT NOT NULL,
                                Longtail TEXT NOT NULL,
                                Trending TEXT NOT NULL,
                                MetaDesc TEXT NOT NULL,
                                Date TEXT NOT NULL,
                                CreatedAt TEXT NOT NULL
                            );
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS CabDrivers (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                Name TEXT NOT NULL,
                                VehicleType TEXT NOT NULL,
                                VehicleNumber TEXT NOT NULL,
                                Latitude REAL NOT NULL,
                                Longitude REAL NOT NULL,
                                IsAvailable INTEGER NOT NULL DEFAULT 1,
                                Rating REAL NOT NULL DEFAULT 4.5
                            );
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS RideBookings (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                UserEmail TEXT NOT NULL,
                                PickupLocation TEXT NOT NULL,
                                Destination TEXT NOT NULL,
                                VehicleType TEXT NOT NULL,
                                Price REAL NOT NULL,
                                Status TEXT NOT NULL,
                                CreatedAt TEXT NOT NULL,
                                ETA INTEGER NOT NULL,
                                MatchedDriverId INTEGER NULL,
                                DriverName TEXT NULL,
                                VehicleNumber TEXT NULL
                            );
                        ");

                        // PlayGames Tables
                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS PlayGamesPlayers (
                                Id TEXT PRIMARY KEY,
                                GoogleUserId TEXT NOT NULL,
                                DisplayName TEXT NOT NULL,
                                Email TEXT NOT NULL,
                                AvatarUrl TEXT NOT NULL,
                                Level INTEGER NOT NULL,
                                XpPoints INTEGER NOT NULL,
                                CreatedAt TEXT NOT NULL,
                                LastLoginAt TEXT NOT NULL
                            );
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS PlayGamesLeaderboards (
                                Id TEXT PRIMARY KEY,
                                Title TEXT NOT NULL,
                                GameCategory TEXT NOT NULL,
                                IconUrl TEXT NOT NULL,
                                SortOrder TEXT NOT NULL
                            );
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS PlayGamesScores (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                LeaderboardId TEXT NOT NULL,
                                PlayerId TEXT NOT NULL,
                                PlayerName TEXT NOT NULL,
                                AvatarUrl TEXT NOT NULL,
                                ScoreValue INTEGER NOT NULL,
                                FormattedValue TEXT NOT NULL,
                                SubmittedAt TEXT NOT NULL
                            );
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS PlayGamesAchievements (
                                Id TEXT PRIMARY KEY,
                                Title TEXT NOT NULL,
                                Description TEXT NOT NULL,
                                IconUrl TEXT NOT NULL,
                                UnlockedIconUrl TEXT NOT NULL,
                                Rarity TEXT NOT NULL,
                                TotalSteps INTEGER NOT NULL,
                                XpReward INTEGER NOT NULL
                            );
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS PlayGamesPlayerAchievements (
                                Id INTEGER PRIMARY KEY AUTOINCREMENT,
                                PlayerId TEXT NOT NULL,
                                AchievementId TEXT NOT NULL,
                                CurrentSteps INTEGER NOT NULL,
                                IsUnlocked INTEGER NOT NULL,
                                UnlockedAt TEXT NULL
                            );
                        ");

                        db.Database.ExecuteSqlRaw(@"
                            CREATE TABLE IF NOT EXISTS PlayGamesSavedGames (
                                Id TEXT PRIMARY KEY,
                                PlayerId TEXT NOT NULL,
                                SaveName TEXT NOT NULL,
                                GameId TEXT NOT NULL,
                                DataJson TEXT NOT NULL,
                                CoverImageUrl TEXT NOT NULL,
                                LastModifiedAt TEXT NOT NULL
                            );
                        ");
                    }
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "❌ SQLite table creation verification failed.");
                }

                // Run general schema additions (FullContent)
                try
                {
                    if (db.Database.IsSqlite())
                    {
                        db.Database.ExecuteSqlRaw("ALTER TABLE EnrichedArticles ADD COLUMN FullContent TEXT NULL;");
                        logger.LogInformation("✓ SQLite EnrichedArticles table FullContent column verified.");
                    }
                    else if (db.Database.ProviderName != null && db.Database.ProviderName.Contains("PostgreSQL"))
                    {
                        db.Database.ExecuteSqlRaw(@"ALTER TABLE ""EnrichedArticles"" ADD COLUMN IF NOT EXISTS ""FullContent"" TEXT NULL;");
                        logger.LogInformation("✓ PostgreSQL EnrichedArticles table FullContent column verified.");
                    }
                    else // SQL Server
                    {
                        db.Database.ExecuteSqlRaw(@"
                            IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID(N'[dbo].[EnrichedArticles]') AND name = 'FullContent') 
                            ALTER TABLE [dbo].[EnrichedArticles] ADD [FullContent] NVARCHAR(MAX) NULL;");
                        logger.LogInformation("✓ SQL Server EnrichedArticles table FullContent column verified.");
                    }
                }
                catch (Exception ex)
                {
                    logger.LogWarning($"⚠️ Non-critical schema alteration check: {ex.Message}");
                }

                // Idempotent SEO Archive & Rolling Lifecycle columns/indexes on EnrichedArticles
                if (db.Database.ProviderName != null && db.Database.ProviderName.Contains("PostgreSQL"))
                {
                    SafeExecuteSql(db, @"ALTER TABLE ""EnrichedArticles"" ADD COLUMN IF NOT EXISTS ""Slug"" TEXT NULL;", "EnrichedArticles.Slug", logger);
                    SafeExecuteSql(db, @"ALTER TABLE ""EnrichedArticles"" ADD COLUMN IF NOT EXISTS ""Category"" TEXT NULL;", "EnrichedArticles.Category", logger);
                    SafeExecuteSql(db, @"ALTER TABLE ""EnrichedArticles"" ADD COLUMN IF NOT EXISTS ""PublishedAt"" TIMESTAMP WITH TIME ZONE NULL;", "EnrichedArticles.PublishedAt", logger);
                    SafeExecuteSql(db, @"ALTER TABLE ""EnrichedArticles"" ADD COLUMN IF NOT EXISTS ""ViewCount"" INTEGER NOT NULL DEFAULT 0;", "EnrichedArticles.ViewCount", logger);
                    SafeExecuteSql(db, @"ALTER TABLE ""EnrichedArticles"" ADD COLUMN IF NOT EXISTS ""LastViewedAtUtc"" TIMESTAMP WITH TIME ZONE NULL;", "EnrichedArticles.LastViewedAtUtc", logger);
                    SafeExecuteSql(db, @"ALTER TABLE ""EnrichedArticles"" ADD COLUMN IF NOT EXISTS ""RetentionTier"" TEXT NOT NULL DEFAULT 'hot';", "EnrichedArticles.RetentionTier", logger);
                    SafeExecuteSql(db, @"ALTER TABLE ""EnrichedArticles"" ADD COLUMN IF NOT EXISTS ""IsPinnedEvergreen"" BOOLEAN NOT NULL DEFAULT FALSE;", "EnrichedArticles.IsPinnedEvergreen", logger);
                    SafeExecuteSql(db, @"ALTER TABLE ""EnrichedArticles"" ADD COLUMN IF NOT EXISTS ""FullContentCompactedAtUtc"" TIMESTAMP WITH TIME ZONE NULL;", "EnrichedArticles.FullContentCompactedAtUtc", logger);
                    SafeExecuteSql(db, @"ALTER TABLE ""EnrichedArticles"" ADD COLUMN IF NOT EXISTS ""ExpiresAtUtc"" TIMESTAMP WITH TIME ZONE NULL;", "EnrichedArticles.ExpiresAtUtc", logger);
                    SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS ""IX_EnrichedArticles_Slug"" ON ""EnrichedArticles"" (""Slug"");", "IX_EnrichedArticles_Slug", logger);
                    SafeExecuteSql(db, @"CREATE INDEX IF NOT EXISTS ""IX_EnrichedArticles_RetentionTier_EnrichedAt"" ON ""EnrichedArticles"" (""RetentionTier"", ""EnrichedAt"");", "IX_EnrichedArticles_RetentionTier_EnrichedAt", logger);
                }
                else if (db.Database.IsSqlite())
                {
                    var sqliteCols = new[]
                    {
                        "ALTER TABLE EnrichedArticles ADD COLUMN Slug TEXT NULL;",
                        "ALTER TABLE EnrichedArticles ADD COLUMN Category TEXT NULL;",
                        "ALTER TABLE EnrichedArticles ADD COLUMN PublishedAt TEXT NULL;",
                        "ALTER TABLE EnrichedArticles ADD COLUMN ViewCount INTEGER NOT NULL DEFAULT 0;",
                        "ALTER TABLE EnrichedArticles ADD COLUMN LastViewedAtUtc TEXT NULL;",
                        "ALTER TABLE EnrichedArticles ADD COLUMN RetentionTier TEXT NOT NULL DEFAULT 'hot';",
                        "ALTER TABLE EnrichedArticles ADD COLUMN IsPinnedEvergreen INTEGER NOT NULL DEFAULT 0;",
                        "ALTER TABLE EnrichedArticles ADD COLUMN FullContentCompactedAtUtc TEXT NULL;",
                        "ALTER TABLE EnrichedArticles ADD COLUMN ExpiresAtUtc TEXT NULL;"
                    };
                    foreach (var sql in sqliteCols)
                    {
                        try { db.Database.ExecuteSqlRaw(sql); } catch { /* column already exists */ }
                    }
                    try { db.Database.ExecuteSqlRaw("CREATE INDEX IF NOT EXISTS IX_EnrichedArticles_Slug ON EnrichedArticles (Slug);"); } catch { }
                    try { db.Database.ExecuteSqlRaw("CREATE INDEX IF NOT EXISTS IX_EnrichedArticles_RetentionTier_EnrichedAt ON EnrichedArticles (RetentionTier, EnrichedAt);"); } catch { }
                }

                // Seed Default Categories
                var requiredCategories = new[] { "Discover", "Sports", "Money", "Weather", "Shopping", "Services", "Gaming", "Cartoons", "Politics", "Technology", "Business", "Science-Health", "Lifestyle", "Education", "Entertainment", "Food", "Travel", "Local-News", "Opinion", "Trending" };
                foreach (var catName in requiredCategories)
                {
                    if (!db.Categories.Any(c => c.Name.ToLower() == catName.ToLower()))
                    {
                        db.Categories.Add(new Category { Name = catName });
                    }
                }
                db.SaveChanges();

                // Seed Default Cab Drivers
                if (!db.CabDrivers.Any())
                {
                    db.CabDrivers.AddRange(new[]
                    {
                        new CabDriver { Name = "Ramesh Kumar", VehicleType = "Bike", VehicleNumber = "DL-3C-AB-1234", Latitude = 28.6139, Longitude = 77.2090, IsAvailable = true, Rating = 4.8 },
                        new CabDriver { Name = "Amit Singh", VehicleType = "Auto", VehicleNumber = "HR-26-XY-5678", Latitude = 28.6250, Longitude = 77.2150, IsAvailable = true, Rating = 4.6 },
                        new CabDriver { Name = "Sanjay Dutt", VehicleType = "Sedan", VehicleNumber = "UP-16-CD-9012", Latitude = 28.6100, Longitude = 77.2300, IsAvailable = true, Rating = 4.7 },
                        new CabDriver { Name = "Vikram Aditya", VehicleType = "Premium", VehicleNumber = "DL-1C-ZZ-0007", Latitude = 28.5900, Longitude = 77.2000, IsAvailable = true, Rating = 4.9 },
                        new CabDriver { Name = "Priya Sharma", VehicleType = "Bike", VehicleNumber = "MH-02-AA-1111", Latitude = 28.6012, Longitude = 77.2250, IsAvailable = true, Rating = 4.9 },
                        new CabDriver { Name = "Rahul Mehta", VehicleType = "Sedan", VehicleNumber = "KA-03-BB-2222", Latitude = 28.6300, Longitude = 77.1950, IsAvailable = true, Rating = 4.5 }
                    });
                    db.SaveChanges();
                }

                // Seed Default Polls
                if (db.Polls.Count() < 10 || !db.PollOptions.Any(o => o.IsCorrect))
                {
                    if (db.Polls.Any())
                    {
                        try
                        {
                            db.Polls.RemoveRange(db.Polls);
                            db.SaveChanges();
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"⚠️ Could not clear old polls: {ex.Message}");
                        }
                    }

                    var polls = new List<Poll>
                    {
                        new Poll
                        {
                            Question = "How will Artificial Intelligence impact your career in the next 5 years?",
                            Description = "A poll tracking general public sentiment regarding automated systems and career displacement/enhancement.",
                            CreatedAt = DateTime.UtcNow.AddDays(-9),
                            Options = new List<PollOption>
                            {
                                new PollOption { OptionText = "Very Positively", Votes = 245, IsCorrect = true },
                                new PollOption { OptionText = "Somewhat Positively", Votes = 312, IsCorrect = false },
                                new PollOption { OptionText = "Neutral / No Impact", Votes = 98, IsCorrect = false },
                                new PollOption { OptionText = "Negatively / Risk of Layoff", Votes = 156, IsCorrect = false }
                            }
                        },
                        new Poll
                        {
                            Question = "What is your primary source of daily technology news?",
                            Description = "Identifying news distribution preference among modern readers.",
                            CreatedAt = DateTime.UtcNow.AddDays(-8),
                            Options = new List<PollOption>
                            {
                                new PollOption { OptionText = "Social Media Platforms (Twitter, Reddit)", Votes = 189, IsCorrect = false },
                                new PollOption { OptionText = "Dedicated News Sites (WorldNewzs, BBC)", Votes = 224, IsCorrect = true },
                                new PollOption { OptionText = "Email Newsletters", Votes = 87, IsCorrect = false },
                                new PollOption { OptionText = "Video Tech Creators", Votes = 143, IsCorrect = false }
                            }
                        },
                        new Poll
                        {
                            Question = "Which cricket format do you prefer watching the most?",
                            Description = "Sports preference tracking for regional news targeting.",
                            CreatedAt = DateTime.UtcNow.AddDays(-7),
                            Options = new List<PollOption>
                            {
                                new PollOption { OptionText = "Test Cricket (Traditional)", Votes = 112, IsCorrect = false },
                                new PollOption { OptionText = "One Day Internationals (ODI)", Votes = 95, IsCorrect = false },
                                new PollOption { OptionText = "T20 Internationals", Votes = 342, IsCorrect = true },
                                new PollOption { OptionText = "IPL / Domestic Franchise Leagues", Votes = 489, IsCorrect = false }
                            }
                        },
                        new Poll
                        {
                            Question = "What is the most critical factor for successful remote team collaboration?",
                            Description = "Corporate and industry development survey on workplace methods.",
                            CreatedAt = DateTime.UtcNow.AddDays(-6),
                            Options = new List<PollOption>
                            {
                                new PollOption { OptionText = "Clear Communication Protocols", Votes = 190, IsCorrect = true },
                                new PollOption { OptionText = "Robust Project Management Tools", Votes = 120, IsCorrect = false },
                                new PollOption { OptionText = "Flexible Working Hours", Votes = 75, IsCorrect = false },
                                new PollOption { OptionText = "Regular Virtual Meetings", Votes = 60, IsCorrect = false }
                            }
                        },
                        new Poll
                        {
                            Question = "Which renewable energy source has the highest potential for global adoption?",
                            Description = "Environmental and science survey tracking sustainable energy preference.",
                            CreatedAt = DateTime.UtcNow.AddDays(-5),
                            Options = new List<PollOption>
                            {
                                new PollOption { OptionText = "Solar Power", Votes = 420, IsCorrect = true },
                                new PollOption { OptionText = "Wind Energy", Votes = 280, IsCorrect = false },
                                new PollOption { OptionText = "Hydroelectric Energy", Votes = 150, IsCorrect = false },
                                new PollOption { OptionText = "Geothermal Energy", Votes = 85, IsCorrect = false }
                            }
                        },
                        new Poll
                        {
                            Question = "What is the best way to improve cybersecurity awareness in an organization?",
                            Description = "Assessing IT security posture and training effectiveness in businesses.",
                            CreatedAt = DateTime.UtcNow.AddDays(-4),
                            Options = new List<PollOption>
                            {
                                new PollOption { OptionText = "Regular Training and Simulations", Votes = 310, IsCorrect = true },
                                new PollOption { OptionText = "Strict IT Security Policies", Votes = 145, IsCorrect = false },
                                new PollOption { OptionText = "Advanced Threat Detection Systems", Votes = 98, IsCorrect = false },
                                new PollOption { OptionText = "Encrypted Communication Tools", Votes = 55, IsCorrect = false }
                            }
                        },
                        new Poll
                        {
                            Question = "Which platform do you prefer for professional networking?",
                            Description = "Career navigation and digital networking preference research.",
                            CreatedAt = DateTime.UtcNow.AddDays(-3),
                            Options = new List<PollOption>
                            {
                                new PollOption { OptionText = "LinkedIn", Votes = 520, IsCorrect = true },
                                new PollOption { OptionText = "GitHub", Votes = 160, IsCorrect = false },
                                new PollOption { OptionText = "Twitter/X", Votes = 110, IsCorrect = false },
                                new PollOption { OptionText = "Dedicated Slack Communities", Votes = 95, IsCorrect = false }
                            }
                        },
                        new Poll
                        {
                            Question = "What is the primary benefit of deploying applications to the cloud?",
                            Description = "Tracking software engineering infrastructure trends.",
                            CreatedAt = DateTime.UtcNow.AddDays(-2),
                            Options = new List<PollOption>
                            {
                                new PollOption { OptionText = "Scalability and Flexibility", Votes = 340, IsCorrect = true },
                                new PollOption { OptionText = "Reduced Maintenance Costs", Votes = 210, IsCorrect = false },
                                new PollOption { OptionText = "Enhanced Built-in Security", Votes = 125, IsCorrect = false },
                                new PollOption { OptionText = "Simplified Version Control", Votes = 45, IsCorrect = false }
                            }
                        },
                        new Poll
                        {
                            Question = "Which programming paradigm do you use most frequently?",
                            Description = "Assessing developer preferences and methodology.",
                            CreatedAt = DateTime.UtcNow.AddDays(-1),
                            Options = new List<PollOption>
                            {
                                new PollOption { OptionText = "Object-Oriented Programming", Votes = 450, IsCorrect = true },
                                new PollOption { OptionText = "Functional Programming", Votes = 180, IsCorrect = false },
                                new PollOption { OptionText = "Procedural Programming", Votes = 65, IsCorrect = false },
                                new PollOption { OptionText = "Event-Driven Programming", Votes = 135, IsCorrect = false }
                            }
                        },
                        new Poll
                        {
                            Question = "What is the main advantage of Agile project management over Waterfall?",
                            Description = "Software project lifecycle management preference survey.",
                            CreatedAt = DateTime.UtcNow,
                            Options = new List<PollOption>
                            {
                                new PollOption { OptionText = "Adaptability to Changing Requirements", Votes = 380, IsCorrect = true },
                                new PollOption { OptionText = "Predictable Project Timelines", Votes = 95, IsCorrect = false },
                                new PollOption { OptionText = "Fixed Budget Constraints", Votes = 60, IsCorrect = false },
                                new PollOption { OptionText = "Comprehensive Initial Documentation", Votes = 45, IsCorrect = false }
                            }
                        }
                    };
                    db.Polls.AddRange(polls);
                    db.SaveChanges();
                    Console.WriteLine("✓ Seeded 10 default polls to database with correct answers");
                }

                // Seed Default Ads
                if (!db.Ads.Any())
                {
                    db.Ads.AddRange(
                        new Ad
                        {
                            AdType = "responsive",
                            Placement = "between-articles",
                            Script = "<ins class=\"adsbygoogle\" style=\"display:block\" data-ad-client=\"ca-pub-7547748414764075\" data-ad-slot=\"7829102931\" data-ad-format=\"auto\" data-ad-full-width-responsive=\"true\"></ins>"
                        },
                        new Ad
                        {
                            AdType = "responsive",
                            Placement = "sidebar",
                            Script = "<ins class=\"adsbygoogle\" style=\"display:block\" data-ad-client=\"ca-pub-7547748414764075\" data-ad-slot=\"1829302910\" data-ad-format=\"auto\" data-ad-full-width-responsive=\"true\"></ins>"
                        }
                    );
                    db.SaveChanges();
                    Console.WriteLine("✓ Seeded default AdSense slots to database");
                }
            }
        }

        private static void SafeExecuteSql(DbContext db, string sql, string tableName, ILogger logger)
        {
            try
            {
                db.Database.ExecuteSqlRaw(sql);
                logger.LogInformation($"✓ Verified/created table/schema: {tableName}");
            }
            catch (Exception ex)
            {
                logger.LogWarning($"⚠️ Non-critical verification failed for table {tableName}: {ex.Message}");
            }
        }
    }
}
