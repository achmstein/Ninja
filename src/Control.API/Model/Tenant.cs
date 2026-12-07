namespace Ninja.Control.API.Model;

public enum TenantKind
{
    /// <summary>A prospect's instance: expires, then is stopped and later destroyed.</summary>
    Demo = 0,
    /// <summary>A paying business.</summary>
    Customer = 1,
}

public enum TenantStatus
{
    Requested = 0,
    Provisioning = 1,
    Running = 2,
    Stopped = 3,
    Failed = 4,
    Destroying = 5,
    Destroyed = 6,
    /// <summary>The stack is being re-stamped and restarted (secure, rotate, upgrade); back to Running or Failed within minutes.</summary>
    Upgrading = 7,
    /// <summary>Stopped for non-payment; comes back with a payment or a resume, never a plain start.</summary>
    Suspended = 8,
    /// <summary>Its stack is being moved to another node: down for minutes, then back as it was (<see cref="Tenant.StatusBeforeMove"/>) on the new node, or on the old one if the move is undone.</summary>
    Moving = 9,
}

/// <summary>Where the business stands with its subscription; the stack's own status is separate (a PastDue business keeps running until its grace is over).</summary>
public enum SubscriptionStatus
{
    /// <summary>A demo.</summary>
    Trialing = 0,
    Active = 1,
    /// <summary>Past its paid period, inside the grace days.</summary>
    PastDue = 2,
    /// <summary>Grace over, or suspended by hand: the stack is stopped.</summary>
    Suspended = 3,
    Cancelled = 4,
}

/// <summary>
/// What the stack's empty databases are planted with (the services read it
/// as <c>Seed__Profile</c>). A demo gets the sample business so it looks alive;
/// a customer starts empty and fills the menu from the admin app.
/// </summary>
public enum TenantSeed
{
    None = 0,
    Sample = 1,
}

/// <summary>What the business pays for; the names are the platform's, the prices are not in the code.</summary>
public enum TenantPlan
{
    Free = 0,
    Starter = 1,
    Pro = 2,
}

/// <summary>The locale defaults a tenant starts with: tenant one's, so Chillax is unchanged.</summary>
public static class TenantLocale
{
    public const string DefaultCountry = "EG";
    public const string DefaultCurrency = "EGP";
    public const string DefaultTimeZone = "Africa/Cairo";
    public const string DefaultLanguage = "ar";

    public static readonly string[] Languages = ["ar", "en"];
}

/// <summary>
/// One business on the platform: a full stack of its own under one compose
/// project, its own databases on the shared Postgres, its own realm, its own
/// RabbitMQ vhost. The slug names all of them and every host the business gets.
/// </summary>
public class Tenant
{
    public Guid Id { get; set; } = Guid.NewGuid();

    /// <summary>Lower-case letters, digits and single dashes, 3–24 characters; the compose project is ninja-{slug}.</summary>
    public string Slug { get; set; } = "";

    /// <summary>The business's name in English; null for a business that goes by its Arabic name only.</summary>
    public string? NameEn { get; set; }

    /// <summary>The business's name in Arabic; null for a business that goes by its English name only. One of the two is always there.</summary>
    public string? NameAr { get; set; }

    /// <summary>The name in the given language, else the other one, else the slug.</summary>
    public string NameIn(bool arabic) => (arabic ? NameAr ?? NameEn : NameEn ?? NameAr) ?? Slug;

    /// <summary>The name for the platform's own lists, mail and logs: English first.</summary>
    public string DisplayName => NameIn(arabic: false);

    public TenantKind Kind { get; set; }

    public TenantStatus Status { get; set; } = TenantStatus.Requested;

    /// <summary>The node its stack runs on; the box the control plane runs on for every tenant from before there were nodes.</summary>
    public int NodeId { get; set; } = Node.HomeId;

    /// <summary>The node it is being moved to, while a move runs; none otherwise.</summary>
    public int? MovingToNodeId { get; set; }

    /// <summary>Running or Stopped, as it was when its move began: what it goes back to on either node.</summary>
    public TenantStatus? StatusBeforeMove { get; set; }

    /// <summary>The same tenant as seen on another node: what a step on a move's target is done to.</summary>
    public Tenant On(int nodeId)
    {
        var copy = (Tenant)MemberwiseClone();
        copy.NodeId = nodeId;
        return copy;
    }

    /// <summary>Chosen at creation (demos default to the sample business); the stack reads it once, on its first boot.</summary>
    public TenantSeed Seed { get; set; }

    /// <summary>ISO 3166-1 alpha-2; decides the phone pattern of the realm and the defaults below.</summary>
    public string Country { get; set; } = TenantLocale.DefaultCountry;

    /// <summary>ISO 4217; what every price is shown in.</summary>
    public string Currency { get; set; } = TenantLocale.DefaultCurrency;

    /// <summary>IANA zone; the business's business day and its offers' hours.</summary>
    public string TimeZone { get; set; } = TenantLocale.DefaultTimeZone;

    /// <summary>"ar" or "en": what the customer app opens in.</summary>
    public string DefaultLanguage { get; set; } = TenantLocale.DefaultLanguage;

    /// <summary>The brand color seeded into the stack; the owner can change it there.</summary>
    public string? PrimaryColor { get; set; }

    /// <summary>What kind of place it is: it picks the switches the stack starts with.</summary>
    public Platform.BusinessType BusinessType { get; set; } = Platform.BusinessType.Other;

    /// <summary>"standard" or "egyptian": which Arabic the business's apps speak.</summary>
    public string ArabicStyle { get; set; } = "standard";

    /// <summary>"both", "ar" or "en": which languages the business writes its menu, places and stock in (<see cref="Ninja.ContentLanguages"/>).</summary>
    public string ContentLanguages { get; set; } = Ninja.ContentLanguages.Both;

    /// <summary>"light" or "dark" for someone who has not chosen; null follows the device.</summary>
    public string? DefaultTheme { get; set; }

    /// <summary>The dock's colour seeded into the stack: "neutral" black; null a deep shade of the brand colour. Its buttons keep the brand colour either way.</summary>
    public string? Slab { get; set; }

    /// <summary>Whether its customers may sign in with Google and Apple (the platform's apps, through the hub realm). A new business starts without them: the phone number is the customer, Google and Apple only shortcuts to it.</summary>
    public bool SocialSignIn { get; set; }

    /// <summary>
    /// Whether the business uses Google Maps (address search, Google's map in its apps) with the platform's keys.
    /// Off unless turned on, since its calls are billed to Ninja; off, or with no keys on the platform, its apps
    /// keep the free map and a pasted or typed address.
    /// </summary>
    public bool GoogleMaps { get; set; }

    /// <summary>
    /// The business's own customer app, when it bought one: its bundle ID on iOS and its package on
    /// Android ("net.ninjapp.lucaffe"), the same for both. Apple signs a native sign-in's token for the
    /// app that asked, so the business's realm takes its Apple sign-ins through a provider of its own
    /// for this id ("apple-app"); the platform's shared build keeps the shared one. Null: no app of its own.
    /// </summary>
    public string? AppId { get; set; }

    /// <summary>The Apple team the business's own app is published under ("ABCDE12345"): its Universal Links name the app by it.</summary>
    public string? AppleTeamId { get; set; }

    /// <summary>
    /// The SHA-256 fingerprints of the certificates the business's own app is signed with on Android
    /// (Play's app signing key, and the upload key for a build installed outside the store), as
    /// AA:BB:… comma-separated: its App Links are only taken for an app signed with one of them.
    /// </summary>
    public string? AndroidCertFingerprints { get; set; }

    /// <summary>A business's own customer host ("menu.example.com") once its DNS points here; null means {slug}.{platform domain}.</summary>
    public string? CustomerDomain { get; set; }

    public string OwnerEmail { get; set; } = "";

    /// <summary>The business's record on the platform: who to call, where it is, what it pays, what was agreed.</summary>
    public string? ContactName { get; set; }

    public string? Phone { get; set; }

    public string? Address { get; set; }

    public TenantPlan Plan { get; set; }

    /// <summary>Modules bought on top of the plan (Platform.PlanCatalog says what each plan includes and what may be added).</summary>
    public Platform.Module[] Addons { get; set; } = [];

    public SubscriptionStatus Subscription { get; set; } = SubscriptionStatus.Active;

    /// <summary>Customers: the day the last recorded payment covers; null means nobody is counting yet.</summary>
    public DateTimeOffset? PaidThrough { get; set; }

    /// <summary>Days past PaidThrough before the stack is suspended; null takes the platform's default.</summary>
    public int? GraceDays { get; set; }

    public DateTimeOffset? SuspendedAt { get; set; }

    /// <summary>When the owner was told the subscription is past due; cleared by a payment.</summary>
    public DateTimeOffset? PastDueNotifiedAt { get; set; }

    public List<Payment> Payments { get; set; } = [];

    public string? Notes { get; set; }

    /// <summary>
    /// The business's chain at Talabat, as Talabat's onboarding gives it; null while
    /// it is not on Talabat. The relay only ever sends the business's menu and
    /// availability to this chain, whatever the stack asks.
    /// </summary>
    public string? TalabatChainCode { get; set; }

    /// <summary>Talabat's market for the business (its "global entity", e.g. TB_EG); null reads it from the country.</summary>
    public string? TalabatGlobalEntityId { get; set; }

    /// <summary>A scratch tenant the restore drill stamps and destroys: nobody is mailed about it and the demo sweep leaves it alone.</summary>
    public bool IsDrill { get; set; }

    /// <summary>The first owner's temporary password; cleared once the owner has signed in and changed it (not tracked yet).</summary>
    public string? OwnerInitialPassword { get; set; }

    /// <summary>Secrets the stack was stamped with; kept so re-provisioning and the control calls keep working.</summary>
    public string IdentitySecret { get; set; } = "";

    public string ControlSecret { get; set; } = "";

    /// <summary>The realm's assistant-api client secret: the owner's MCP server exchanges chat-app tokens with it. Filled by the credentials step for stacks stamped before there was one.</summary>
    public string AssistantSecret { get; set; } = "";

    /// <summary>
    /// The key Sales encrypts the business's payment provider secrets with. It
    /// lives here and in the stack's .env, never in the business's database, so a
    /// backup of that database holds the provider keys only as ciphertext.
    /// Filled by the credentials step for stacks stamped before there was one.
    /// </summary>
    public string PaymentsKey { get; set; } = "";

    /// <summary>
    /// The stack's own database role and broker user passwords ({slug}_app on
    /// both). Null while the stack still runs on the shared credentials it was
    /// stamped with before there were any of its own; the credentials step
    /// fills them on the next provision, secure or upgrade.
    /// </summary>
    public string? DbPassword { get; set; }

    public string? BrokerPassword { get; set; }

    public bool HasOwnCredentials => DbPassword is not null && BrokerPassword is not null;

    /// <summary>The image tag the stack runs; upgrade moves it.</summary>
    public string ImageTag { get; set; } = "latest";

    /// <summary>The tag the stack ran before the last upgrade: what a rollback goes back to. Null until the first upgrade on this build.</summary>
    public string? PreviousImageTag { get; set; }

    /// <summary>The backup taken (or reused) right before the last upgrade: what to restore if a rollback has to cross a migration.</summary>
    public string? UpgradeBackupId { get; set; }

    /// <summary>"{slug}/{backupId}" while a stamp is to load another tenant's backup into this one; cleared once it has.</summary>
    public string? RestoreFrom { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    /// <summary>Demos only: when the stack is stopped; destroyed a week later.</summary>
    public DateTimeOffset? ExpiresAt { get; set; }

    public DateTimeOffset? ProvisionedAt { get; set; }

    /// <summary>When the owner's welcome mail went out (once per tenant; resent by hand from the control app).</summary>
    public DateTimeOffset? WelcomeSentAt { get; set; }

    /// <summary>Demos: when the owner was told the demo is about to stop, and when that it is about to be deleted; cleared by an extension.</summary>
    public DateTimeOffset? ExpiryWarnedAt { get; set; }

    public DateTimeOffset? DestroyWarnedAt { get; set; }

    public string? LastError { get; set; }

    public List<ProvisioningStep> Steps { get; set; } = [];
}

public enum StepStatus
{
    Pending = 0,
    Running = 1,
    Done = 2,
    Failed = 3,
    Skipped = 4,
}

/// <summary>One step of one provisioning (or destroy) run, so the control app can show where a tenant is and what went wrong.</summary>
public class ProvisioningStep
{
    public long Id { get; set; }

    public Guid TenantId { get; set; }

    /// <summary>The run these steps belong to; a retry starts a new run.</summary>
    public Guid RunId { get; set; }

    public string Name { get; set; } = "";

    public StepStatus Status { get; set; }

    public DateTimeOffset StartedAt { get; set; } = DateTimeOffset.UtcNow;

    public DateTimeOffset? FinishedAt { get; set; }

    /// <summary>What the step printed, or the error.</summary>
    public string? Output { get; set; }
}
