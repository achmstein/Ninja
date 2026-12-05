using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Options;
using Ninja.AI;
using Ninja.Catalog.API.Assist;
using Ninja.Control.API.Apis;
using Ninja.Control.API.Model;
using Ninja.Control.API.Platform;
using Ninja.Control.API.Platform.Nodes;
using Ninja.ServiceDefaults;

namespace Ninja.Control.API.Extensions;

public static class Extensions
{
    public static void AddApplicationServices(this IHostApplicationBuilder builder)
    {
        var dryRun = builder.Configuration.GetValue<bool>($"{PlatformOptions.Section}:DryRun");
        var isBuild = builder.Environment.IsBuild();

        // The tenants' secrets at rest: under the key from .env, or in the clear on a dry run (which has no real secrets)
        var encryptionKey = builder.Configuration[$"{PlatformOptions.Section}:EncryptionKey"];
        var secrets = string.IsNullOrWhiteSpace(encryptionKey) ? SecretProtector.None : SecretProtector.FromBase64(encryptionKey);
        builder.Services.AddSingleton(secrets);

        builder.AddNpgsqlDbContext<ControlContext>("controldb", configureDbContextOptions: options =>
        {
            options.UseNpgsql(builder => builder.MigrationsAssembly(typeof(ControlContext).Assembly.FullName));
            options.UseSecretProtector(secrets);
        });
        // The AI settings start from the Gemini key the platform's .env held before they were the panel's to set
        builder.Services.AddMigration<ControlContext>((context, services) => AiSeed.FromConfigurationAsync(context, services.GetRequiredService<IOptions<PlatformOptions>>().Value));

        builder.Services.AddOptions<PlatformOptions>()
            .Bind(builder.Configuration.GetSection(PlatformOptions.Section))
            .Validate(o => o.ServiceMemoryMb >= 128 && o.GatewayMemoryMb >= 64, "A service needs at least 128 MB and the gateway 64 MB")
            .Validate(o => o.StackFootprintMb <= o.StackLimitMb, "StackFootprintMb is more than the per-container caps add up to")
            // The build boots the app to write its OpenAPI document with no configuration at all
            .Validate(o => isBuild || o.DryRun || !string.IsNullOrWhiteSpace(o.EncryptionKey), "Platform:EncryptionKey is required (openssl rand -base64 32); the tenants' secrets are encrypted under it")
            .ValidateOnStart();

        // Kinds and statuses travel as their names, not their numbers
        builder.Services.ConfigureHttpJsonOptions(options => options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

        // No cookie jar: the impersonation call's Set-Cookie headers are read off the response and handed to a browser.
        // No standard resilience on these two: it retries PUTs that are not idempotent (a realm, a brand image) and its
        // circuit breaker trips while a stack is still coming up; the provisioner does its own waiting.
#pragma warning disable EXTEXP0001 // RemoveAllResilienceHandlers is marked experimental; the alternative is to hand-roll the pipeline
        builder.Services.AddHttpClient("keycloak").ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { UseCookies = false }).RemoveAllResilienceHandlers();
        builder.Services.AddSingleton<ImpersonationTickets>();
        builder.Services.AddHttpClient("stack", client => client.Timeout = TimeSpan.FromSeconds(30)).RemoveAllResilienceHandlers();
        // Talabat's middleware: the business's stack retries a status change itself, so no retries here on top
        builder.Services.AddHttpClient(TalabatMiddleware.HttpClientName, client => client.Timeout = TimeSpan.FromSeconds(15)).RemoveAllResilienceHandlers();
#pragma warning restore EXTEXP0001
        builder.Services.AddSingleton<TalabatMiddleware>();

        // The AI: the gateway the businesses call and the panel's own menu reading, both routed by the roles the panel sets
        builder.Services.AddSingleton<AiRouter>();
        builder.Services.AddSingleton<AiUsageRecorder>();
        // The phone sign-in's codes by WhatsApp: the panel's settings, the sender and the count by business
        builder.Services.AddSingleton<WhatsAppStore>();
        builder.Services.AddSingleton<WhatsAppSender>();
        builder.Services.AddSingleton<PhoneCodeUsageRecorder>();
        builder.Services.AddSingleton<AiImages>();
        builder.Services.AddScoped<ItemPhotos>();
#pragma warning disable EXTEXP0001
        // A sign-in code waits on this answer: ten seconds, and no retry that could send it twice
        builder.Services.AddHttpClient(WhatsAppSender.ClientName, client => client.Timeout = TimeSpan.FromSeconds(10)).RemoveAllResilienceHandlers();
        // A model takes its time; no retries here on top of the stack's SDK's own
        builder.Services.AddHttpClient(ControlApi.AiProviderClient, client => client.Timeout = TimeSpan.FromSeconds(180)).RemoveAllResilienceHandlers();
        // The Google Maps tab's test: one call, as a stack would make it, never retried (each is billed)
        builder.Services.AddHttpClient(MapsSearchTest.ClientName, client => client.Timeout = TimeSpan.FromSeconds(20)).RemoveAllResilienceHandlers();
        // A business's own app: Firebase's management API, and the stores' APIs its keys are checked against
        builder.Services.AddHttpClient(FirebaseApps.ClientName, client => client.Timeout = TimeSpan.FromSeconds(30)).RemoveAllResilienceHandlers();
        builder.Services.AddHttpClient(ControlApi.StoreClient, client => client.Timeout = TimeSpan.FromSeconds(30)).RemoveAllResilienceHandlers();
        builder.Services.AddHttpClient(ControlApi.GoogleTokenInfoClient, client => client.Timeout = TimeSpan.FromSeconds(15));
        builder.Services.AddHttpClient(GitHubBuilds.ClientName, client => client.Timeout = TimeSpan.FromSeconds(30)).RemoveAllResilienceHandlers();
#pragma warning restore EXTEXP0001
        // A role is what the agents name: the fallback and the vision model are roles too
        builder.Configuration["AI:FallbackModel"] ??= AiRoles.Fallback;
        builder.Configuration["AI:VisionModel"] ??= AiRoles.Vision;
        builder.AddAIServices();
        if (!builder.Configuration.GetValue<bool>("AI:UseFake"))
            builder.Services.AddSingleton<IChatClient, RoutedChatClient>();
        builder.Services.AddSingleton<MenuScanner>();
        builder.Services.AddFakeAgentScript(MenuScanner.AgentKey, MenuScannerFake.Respond);
        builder.Services.AddFakeAgentScript(MenuScanner.OrdererKey, MenuScannerFake.RespondOrder);

        builder.Services.AddHttpContextAccessor();
        builder.Services.AddScoped<IAuditWriter, AuditWriter>();
        builder.Services.AddSingleton<ProvisioningQueue>();
        builder.Services.AddSingleton<WorkerHeartbeat>();
        builder.Services.AddSingleton<PlatformWarnings>();
        // The boxes tenants live on: the one the control plane runs on, until a second joins (docs/multi-server-plan.md)
        // Node 1's own settings are the platform's
        builder.Services.AddSingleton<IOptions<NodeSettings>, PlatformNodeSettings>();
        builder.Services.AddSingleton<LocalNodeClient>();
        builder.Services.AddSingleton<AgentConnections>();
        builder.Services.AddSingleton<NodeDirectory>();
        builder.Services.AddSingleton<INodes>(sp => sp.GetRequiredService<NodeDirectory>());
        builder.Services.AddHostedService<NodeDirectoryLoader>();
        builder.Services.AddSingleton<IPlacementPolicy, SpreadPlacement>();
        builder.Services.AddScoped<Placement>();
        builder.Services.AddScoped<IEdgeRouter, CaddyEdgeRouter>();
        builder.Services.AddScoped<Provisioner>();
        builder.Services.AddScoped<DemoData>();
        builder.Services.AddScoped<SubscriptionService>();
        builder.Services.AddSingleton<CapacityCache>();
        builder.Services.AddSingleton<UpdateCache>();
        builder.Services.AddHttpClient("registry", client => client.Timeout = TimeSpan.FromSeconds(20));
        builder.Services.AddSingleton<TenantOps>();
        builder.Services.AddSingleton<TenantMetricsCollector>();
        builder.Services.AddSingleton<BackupService>();
        builder.Services.AddSingleton<PlatformBackupService>();

        // Mail goes out only once a host is set; until then every mail is audited as skipped
        builder.Services.AddSingleton<MailStatus>();
        var mail = builder.Configuration.GetSection($"{PlatformOptions.Section}:Mail").Get<MailOptions>() ?? new();
        if (mail.Configured) builder.Services.AddSingleton<IMailer, SmtpMailer>();
        else builder.Services.AddSingleton<IMailer, NullMailer>();

        // The build boots the app once to write its OpenAPI document; there is no box, no database and no queue to serve then
        if (!builder.Environment.IsBuild())
        {
            // Recovery first (its StartAsync is awaited before the next service starts), then one worker per lane
            // The secrets first (a tenant read before this could write one back in the clear), then recovery, then the workers
            builder.Services.AddHostedService<SecretsMigrationService>();
            builder.Services.AddHostedService<JobRecoveryService>();
            builder.Services.AddHostedService<StampWorker>();
            builder.Services.AddHostedService<BackupWorker>();
            builder.Services.AddHostedService<AiWorker>();
            builder.Services.AddHostedService<MailSender>();
            builder.Services.AddHostedService<DemoExpiryService>();
            builder.Services.AddHostedService<SubscriptionSweepService>();
            builder.Services.AddHostedService<OwnerPasswordSweepService>();
            builder.Services.AddHostedService<CapacityMonitor>();
            builder.Services.AddHostedService<UpdateMonitor>();
            builder.Services.AddHostedService<NightlyBackupService>();
            builder.Services.AddHostedService<PlatformWatchdog>();
            if (builder.Configuration.GetValue<bool>($"{PlatformOptions.Section}:RestoreDrill:Enabled"))
                builder.Services.AddHostedService<RestoreDrillService>();
            // The platform's own databases stop accepting PUBLIC; a dry run has none
            if (!dryRun) builder.Services.AddHostedService<PlatformLockdownService>();
        }

        // The master admin's token, shared by the realm adapter and the operators
        builder.Services.AddSingleton<KeycloakAdminToken>();

        // The operators are the platform realm's own users: managed for real on a box, and in dev too, where
        // control-web signs in against a real realm even though stamping is a dry run; tests keep them in memory
        if (!dryRun || builder.Configuration.GetValue<bool>($"{PlatformOptions.Section}:LiveOperators"))
        {
            builder.Services.AddSingleton<IOperatorDirectory, KeycloakOperatorDirectory>();
            // The platform realm is never stamped: what its template gained since the import is put on at start
            builder.Services.AddSingleton<KeycloakRestAdmin>();
            if (!isBuild) builder.Services.AddHostedService<PlatformRealmService>();
        }
        else
        {
            builder.Services.AddSingleton<DryRunOperatorDirectory>();
            builder.Services.AddSingleton<IOperatorDirectory>(sp => sp.GetRequiredService<DryRunOperatorDirectory>());
        }

        if (dryRun)
        {
            // Dev and tests: every step runs and is recorded, nothing on the box is touched
            builder.Services.AddSingleton<RecordingShell>();
            builder.Services.AddSingleton<IShell>(sp => sp.GetRequiredService<RecordingShell>());
            builder.Services.AddSingleton<DryRunDatabaseAdmin>();
            builder.Services.AddSingleton<IDatabaseAdmin>(sp => sp.GetRequiredService<DryRunDatabaseAdmin>());
            builder.Services.AddSingleton<IBrokerAdmin, DryRunBrokerAdmin>();
            builder.Services.AddSingleton<DryRunKeycloakAdmin>();
            builder.Services.AddSingleton<IKeycloakAdmin>(sp => sp.GetRequiredService<DryRunKeycloakAdmin>());
            builder.Services.AddSingleton<DryRunStackProxy>();
            builder.Services.AddSingleton<IStackProxy>(sp => sp.GetRequiredService<DryRunStackProxy>());
            builder.Services.AddSingleton<ITenantStack, DryRunTenantStack>();
            builder.Services.AddSingleton<IHostCapacity, DryRunHostCapacity>();
            builder.Services.AddSingleton<IOffsiteStore, RecordingOffsiteStore>();
            builder.Services.AddSingleton<DryRunImageRegistry>();
            builder.Services.AddSingleton<IImageRegistry>(sp => sp.GetRequiredService<DryRunImageRegistry>());
        }
        else
        {
            builder.Services.AddSingleton<IShell, ProcessShell>();
            builder.Services.AddSingleton<IDatabaseAdmin, NpgsqlDatabaseAdmin>();
            builder.Services.AddSingleton<IBrokerAdmin, RabbitCtlBrokerAdmin>();
            builder.Services.AddSingleton<IKeycloakAdmin, KeycloakRestAdmin>();
            builder.Services.AddSingleton<IStackTokenProvider, KeycloakStackTokenProvider>();
            builder.Services.AddSingleton<IStackProxy, HttpStackProxy>();
            builder.Services.AddSingleton<ITenantStack, HttpTenantStack>();
            builder.Services.AddSingleton<IHostCapacity, ProcHostCapacity>();
            builder.Services.AddSingleton<IImageRegistry, OciImageRegistry>();
            // Off the box only once a bucket and keys are set; until then the UI says the backups stay here
            var offsite = builder.Configuration.GetSection($"{PlatformOptions.Section}:Offsite").Get<OffsiteOptions>() ?? new();
            if (offsite.Enabled) builder.Services.AddSingleton<IOffsiteStore, S3OffsiteStore>();
            else builder.Services.AddSingleton<IOffsiteStore, NoOffsiteStore>();
        }

        // /health says more than "the process is up": the lanes, the drive, the last platform backup and, on a real box, Keycloak
        var health = builder.Services.AddHealthChecks()
            .AddCheck<WorkerHealthCheck>("worker")
            .AddCheck<DiskHealthCheck>("disk")
            .AddCheck<PlatformBackupHealthCheck>("platform-backup");
        if (!dryRun) health.AddCheck<KeycloakHealthCheck>("keycloak");

        // The people who run the platform hold PlatformAdmin in the ninja realm
        builder.Services.AddAuthorizationBuilder()
            .AddPolicy("Platform", policy => policy.RequireRole("PlatformAdmin"))
            // The record a business's own app is built from: the people above, or the build itself (the app-builder
            // client's service account, set up by deploy-platform.yml), which may read that and nothing else
            .AddPolicy(AppBuildPolicy, policy => policy.RequireRole("PlatformAdmin", AppBuilderRole));

        // A token for the control API only: the ninja realm mints aud=control for control-web (the shared defaults leave the audience unchecked)
        var audience = builder.Configuration["Identity:Audience"];
        if (!string.IsNullOrWhiteSpace(audience))
        {
            builder.Services.PostConfigure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, o =>
            {
                o.TokenValidationParameters.ValidateAudience = true;
                o.TokenValidationParameters.ValidAudience = audience;
            });
        }

        // The two anonymous endpoints (the edge's certificate question, the sign-in-as-owner link) are metered per address;
        // everything else per signed-in admin, generously: a tab of the control app polls a handful of endpoints every few seconds
        builder.Services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(AnonymousRateLimit, http => RateLimitPartition.GetFixedWindowLimiter(
                http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
            // A request for a demo comes through the edge, so the visitor's address is the one the edge passes on
            options.AddPolicy(LeadRateLimit, http => RateLimitPartition.GetFixedWindowLimiter(
                http.Request.Headers["X-Forwarded-For"].ToString().Split(',')[0].Trim() is { Length: > 0 } forwarded ? forwarded : http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromMinutes(10), QueueLimit = 0 }));
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(http => RateLimitPartition.GetFixedWindowLimiter(
                http.User.Identity?.IsAuthenticated == true ? "user:" + (http.User.GetUserId() ?? "?") : "ip:" + (http.Connection.RemoteIpAddress?.ToString() ?? "unknown"),
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 600, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
        });
    }

    /// <summary>The policy the anonymous endpoints carry.</summary>
    public const string AnonymousRateLimit = "anonymous";

    /// <summary>The policy the site's demo request carries: a handful per visitor.</summary>
    public const string LeadRateLimit = "lead";

    /// <summary>Who may read the record a business's own app is built from.</summary>
    public const string AppBuildPolicy = "AppBuild";

    /// <summary>The ninja realm's role for the build's own client: reads that record, nothing else.</summary>
    public const string AppBuilderRole = "AppBuilder";
}

