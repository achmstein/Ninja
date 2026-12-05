using System.ComponentModel;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Ninja.Control.API.Infrastructure;
using Ninja.Control.API.Model;
using Ninja.Control.API.Platform;

namespace Ninja.Control.API.Apis;

/// <param name="Slug">The business (its realm).</param>
/// <param name="Sent">Codes WhatsApp took over the days asked.</param>
/// <param name="Failed">Codes WhatsApp refused or could not be reached for.</param>
public sealed record PhoneCodeUsageDto(string Slug, int Sent, int Failed);

public sealed record WhatsAppSettingsDto(
    [property: Description("Whether sign-in codes go out by WhatsApp; off, the phone sign-in is not offered")] bool Enabled,
    [property: Description("The sending number's id in WhatsApp Manager (API Setup), not the number itself")] string? PhoneNumberId,
    [property: Description("The system user's permanent token, shown by its last four characters")] MapsKeyDto Token,
    [property: Description("The approved authentication template's name")] string Template,
    [property: Description("The template's Arabic language code, as approved")] string LanguageAr,
    [property: Description("The template's English language code, as approved")] string LanguageEn,
    [property: Description("The Graph API version the call names")] string ApiVersion,
    [property: Description("Whether everything a code needs is set and it is switched on")] bool Ready,
    [property: Description("Codes by business over the last 30 days, most first")] IReadOnlyList<PhoneCodeUsageDto> Usage,
    DateTime? UpdatedAt);

/// <summary>A token left out or empty keeps the saved one; ClearToken takes it off. Everything else left out stays as it is.</summary>
public sealed record SaveWhatsAppSettingsRequest(
    bool? Enabled = null,
    string? PhoneNumberId = null,
    string? Token = null,
    bool ClearToken = false,
    string? Template = null,
    string? LanguageAr = null,
    string? LanguageEn = null,
    string? ApiVersion = null);

/// <param name="Number">The phone to send a test code to, in the international form (+201012345678).</param>
/// <param name="Language">"ar" or "en": which of the template's languages.</param>
public sealed record TestWhatsAppRequest(string Number, string? Language = null);

public static partial class ControlApi
{
    private static void MapWhatsAppApi(RouteGroupBuilder api)
    {
        api.MapGet("/whatsapp", GetWhatsApp).WithName("GetWhatsAppSettings").WithSummary("The phone sign-in's WhatsApp: the sending number's id, the token (by its last four characters), the template and the codes sent by business").RequireAuthorization("Platform");
        api.MapPut("/whatsapp", SaveWhatsApp).WithName("SaveWhatsAppSettings").WithSummary("Change the WhatsApp settings; a token left out keeps the saved one. The next code follows").RequireAuthorization("Platform");
        api.MapPost("/whatsapp/test", TestWhatsApp).WithName("TestWhatsAppCode").WithSummary("Send one made-up code to a number through the saved settings, straight to Meta: whether it is taken and how fast").RequireAuthorization("Platform");
    }

    [GeneratedRegex("^[0-9]{5,30}$")]
    private static partial Regex NumberIdShape();

    [GeneratedRegex("^[a-z0-9_]{1,120}$")]
    private static partial Regex TemplateShape();

    [GeneratedRegex("^[A-Za-z]{2,3}(_[A-Za-z]{2,4})?$")]
    private static partial Regex LanguageShape();

    [GeneratedRegex("^v[0-9]{1,3}\\.[0-9]{1,2}$")]
    private static partial Regex VersionShape();

    private static async Task<WhatsAppSettingsDto> WhatsAppDtoAsync(ControlContext context, WhatsAppSettings settings, CancellationToken ct)
    {
        var since = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-30));
        var usage = await context.PhoneCodeUsage.AsNoTracking()
            .Where(u => u.Day >= since)
            .GroupBy(u => u.Slug)
            .Select(g => new PhoneCodeUsageDto(g.Key, g.Sum(u => u.Sent), g.Sum(u => u.Failed)))
            .ToListAsync(ct);
        return new(settings.Enabled, settings.PhoneNumberId, KeyDto(settings.Token), settings.Template, settings.LanguageAr, settings.LanguageEn,
            settings.ApiVersion, settings.Ready, usage.OrderByDescending(u => u.Sent + u.Failed).ToList(),
            settings.UpdatedAt == default ? null : settings.UpdatedAt);
    }

    public static async Task<Ok<WhatsAppSettingsDto>> GetWhatsApp(ControlContext context, CancellationToken ct)
        => TypedResults.Ok(await WhatsAppDtoAsync(context, await WhatsAppStore.LoadAsync(context, ct), ct));

    public static async Task<Results<Ok<WhatsAppSettingsDto>, BadRequest<ProblemDetails>>> SaveWhatsApp(
        SaveWhatsAppSettingsRequest request, ControlContext context, WhatsAppStore store, IAuditWriter audit, CancellationToken ct)
    {
        static BadRequest<ProblemDetails> Bad(string detail) => TypedResults.BadRequest<ProblemDetails>(new() { Detail = detail });

        var numberId = request.PhoneNumberId?.Trim();
        if (!string.IsNullOrEmpty(numberId) && !NumberIdShape().IsMatch(numberId))
            return Bad("The phone number ID is the long number WhatsApp Manager shows under API Setup, digits only, not the phone number.");
        var token = request.Token?.Trim();
        if (!string.IsNullOrEmpty(token))
        {
            if (request.ClearToken) return Bad("The token: give a new one or clear it, not both.");
            if (token.Length > 1000 || token.Any(char.IsWhiteSpace)) return Bad("The token does not look like a Meta access token (one word, like EAAG…).");
        }
        var template = request.Template?.Trim();
        if (template is not null && !TemplateShape().IsMatch(template))
            return Bad("The template's name is lower-case letters, digits and underscores, as WhatsApp Manager shows it.");
        var arabic = request.LanguageAr?.Trim();
        var english = request.LanguageEn?.Trim();
        if ((arabic is not null && !LanguageShape().IsMatch(arabic)) || (english is not null && !LanguageShape().IsMatch(english)))
            return Bad("A language code is like ar, en or en_US, as the template's languages are.");
        var version = request.ApiVersion?.Trim();
        if (version is not null && !VersionShape().IsMatch(version))
            return Bad("The Graph API version is like v23.0.");

        var settings = await context.WhatsAppSettings.SingleOrDefaultAsync(w => w.Id == WhatsAppSettings.SingletonId, ct);
        if (settings is null)
        {
            settings = new WhatsAppSettings();
            context.WhatsAppSettings.Add(settings);
        }

        // Never the token's value in the audit: only whether it changed
        var changes = new Dictionary<string, string>();
        settings.Token = ApplyKey("token", settings.Token, token, request.ClearToken, changes);
        if (!string.IsNullOrEmpty(numberId) && numberId != settings.PhoneNumberId) { settings.PhoneNumberId = numberId; changes["phoneNumberId"] = numberId; }
        if (template is not null && template != settings.Template) { settings.Template = template; changes["template"] = template; }
        if (arabic is not null && arabic != settings.LanguageAr) { settings.LanguageAr = arabic; changes["languageAr"] = arabic; }
        if (english is not null && english != settings.LanguageEn) { settings.LanguageEn = english; changes["languageEn"] = english; }
        if (version is not null && version != settings.ApiVersion) { settings.ApiVersion = version; changes["apiVersion"] = version; }
        if (request.Enabled is { } enabled && enabled != settings.Enabled) { settings.Enabled = enabled; changes["enabled"] = enabled ? "on" : "off"; }

        if (settings.Enabled && (string.IsNullOrWhiteSpace(settings.PhoneNumberId) || string.IsNullOrWhiteSpace(settings.Token)))
            return Bad("WhatsApp can be switched on once the phone number ID and the token are set.");

        if (changes.Count > 0)
        {
            settings.UpdatedAt = DateTime.UtcNow;
            await context.SaveChangesAsync(ct);
            store.Forget();
            await audit.WriteAsync("whatsapp.settings.saved", null, new { changes }, ct);
        }
        return TypedResults.Ok(await WhatsAppDtoAsync(context, settings, ct));
    }

    public static async Task<Results<Ok<WhatsAppSendResult>, BadRequest<ProblemDetails>>> TestWhatsApp(
        TestWhatsAppRequest request, ControlContext context, WhatsAppSender sender, IAuditWriter audit, CancellationToken ct)
    {
        if (WhatsAppSender.Recipient(request.Number) is null || !(request.Number ?? "").Trim().StartsWith('+'))
            return TypedResults.BadRequest<ProblemDetails>(new() { Detail = "Give the number in the international form, like +201012345678." });
        var settings = await WhatsAppStore.LoadAsync(context, ct);
        // A made-up code: the test is that it arrives, not that it signs anyone in
        var code = RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");
        var result = await sender.SendAsync(settings, request.Number, code, request.Language, ct);
        await audit.WriteAsync("whatsapp.test", null, new { ok = result.Ok, error = result.Error }, ct);
        return TypedResults.Ok(result);
    }
}
