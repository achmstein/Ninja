namespace Ninja.Tenant.API.Model;

/// <summary>
/// The business this stack runs for: its name, its look and which parts of
/// the platform it has switched on. One row per stack (<see cref="SingletonId"/>);
/// a new tenant is a new stack, not a new row (ninja-plan.md D2). The logo
/// itself lives on disk (<see cref="Services.TenantBrandStore"/>); the row
/// only remembers whether there is one and when it last changed.
/// </summary>
public class Tenant
{
    public const int SingletonId = 1;

    public int Id { get; set; } = SingletonId;

    public LocalizedText Name { get; set; } = new();

    /// <summary>The brand color as "#rrggbb"; the surfaces derive their palettes from it. Null keeps the platform's neutral look.</summary>
    public string? PrimaryColor { get; set; }

    /// <summary>
    /// Where customers open the menu ("https://app.example.com"): the printed
    /// QR codes and the share links point here. Set by provisioning; null
    /// until then, and the surfaces fall back to their own origin.
    /// </summary>
    public string? CustomerUrl { get; set; }

    /// <summary>
    /// The uploaded images by slot (<see cref="TenantImageSlots"/>): the square
    /// mark and the wordmarks per language and scheme. A slot that is absent
    /// falls back on the surfaces (dark → light, Arabic → English); the icons
    /// are always cut from <see cref="TenantImageSlots.Logo"/>.
    /// </summary>
    public Dictionary<string, TenantImage> Images { get; set; } = new();

    /// <summary>
    /// The image each slot held before its last replacement or removal, kept
    /// so either can be taken back. One back per slot.
    /// </summary>
    public Dictionary<string, TenantImage> PreviousImages { get; set; } = new();

    /// <summary>
    /// The name, colour and theme as they were before the last save that
    /// changed any of them (JSON), so a look that turned out wrong is put back.
    /// </summary>
    public string? PreviousLook { get; set; }

    public bool HasLogo => Images.ContainsKey(TenantImageSlots.Logo);

    public TenantImage? Image(string slot) => Images.GetValueOrDefault(slot);

    /// <summary>The customer app's look beyond the primary color; every field optional, the platform's default when null.</summary>
    public TenantTheme Theme { get; set; } = new();

    /// <summary>ISO 3166-1 alpha-2, the business's country.</summary>
    public string Country { get; set; } = "EG";

    /// <summary>ISO 4217, what every price is shown in.</summary>
    public string Currency { get; set; } = "EGP";

    /// <summary>IANA zone, the business's clock (the services read it from their own configuration; this is what the surfaces see).</summary>
    public string TimeZone { get; set; } = "Africa/Cairo";

    /// <summary>"ar" or "en": what the customer app opens in. A one-language business's is that language.</summary>
    public string DefaultLanguage { get; set; } = "ar";

    /// <summary>Which languages the business writes its own text in: "both", "ar" or "en" (<see cref="Ninja.ContentLanguages"/>).</summary>
    public string ContentLanguages { get; set; } = Ninja.ContentLanguages.Both;

    /// <summary>
    /// Which Arabic the apps speak: "standard" (Modern Standard Arabic) or
    /// "egyptian". Null reads as Egyptian for an Egyptian business and Standard
    /// anywhere else — what the tenant was made with before it was a choice.
    /// </summary>
    public string? ArabicStyle { get; set; }

    public string EffectiveArabicStyle => ArabicStyle ?? (Country == "EG" ? "egyptian" : "standard");

    /// <summary>
    /// What kind of place it is — "coffee_shop", "restaurant", "cloud_kitchen",
    /// "game_station" or "other" — chosen when the business was created and
    /// changeable from the control plane. It picked the starting switches and
    /// the kitchen's first station; after that the surfaces read it, and a
    /// cloud kitchen's apps leave out the tables it does not have.
    /// </summary>
    public string? BusinessType { get; set; }

    /// <summary>
    /// How the till's sale pad shows the items, one of <see cref="TillItemStyles"/>:
    /// "photos", a tile with the item's picture (what every till showed before
    /// it was a choice), or "compact", a text tile, so a restaurant with a long
    /// menu sees many more items at once. The owner picks it in admin.
    /// </summary>
    public string TillItems { get; set; } = TillItemStyles.Photos;

    /// <summary>
    /// What the customer's menu does with an item that is off or sold out:
    /// off (the default), it stays on the menu, greyed and marked unavailable,
    /// so a guest sees it exists; on, it is left off the menu until it is back.
    /// The till and the back office always show every item. The owner picks it in admin.
    /// </summary>
    public bool HideSoldOutItems { get; set; }

    /// <summary>Reservations: customers book a place ahead or hold it on the way, with or without a clock. Off for a business that only seats people.</summary>
    public bool ReservationsEnabled { get; set; } = true;

    /// <summary>Time billing: a tariff on a place, the clock, the cost line on the bill (PlayStation rooms, pool tables).</summary>
    public bool TimeBillingEnabled { get; set; } = true;

    /// <summary>Points on purchases (Loyalty).</summary>
    public bool LoyaltyEnabled { get; set; } = true;

    /// <summary>Customer tabs (Accounts): pay later, top up ahead.</summary>
    public bool TabsEnabled { get; set; } = true;

    public bool InventoryEnabled { get; set; } = true;

    public bool FinanceEnabled { get; set; } = true;

    public bool PayrollEnabled { get; set; } = true;

    /// <summary>The kitchen display and the "sent to kitchen" step on the till.</summary>
    public bool KdsEnabled { get; set; } = true;

    /// <summary>
    /// Guests pay or split the bill online through the business's own payment
    /// account. Off until the owner turns it on: it is no use before the
    /// business's payment keys are in.
    /// </summary>
    public bool OnlinePaymentsEnabled { get; set; }

    /// <summary>
    /// The business's own delivery: ordering to a door, the till's phone
    /// orders, the riders. On once bought; each branch still needs its place
    /// on the map and an area before it delivers.
    /// </summary>
    public bool DeliveryEnabled { get; set; } = true;

    /// <summary>
    /// Customers pay online for a delivery or an order they collect, in the app,
    /// before the business sees it. Off until the owner turns it on; it rides on
    /// <see cref="OnlinePaymentsEnabled"/>, so it is off whenever that is.
    /// </summary>
    public bool PayAheadEnabled { get; set; }

    /// <summary>
    /// Ninja AI: every AI helper in the back office and the owner's own
    /// assistant (MCP). On once bought; the owner may switch it off.
    /// </summary>
    public bool AiEnabled { get; set; } = true;

    /// <summary>
    /// The call-centre till: staff given every branch take the phone orders
    /// for the whole business, and branch tills stop offering to send an order
    /// to another branch. On once bought; off on a stack nobody has told
    /// (the dev host), so a branch till there still offers the nearer branch.
    /// </summary>
    public bool CallCentreEnabled { get; set; }

    /// <summary>
    /// What the business's plan allows, set by the control plane: an owner may
    /// switch an entitled module off, never an unentitled one on. All on by
    /// default, so a stack nobody has told otherwise (the dev host, a stack
    /// stamped before plans) keeps every switch usable.
    /// </summary>
    public bool ReservationsEntitled { get; set; } = true;

    public bool TimeBillingEntitled { get; set; } = true;

    public bool LoyaltyEntitled { get; set; } = true;

    public bool TabsEntitled { get; set; } = true;

    public bool InventoryEntitled { get; set; } = true;

    public bool FinanceEntitled { get; set; } = true;

    public bool PayrollEntitled { get; set; } = true;

    public bool KdsEntitled { get; set; } = true;

    public bool OnlinePaymentsEntitled { get; set; } = true;

    public bool DeliveryEntitled { get; set; } = true;

    public bool AiEntitled { get; set; } = true;

    public bool CallCentreEntitled { get; set; } = true;

    public TenantFeatures Features => new(ReservationsEnabled, TimeBillingEnabled, LoyaltyEnabled, TabsEnabled, InventoryEnabled, FinanceEnabled, PayrollEnabled, KdsEnabled, OnlinePaymentsEnabled, DeliveryEnabled, PayAheadEnabled, AiEnabled, CallCentreEnabled);

    public TenantFeatures Entitlements => new(ReservationsEntitled, TimeBillingEntitled, LoyaltyEntitled, TabsEntitled, InventoryEntitled, FinanceEntitled, PayrollEntitled, KdsEntitled, OnlinePaymentsEntitled, DeliveryEntitled, PayAhead: OnlinePaymentsEntitled, Ai: AiEntitled, CallCentre: CallCentreEntitled);

    /// <summary>The switches as the owner asked for them, clamped to what the plan allows.</summary>
    public void ApplyFeatures(TenantFeatures requested)
    {
        var f = requested.Clamp(Entitlements);
        ReservationsEnabled = f.Reservations;
        TimeBillingEnabled = f.TimeBilling;
        LoyaltyEnabled = f.Loyalty;
        TabsEnabled = f.Tabs;
        InventoryEnabled = f.Inventory;
        FinanceEnabled = f.Finance;
        PayrollEnabled = f.Payroll;
        KdsEnabled = f.Kds;
        OnlinePaymentsEnabled = f.OnlinePayments;
        DeliveryEnabled = f.Delivery;
        PayAheadEnabled = f.PayAhead;
        AiEnabled = f.Ai;
        CallCentreEnabled = f.CallCentre;
    }

    /// <summary>
    /// The switches the owner sent, each left as it is when it is not sent: an
    /// admin older than a switch never turns it off by not knowing it. Then
    /// clamped to what the plan allows.
    /// </summary>
    public void ApplyFeatures(FeatureSwitches? requested)
    {
        if (requested is null) return;
        var now = Features;
        ApplyFeatures(new TenantFeatures(
            requested.Reservations ?? now.Reservations,
            requested.TimeBilling ?? now.TimeBilling,
            requested.Loyalty ?? now.Loyalty,
            requested.Tabs ?? now.Tabs,
            requested.Inventory ?? now.Inventory,
            requested.Finance ?? now.Finance,
            requested.Payroll ?? now.Payroll,
            requested.Kds ?? now.Kds,
            requested.OnlinePayments ?? now.OnlinePayments,
            requested.Delivery ?? now.Delivery,
            requested.PayAhead ?? now.PayAhead,
            requested.Ai ?? now.Ai,
            requested.CallCentre ?? now.CallCentre));
    }

    /// <summary>What the plan allows from now on; whatever was switched on beyond it goes off.</summary>
    public void ApplyEntitlements(TenantFeatures entitled)
    {
        // Delivery starts on the moment it is bought (the branches still each
        // need an area before anyone orders to a door); other modules wait for
        // the owner, as they always have
        if (!DeliveryEntitled && entitled.Delivery) DeliveryEnabled = true;
        // So does Ninja AI: bought, its helpers show at once
        if (!AiEntitled && entitled.Ai) AiEnabled = true;
        // And the call centre: bought, the hotline takes the calls from then on
        if (!CallCentreEntitled && entitled.CallCentre) CallCentreEnabled = true;

        ReservationsEntitled = entitled.Reservations;
        TimeBillingEntitled = entitled.TimeBilling;
        LoyaltyEntitled = entitled.Loyalty;
        TabsEntitled = entitled.Tabs;
        InventoryEntitled = entitled.Inventory;
        FinanceEntitled = entitled.Finance;
        PayrollEntitled = entitled.Payroll;
        KdsEntitled = entitled.Kds;
        OnlinePaymentsEntitled = entitled.OnlinePayments;
        DeliveryEntitled = entitled.Delivery;
        AiEntitled = entitled.Ai;
        CallCentreEntitled = entitled.CallCentre;
        ApplyFeatures(Features);
    }

    /// <summary>How the owner's AI assistant (always "Ninja") speaks: its tone, manner and language, and the business's own notes for it.</summary>
    public AssistantSettings Assistant { get; set; } = new();

    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    /// <summary>Changes whenever anything a surface renders changes; the surfaces put it on every brand URL.</summary>
    public long Version => UpdatedAt.UtcTicks;
}

/// <summary>
/// The seeds of the customer app's design, not a stylesheet: a handful of
/// colours, a corner radius and a font per script, from which every surface
/// derives its light and dark tokens the same way (text on a fill by
/// contrast, the dark scheme lifted from the light one). Colors are
/// "#rrggbb". Null means the platform's default for that seed.
/// </summary>
public class TenantTheme
{
    public static readonly string[] Radii = ["none", "sm", "md", "lg", "xl"];

    /// <summary>How tall the customer app's header is, and with it the wordmark: a wide, thin wordmark reads at "sm"; a chunky one needs "lg".</summary>
    public static readonly string[] HeaderSizes = ["sm", "md", "lg"];

    /// <summary>
    /// Latin families the surfaces know how to load, in the pickers' order
    /// (the web apps' lib/brand-fonts.ts and the customer app's
    /// brand_fonts.dart carry the same list, with each family's weights).
    /// </summary>
    public static readonly string[] LatinFonts =
    [
        "Geist", "Inter", "Satoshi", "General Sans", "Figtree", "Onest", "Plus Jakarta Sans",
        "Manrope", "DM Sans", "Fraunces", "Instrument Serif", "Playfair Display",
    ];

    /// <summary>Arabic families, likewise.</summary>
    public static readonly string[] ArabicFonts =
    [
        "IBM Plex Sans Arabic", "Readex Pro", "Alexandria", "Noto Sans Arabic", "Noto Kufi Arabic",
        "Cairo", "Tajawal", "Almarai",
    ];

    /// <summary>
    /// A stored family when the list still has it; one the catalog dropped
    /// reads as null, the default, like any seed the surfaces cannot draw.
    /// </summary>
    public static string? KnownFont(string? value, string[] allowed)
        => value is not null && allowed.Contains(value) ? value : null;

    /// <summary>Highlights, chips and hovers.</summary>
    public string? Accent { get; set; }

    /// <summary>The page behind everything, light scheme; its hue tints every neutral in both schemes.</summary>
    public string? Surface { get; set; }

    /// <summary>One of <see cref="Radii"/>.</summary>
    public string? Radius { get; set; }

    /// <summary>One of <see cref="HeaderSizes"/>; null is "sm".</summary>
    public string? HeaderSize { get; set; }

    public static readonly string[] Slabs = ["brand", "neutral"];

    /// <summary>
    /// The dock, the tray and the dark cards: "brand" (null) a deep shade of
    /// the brand colour, "neutral" near-black whatever the brand colour is.
    /// </summary>
    public string? Slab { get; set; }

    /// <summary>One of <see cref="LatinFonts"/>.</summary>
    public string? FontLatin { get; set; }

    /// <summary>One of <see cref="ArabicFonts"/>.</summary>
    public string? FontArabic { get; set; }

    /// <summary>What the dark scheme must use instead of what is derived; null derives everything.</summary>
    public TenantThemeDark? Dark { get; set; }

    public static readonly string[] Modes = ["light", "dark"];

    /// <summary>
    /// Light or dark for someone who has not chosen: every app starts in it
    /// until the person picks their own. Null follows the device.
    /// </summary>
    public string? Mode { get; set; }

    /// <summary>
    /// The looks the customer apps know how to wear: each dresses the same
    /// screens differently (how an item, the categories and the header are
    /// laid out, the buttons, the surfaces, the spacing). The business's own
    /// seeds win over a style's defaults. "ninja" is the platform's
    /// signature style, listed first; the control plane brands a new business
    /// with it when it provisions the stack.
    /// </summary>
    public static readonly string[] Styles = ["ninja", "classic", "minimal", "bold", "cozy", "night"];

    /// <summary>One of <see cref="Styles"/>; null is "classic", the look every business had before styles.</summary>
    public string? Style { get; set; }

    /// <summary>Parts the business dresses its own way instead of as the style does; null keeps the style's choice for all.</summary>
    public TenantLayout? Layout { get; set; }
}

/// <summary>
/// One choice per part of the customer app; a null part is the style's.
/// The allowed values are fixed lists, as the surfaces draw only these.
/// </summary>
public class TenantLayout
{
    public static readonly string[] MenuItems = ["row", "card", "compact", "hero", "deck", "tiles"];
    public static readonly string[] CategoryStyles = ["chips", "tabs", "rail"];
    public static readonly string[] Headers = ["left", "center", "banner"];
    public static readonly string[] ButtonStyles = ["pill", "rounded", "square"];
    public static readonly string[] Surfaces = ["flat", "outlined", "shadow"];
    public static readonly string[] Densities = ["airy", "comfortable", "compact"];
    public static readonly string[] PlaceStyles = ["cards", "list", "grid"];

    /// <summary>How an item shows on the menu: a row with a thumbnail, a photo card, text only, or a wide photo.</summary>
    public string? MenuItem { get; set; }

    /// <summary>Chips that scroll, underlined tabs, or a side list on wide screens (chips on a phone).</summary>
    public string? Categories { get; set; }

    /// <summary>The brand at the start, centred, or over the cover image.</summary>
    public string? Header { get; set; }

    public string? Buttons { get; set; }

    public string? Surface { get; set; }

    public string? Density { get; set; }

    /// <summary>How the Book tab shows the places: a big card each (null), a slim row each, or two small tiles a row.</summary>
    public string? Places { get; set; }

    public bool IsEmpty => (MenuItem ?? Categories ?? Header ?? Buttons ?? Surface ?? Density ?? Places) is null;
}

/// <summary>
/// The owner's AI assistant as the owner wants it: the assistant (the MCP
/// server in the stack) reads these each time a chat app connects and
/// writes its brief from them. Null is the platform's default for each.
/// </summary>
public class AssistantSettings
{
    public static readonly string[] Tones = ["brief", "detailed"];
    public static readonly string[] Manners = ["friendly", "formal"];
    /// <summary>"match" answers in whatever the owner writes in.</summary>
    public static readonly string[] Languages = ["match", "en", "ar-eg", "ar"];

    public const int MaxNotes = 1000;

    /// <summary>One of <see cref="Tones"/>; null is brief.</summary>
    public string? Tone { get; set; }

    /// <summary>One of <see cref="Manners"/>; null is friendly.</summary>
    public string? Manner { get; set; }

    /// <summary>One of <see cref="Languages"/>; null is match.</summary>
    public string? Language { get; set; }

    /// <summary>The business's own notes for it ("we call the terrace tables T1–T4", "flag any discount over 20%").</summary>
    public string? Notes { get; set; }
}

/// <summary>The dark scheme's own seeds, for a brand whose lifted colours do not suit it.</summary>
public class TenantThemeDark
{
    public string? Primary { get; set; }

    public string? Accent { get; set; }

    /// <summary>The dark page, kept dark.</summary>
    public string? Surface { get; set; }
}

/// <summary>
/// The switches an owner asks for, any of them left out: one not sent stays as
/// it is (<see cref="Tenant.ApplyFeatures(FeatureSwitches?)"/>).
/// </summary>
public record FeatureSwitches(
    bool? Reservations = null, bool? TimeBilling = null, bool? Loyalty = null, bool? Tabs = null, bool? Inventory = null,
    bool? Finance = null, bool? Payroll = null, bool? Kds = null, bool? OnlinePayments = null, bool? Delivery = null, bool? PayAhead = null, bool? Ai = null, bool? CallCentre = null);

/// <summary>The switches, as the surfaces read them and as the plan allows them.</summary>
/// <param name="OnlinePayments">Last and defaulted: a caller older than online payments does not send it, and it stays off.</param>
/// <param name="Delivery">Last and defaulted: a caller older than delivery does not send it, and it stays off.</param>
/// <param name="PayAhead">Customers pay online for a delivery or an order they collect, before the business sees it; on only with <paramref name="OnlinePayments"/>.</param>
/// <param name="Ai">Ninja AI. Last and defaulted: a control plane older than it does not send it, and it stays off.</param>
/// <param name="CallCentre">The call-centre till. Last and defaulted: a control plane older than it does not send it, and it stays off.</param>
public record TenantFeatures(bool Reservations, bool TimeBilling, bool Loyalty, bool Tabs, bool Inventory, bool Finance, bool Payroll, bool Kds, bool OnlinePayments = false, bool Delivery = false, bool PayAhead = false, bool Ai = false, bool CallCentre = false)
{
    /// <summary>On only where both this and <paramref name="entitled"/> are.</summary>
    public TenantFeatures Clamp(TenantFeatures entitled) => new(
        Reservations && entitled.Reservations, TimeBilling && entitled.TimeBilling, Loyalty && entitled.Loyalty, Tabs && entitled.Tabs,
        Inventory && entitled.Inventory, Finance && entitled.Finance, Payroll && entitled.Payroll, Kds && entitled.Kds,
        OnlinePayments && entitled.OnlinePayments, Delivery && entitled.Delivery,
        // Paying ahead is a way of paying online: off with it
        PayAhead && OnlinePayments && entitled.OnlinePayments,
        Ai && entitled.Ai,
        CallCentre && entitled.CallCentre);
}

/// <summary>How the till's sale pad shows the items (<see cref="Tenant.TillItems"/>).</summary>
public static class TillItemStyles
{
    /// <summary>A tile with the item's picture: the default.</summary>
    public const string Photos = "photos";

    /// <summary>A text tile, no picture, many more to a row: for a long menu.</summary>
    public const string Compact = "compact";

    public static readonly string[] All = [Photos, Compact];

    /// <summary>The style as sent, trimmed and lower-cased; null when it is not one of <see cref="All"/>.</summary>
    public static string? Normalize(string value)
    {
        var v = value.Trim().ToLowerInvariant();
        return All.Contains(v) ? v : null;
    }
}

/// <summary>One uploaded image: when it last changed (ticks, the cache key of its URL) and its size after trimming, so a surface can reserve the box.</summary>
public sealed class TenantImage
{
    public long Version { get; set; }

    public int Width { get; set; }

    public int Height { get; set; }
}

/// <summary>
/// The images a brand is made of. The mark is square and language-neutral;
/// a wordmark is the wide lockup with the name, one per language, each with
/// an optional dark-scheme version.
/// </summary>
public static class TenantImageSlots
{
    public const string Logo = "logo";
    public const string LogoDark = "logo-dark";
    public const string WordmarkEn = "wordmark-en";
    public const string WordmarkEnDark = "wordmark-en-dark";
    public const string WordmarkAr = "wordmark-ar";
    public const string WordmarkArDark = "wordmark-ar-dark";

    /// <summary>A wide photo behind the header of the styles that have a banner, around 1600×600.</summary>
    public const string Cover = "cover";

    public static readonly string[] All = [Logo, LogoDark, WordmarkEn, WordmarkEnDark, WordmarkAr, WordmarkArDark, Cover];

    /// <summary>Photos rather than drawings: kept as JPEG, never trimmed.</summary>
    public static bool IsPhoto(string slot) => slot == Cover;

    public static bool IsKnown(string slot) => Array.IndexOf(All, slot) >= 0;

    /// <summary>The square marks, as opposed to the wide wordmarks.</summary>
    public static bool IsMark(string slot) => slot.StartsWith(Logo, StringComparison.Ordinal);
}
