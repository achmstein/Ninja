using System.Net;
using Ninja.Testing;

namespace Ninja.Tenant.FunctionalTests;

/// <summary>The service, once for the suite.</summary>
[TestClass]
public static class Suite
{
    public static ServiceUnderTest<Program> TenantApi { get; private set; } = null!;

    [AssemblyInitialize]
    public static async Task StartAsync(TestContext context)
    {
        await SharedServices.StartAsync();
        TenantApi = new ServiceUnderTest<Program>("tenantdb");
        _ = TenantApi.CreateClient();
    }

    [AssemblyCleanup]
    public static async Task StopAsync()
    {
        await TenantApi.DisposeAsync();
        await SharedServices.StopAsync();
    }
}

/// <summary>What the apps read off the wire; named here so a change in the API's shape fails a test.</summary>
public record TenantView(LocalizedView Name, string? PrimaryColor, string? CustomerUrl, FeaturesView Features, FeaturesView Entitlements, long Version, LocaleView? Locale = null);

public record LocaleView(string Country, string Currency, string TimeZone, string Language, string? ContentLanguages);
public record LocalizedView(string En, string? Ar);
public record FeaturesView(bool Reservations, bool TimeBilling, bool Loyalty, bool Tabs, bool Inventory, bool Finance, bool Payroll, bool Kds, bool OnlinePayments = false, bool Delivery = false)
{
    public static FeaturesView All => new(true, true, true, true, true, true, true, true, true, true);
}

/// <summary>
/// The brand every surface reads at boot, and the two things that decide
/// what a business may run: the plan, pushed by the control plane, and the
/// owner's own switches within it.
/// </summary>
[TestClass]
public sealed class TenantScenarios
{
    private const string Tenant = "/api/tenant";

    private static Caller Owner => Suite.TenantApi.As(Persona.Owner());
    private static Caller Control => Suite.TenantApi.As(Persona.ControlPlane());

    /// <summary>The business as it is now, with everything allowed again, so scenarios do not inherit each other's plan.</summary>
    private static async Task<TenantView> ResetAsync()
    {
        await Control.PutAsync<TenantView>($"{Tenant}/entitlements", FeaturesView.All);
        return await Owner.PutAsync<TenantView>(Tenant, Update(FeaturesView.All));
    }

    private static object Update(FeaturesView features, string name = "Chillax", string? color = "#112233")
        => new { name = new { en = name, ar = "تشيلاكس" }, primaryColor = color, customerUrl = (string?)null, features };

    private static object InLanguages(string contentLanguages, string language = "en", string? nameEn = null)
        => new
        {
            name = new { en = nameEn, ar = "تشيلاكس" },
            primaryColor = "#112233",
            customerUrl = (string?)null,
            features = FeaturesView.All,
            locale = new { country = "EG", currency = "EGP", timeZone = "Africa/Cairo", language, contentLanguages },
        };

    [TestMethod]
    public async Task A_business_that_writes_one_language_opens_its_apps_in_it()
    {
        await ResetAsync();
        try
        {
            var saved = await Owner.PutAsync<TenantView>(Tenant, InLanguages("ar", language: "en"));
            Assert.AreEqual("ar", saved.Locale!.ContentLanguages);
            Assert.AreEqual("ar", saved.Locale.Language, "an Arabic-only business's customers open the app in Arabic");
            Assert.IsNull(saved.Name.En, "and it needs no English name");

            var (status, detail) = await Owner.RefusedAsync(HttpMethod.Put, Tenant, InLanguages("fr"));
            Assert.AreEqual(HttpStatusCode.BadRequest, status);
            Assert.Contains("both, ar or en", detail);
        }
        finally
        {
            await Owner.PutAsync<TenantView>(Tenant, InLanguages("both", language: "ar", nameEn: "Chillax"));
        }
    }

    [TestMethod]
    public async Task A_stack_nobody_has_told_otherwise_serves_its_seed_brand_with_every_switch_usable()
    {
        await ResetAsync();
        var anyone = Suite.TenantApi.AsAnonymous();

        var brand = await anyone.GetAsync<TenantView>(Tenant);

        Assert.AreEqual(FeaturesView.All, brand.Entitlements, "a stack stamped before plans keeps every switch usable");
        Assert.IsTrue(brand.Version > 0, "the version is what the surfaces cache-bust on");
    }

    [TestMethod]
    public async Task The_owner_changes_the_brand_and_every_surface_sees_a_new_version()
    {
        await ResetAsync();
        var before = await Owner.GetAsync<TenantView>(Tenant);

        var saved = await Owner.PutAsync<TenantView>(Tenant, Update(FeaturesView.All, name: "Blue Café", color: "#1E90FF"));

        Assert.AreEqual("Blue Café", saved.Name.En);
        Assert.AreEqual("تشيلاكس", saved.Name.Ar);
        Assert.AreEqual("#1e90ff", saved.PrimaryColor, "a colour is kept lower-case");
        Assert.IsTrue(saved.Version > before.Version, "the version moves, so the apps re-read the brand");

        var (status, detail) = await Owner.RefusedAsync(HttpMethod.Put, Tenant, Update(FeaturesView.All, color: "blue"));
        Assert.AreEqual(HttpStatusCode.BadRequest, status);
        Assert.Contains("#rrggbb", detail);

        (status, detail) = await Owner.RefusedAsync(HttpMethod.Put, Tenant, new { name = new { en = "", ar = " " }, features = FeaturesView.All });
        Assert.AreEqual(HttpStatusCode.BadRequest, status);
        Assert.Contains("name is required", detail);

        // The colour turned out wrong: the look before the save is brought back, and that is undone the same way
        var back = await Owner.PostAsync<LookView>("/api/tenant/look/previous?api-version=1.0", new { });
        Assert.AreEqual(before.Name.En, back.Name.En);
        Assert.AreEqual(before.PrimaryColor, back.PrimaryColor);
        Assert.IsTrue(back.HasPreviousLook);
        var again = await Owner.PostAsync<LookView>("/api/tenant/look/previous?api-version=1.0", new { });
        Assert.AreEqual("#1e90ff", again.PrimaryColor);

        // A logo replaced by mistake comes back, icons and all
        static MultipartFormDataContent Png(SkiaSharp.SKColor colour)
        {
            using var bitmap = new SkiaSharp.SKBitmap(64, 64);
            bitmap.Erase(colour);
            using var image = SkiaSharp.SKImage.FromBitmap(bitmap);
            var file = new ByteArrayContent(image.Encode(SkiaSharp.SKEncodedImageFormat.Png, 100).ToArray());
            file.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue("image/png");
            return new MultipartFormDataContent { { file, "file", "logo.png" } };
        }
        async Task<byte[]> LogoAsync() => await (await Owner.Http.GetAsync("/api/tenant/images/logo?api-version=1.0")).Content.ReadAsByteArrayAsync();

        using (var first = await Owner.Http.PutAsync("/api/tenant/images/logo?api-version=1.0", Png(SkiaSharp.SKColors.Red)))
            Assert.AreEqual(HttpStatusCode.OK, first.StatusCode, await first.Content.ReadAsStringAsync());
        var red = await LogoAsync();
        using (var second = await Owner.Http.PutAsync("/api/tenant/images/logo?api-version=1.0", Png(SkiaSharp.SKColors.Blue)))
            Assert.AreEqual(HttpStatusCode.OK, second.StatusCode);
        CollectionAssert.AreNotEqual(red, await LogoAsync());
        var restored = await Owner.PostAsync<LookView>("/api/tenant/images/logo/previous?api-version=1.0", new { });
        CollectionAssert.Contains(restored.PreviousImages, "logo", "the blue one is now the one set aside");
        CollectionAssert.AreEqual(red, await LogoAsync());
    }

    private record LookView(LocalizedView Name, string? PrimaryColor, bool HasPreviousLook, List<string> PreviousImages);

    private record SoldOutView(bool HideSoldOutItems);

    [TestMethod]
    public async Task The_owner_hides_sold_out_items_and_the_menu_reads_it_off_the_brand()
    {
        await ResetAsync();
        var anyone = Suite.TenantApi.AsAnonymous();
        Assert.IsFalse((await anyone.GetAsync<SoldOutView>(Tenant)).HideSoldOutItems, "a business starts showing what is sold out, greyed");

        await Owner.PutAsync<SoldOutView>(Tenant, new { name = new { en = "Chillax", ar = "تشيلاكس" }, features = FeaturesView.All, hideSoldOutItems = true });
        Assert.IsTrue((await anyone.GetAsync<SoldOutView>(Tenant)).HideSoldOutItems);

        // A save that does not name it (the control plane's, an older admin's) keeps it
        await Owner.PutAsync<SoldOutView>(Tenant, Update(FeaturesView.All));
        Assert.IsTrue((await anyone.GetAsync<SoldOutView>(Tenant)).HideSoldOutItems);

        // Back to the default, so the other scenarios see the menu as every business starts
        var back = await Owner.PutAsync<SoldOutView>(Tenant, new { name = new { en = "Chillax", ar = "تشيلاكس" }, features = FeaturesView.All, hideSoldOutItems = false });
        Assert.IsFalse(back.HideSoldOutItems);
    }

    private record TillView(string TillItems, long Version);

    [TestMethod]
    public async Task The_owner_picks_compact_till_items_and_the_till_reads_them_off_the_brand()
    {
        await ResetAsync();
        var anyone = Suite.TenantApi.AsAnonymous();

        await Owner.PutAsync<TillView>(Tenant, new { name = new { en = "Chillax", ar = "تشيلاكس" }, features = FeaturesView.All, tillItems = "Compact" });
        Assert.AreEqual("compact", (await anyone.GetAsync<TillView>(Tenant)).TillItems);

        // A save that does not name it (the control plane's, an older admin's) keeps it
        await Owner.PutAsync<TillView>(Tenant, Update(FeaturesView.All));
        Assert.AreEqual("compact", (await anyone.GetAsync<TillView>(Tenant)).TillItems);

        var (status, detail) = await Owner.RefusedAsync(HttpMethod.Put, Tenant, new { name = new { en = "Chillax", ar = "تشيلاكس" }, features = FeaturesView.All, tillItems = "grid" });
        Assert.AreEqual(HttpStatusCode.BadRequest, status);
        Assert.Contains("photos, compact", detail);

        // Back to the default, so the other scenarios see the till as every business starts
        var back = await Owner.PutAsync<TillView>(Tenant, new { name = new { en = "Chillax", ar = "تشيلاكس" }, features = FeaturesView.All, tillItems = "photos" });
        Assert.AreEqual("photos", back.TillItems);
    }

    private record ThemeView(string? Radius, string? Style, LayoutView? Layout);
    private record LayoutView(string? MenuItem, string? Categories, string? Header, string? Buttons, string? Surface, string? Density, string? Places = null);
    private record StyledView(ThemeView Theme, long Version);

    private static object Styled(object? theme)
        => new { name = new { en = "Chillax", ar = "تشيلاكس" }, primaryColor = "#112233", features = FeaturesView.All, theme };

    [TestMethod]
    public async Task The_owner_picks_a_style_and_dresses_single_parts_otherwise()
    {
        await ResetAsync();
        var anyone = Suite.TenantApi.AsAnonymous();

        var classic = await anyone.GetAsync<StyledView>(Tenant);
        Assert.IsNull(classic.Theme.Style, "a business that never chose is classic, as every business looked before styles");
        Assert.IsNull(classic.Theme.Layout);

        await Owner.PutAsync<StyledView>(Tenant, Styled(new { radius = "lg", style = " Bold ", layout = new { menuItem = "row", density = "AIRY" } }));
        var saved = await anyone.GetAsync<StyledView>(Tenant);
        Assert.AreEqual("bold", saved.Theme.Style, "trimmed and lower-cased like every other seed");
        Assert.AreEqual(new LayoutView("row", null, null, null, null, "airy"), saved.Theme.Layout, "only the parts chosen are kept; the rest are the style's");
        Assert.AreEqual("lg", saved.Theme.Radius, "the business's own seeds stand beside the style");

        // The Book tab's layout is a part like the others: alone it is a layout
        var places = await Owner.PutAsync<StyledView>(Tenant, Styled(new { style = "ninja", layout = new { places = " List " } }));
        Assert.AreEqual(new LayoutView(null, null, null, null, null, null, "list"), places.Theme.Layout);

        // A layout that chooses nothing is no layout
        var cleared = await Owner.PutAsync<StyledView>(Tenant, Styled(new { style = "cozy", layout = new { menuItem = "" } }));
        Assert.AreEqual("cozy", cleared.Theme.Style);
        Assert.IsNull(cleared.Theme.Layout);

        var (status, detail) = await Owner.RefusedAsync(HttpMethod.Put, Tenant, Styled(new { style = "neon" }));
        Assert.AreEqual(HttpStatusCode.BadRequest, status);
        Assert.Contains("classic, minimal, bold, cozy, night", detail);

        (status, detail) = await Owner.RefusedAsync(HttpMethod.Put, Tenant, Styled(new { layout = new { header = "floating" } }));
        Assert.AreEqual(HttpStatusCode.BadRequest, status);
        Assert.Contains("header layout", detail);

        (status, detail) = await Owner.RefusedAsync(HttpMethod.Put, Tenant, Styled(new { layout = new { places = "carousel" } }));
        Assert.AreEqual(HttpStatusCode.BadRequest, status);
        Assert.Contains("cards, list, grid", detail);
    }

    private record FontsView(string? FontLatin, string? FontArabic);
    private record WithFonts(FontsView Theme);

    [TestMethod]
    public async Task The_owner_picks_a_font_per_script_from_the_catalog()
    {
        await ResetAsync();
        var anyone = Suite.TenantApi.AsAnonymous();

        // A self-hosted family, spelt however the form sends it, and one of the new Arabic faces
        await Owner.PutAsync<WithFonts>(Tenant, Styled(new { fontLatin = "general sans", fontArabic = "Readex Pro" }));
        var saved = await anyone.GetAsync<WithFonts>(Tenant);
        Assert.AreEqual(new FontsView("General Sans", "Readex Pro"), saved.Theme, "kept as the catalog spells it");

        var (status, detail) = await Owner.RefusedAsync(HttpMethod.Put, Tenant, Styled(new { fontLatin = "Poppins" }));
        Assert.AreEqual(HttpStatusCode.BadRequest, status, "a family the catalog dropped is refused like any other");
        Assert.Contains("Instrument Serif", detail, "the refusal lists the catalog");

        (status, _) = await Owner.RefusedAsync(HttpMethod.Put, Tenant, Styled(new { fontArabic = "Inter" }));
        Assert.AreEqual(HttpStatusCode.BadRequest, status, "each script has its own list");
    }

    private record AssistantView(string? Tone, string? Manner, string? Language, string? Notes);
    private record WithAssistant(AssistantView Assistant);

    [TestMethod]
    public async Task The_owner_sets_how_their_assistant_speaks_and_everyone_reads_it_with_the_brand()
    {
        await ResetAsync();

        await Owner.PutAsync<WithAssistant>($"{Tenant}/assistant", new { tone = "Detailed", manner = "formal", language = "ar-eg", notes = "Flag any discount over 20%." });
        var read = await Suite.TenantApi.AsAnonymous().GetAsync<WithAssistant>(Tenant);
        Assert.AreEqual(new AssistantView("detailed", "formal", "ar-eg", "Flag any discount over 20%."), read.Assistant, "the assistant reads it with the public brand");

        var cleared = await Owner.PutAsync<WithAssistant>($"{Tenant}/assistant", new { });
        Assert.AreEqual(new AssistantView(null, null, null, null), cleared.Assistant, "nothing set is the platform's default");

        var (status, detail) = await Owner.RefusedAsync(HttpMethod.Put, $"{Tenant}/assistant", new { tone = "chatty" });
        Assert.AreEqual(HttpStatusCode.BadRequest, status);
        Assert.Contains("brief, detailed", detail);

        var (admin, _) = await Suite.TenantApi.As(Persona.Admin()).RefusedAsync(HttpMethod.Put, $"{Tenant}/assistant", new { name = "X" });
        Assert.AreEqual(HttpStatusCode.Forbidden, admin, "the owner's assistant is the owner's");
    }

    [TestMethod]
    public async Task The_plan_clamps_the_switches_and_an_owner_never_turns_on_what_is_not_in_it()
    {
        await ResetAsync();
        // Everything on, then Starter arrives: inventory, finance and payroll are not in it
        var starter = new FeaturesView(true, true, true, true, false, false, false, true);

        var pushed = await Control.PutAsync<TenantView>($"{Tenant}/entitlements", starter);

        Assert.AreEqual(starter, pushed.Entitlements);
        Assert.AreEqual(starter, pushed.Features, "what was switched on beyond the plan goes off with it");

        // The owner asks for everything back; only what the plan allows is kept
        var asked = await Owner.PutAsync<TenantView>(Tenant, Update(FeaturesView.All));
        Assert.IsFalse(asked.Features.Inventory, "a module outside the plan cannot be switched on");
        Assert.IsFalse(asked.Features.Finance);
        Assert.IsFalse(asked.Features.Payroll);
        Assert.IsTrue(asked.Features.Loyalty, "what the plan includes is the owner's to turn");
        Assert.IsFalse(asked.Features.OnlinePayments, "online payments are an add-on the plan did not bring");

        // And an owner may always switch an entitled module off
        var off = await Owner.PutAsync<TenantView>(Tenant, Update(starter with { Loyalty = false }));
        Assert.IsFalse(off.Features.Loyalty);
        Assert.IsTrue(off.Entitlements.Loyalty, "switched off by the owner is not the same as not in the plan");
    }

    [TestMethod]
    public async Task The_entitlements_are_the_control_planes_alone()
    {
        await ResetAsync();

        foreach (var persona in new[] { Persona.Owner(), Persona.Admin(), Persona.Cashier() })
        {
            var (status, _) = await Suite.TenantApi.As(persona).RefusedAsync(HttpMethod.Put, $"{Tenant}/entitlements", FeaturesView.All);
            Assert.AreEqual(HttpStatusCode.Forbidden, status, $"{persona.Name} does not set the plan");
        }

        var (anonymous, _) = await Suite.TenantApi.AsAnonymous().RefusedAsync(HttpMethod.Put, $"{Tenant}/entitlements", FeaturesView.All);
        Assert.AreEqual(HttpStatusCode.Unauthorized, anonymous);

        // And the brand is the owner's: an admin may read it, not write it
        var (adminWrite, _) = await Suite.TenantApi.As(Persona.Admin()).RefusedAsync(HttpMethod.Put, Tenant, Update(FeaturesView.All));
        Assert.AreEqual(HttpStatusCode.Forbidden, adminWrite);
    }

    [TestMethod]
    public async Task A_module_that_is_not_in_the_plan_answers_402_and_names_itself()
    {
        var anyone = Suite.TenantApi.AsAnonymous();

        using var response = await anyone.RawAsync(HttpMethod.Get, $"{Tenant}/module-off?module=inventory");

        Assert.AreEqual(HttpStatusCode.PaymentRequired, response.StatusCode, "the gateway sends a blocked module's calls here");
        var problem = await response.Content.ReadAsStringAsync();
        Assert.Contains("module-off", problem, StringComparison.Ordinal);
        Assert.Contains("inventory", problem, StringComparison.Ordinal, "the app is told which module to ask about");
    }

    [TestMethod]
    public async Task The_manifest_names_the_business_so_installing_the_app_puts_its_name_on_the_phone()
    {
        await ResetAsync();
        await Owner.PutAsync<TenantView>(Tenant, Update(FeaturesView.All, name: "Chillax Zamalek"));
        var anyone = Suite.TenantApi.AsAnonymous();

        using var manifest = await anyone.RawAsync(HttpMethod.Get, $"{Tenant}/manifest?app=client");
        Assert.AreEqual(HttpStatusCode.OK, manifest.StatusCode);
        Assert.Contains("Chillax Zamalek", await manifest.Content.ReadAsStringAsync(), StringComparison.Ordinal);

        var (status, detail) = await anyone.RefusedAsync(HttpMethod.Get, $"{Tenant}/manifest?app=nonsense");
        Assert.AreEqual(HttpStatusCode.BadRequest, status);
        Assert.Contains("client, admin, pos or kds", detail);
    }
}
