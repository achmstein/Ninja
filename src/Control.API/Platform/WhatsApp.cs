using System.Diagnostics;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Options;
using Ninja.Control.API.Infrastructure;
using Ninja.Control.API.Model;

namespace Ninja.Control.API.Platform;

/// <summary>
/// The key Keycloak's phone extension presents when it asks for a code to be
/// sent: derived from the platform's encryption key, so nothing new is kept
/// anywhere, and the deploy writes the same value into Keycloak's settings
/// (deploy-platform.yml: sha256 of "phone-sender:" and the encryption key, hex).
/// </summary>
public static class PhoneSenderKey
{
    public static string For(string? platformKey)
        => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes("phone-sender:" + platformKey)));

    public static bool Matches(string? presented, string? platformKey)
        => !string.IsNullOrEmpty(platformKey) && !string.IsNullOrEmpty(presented)
            && CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(For(platformKey)), Encoding.ASCII.GetBytes(presented));
}

/// <summary>
/// The WhatsApp settings as the control panel saved them: read from
/// controldb, kept for half a minute and dropped at once when the panel
/// saves, so a change reaches the next code.
/// </summary>
public sealed class WhatsAppStore(IServiceScopeFactory scopes)
{
    private static readonly TimeSpan Keep = TimeSpan.FromSeconds(30);
    private WhatsAppSettings? _cached;
    private DateTime _readAt;

    public static async Task<WhatsAppSettings> LoadAsync(ControlContext context, CancellationToken ct)
        => await context.WhatsAppSettings.AsNoTracking().SingleOrDefaultAsync(w => w.Id == WhatsAppSettings.SingletonId, ct) ?? new WhatsAppSettings();

    public async Task<WhatsAppSettings> CurrentAsync(CancellationToken ct)
    {
        if (_cached is { } cached && DateTime.UtcNow - _readAt < Keep)
            return cached;
        using var scope = scopes.CreateScope();
        var settings = await LoadAsync(scope.ServiceProvider.GetRequiredService<ControlContext>(), ct);
        _cached = settings;
        _readAt = DateTime.UtcNow;
        return settings;
    }

    public void Forget() => _cached = null;
}

/// <param name="Ok">Whether Meta took the message.</param>
/// <param name="Milliseconds">How long Meta took to answer.</param>
/// <param name="Error">Meta's own words when it refused (the template not approved, the number not on WhatsApp, the token expired).</param>
public sealed record WhatsAppSendResult(bool Ok, int Milliseconds, string? Error);

/// <summary>
/// A sign-in code by WhatsApp, straight through Meta's Cloud API: one call to
/// the Graph API sending the approved authentication template, its body
/// saying the code and its button copying it, in Arabic or English after the
/// customer's language. No library and no reseller between us and Meta.
/// </summary>
public sealed partial class WhatsAppSender(IHttpClientFactory clients, ILogger<WhatsAppSender> logger)
{
    public const string ClientName = "whatsapp";

    [GeneratedRegex("^[0-9]{4,10}$")]
    private static partial Regex CodeShape();

    /// <summary>A number as WhatsApp takes it: its digits, international, no plus.</summary>
    public static string? Recipient(string? number)
    {
        var digits = new string((number ?? "").Where(char.IsAsciiDigit).ToArray());
        return digits.Length is >= 8 and <= 15 ? digits : null;
    }

    public static JsonObject Message(WhatsAppSettings settings, string to, string code, string? locale)
    {
        var language = locale is not null && locale.StartsWith("en", StringComparison.OrdinalIgnoreCase) ? settings.LanguageEn : settings.LanguageAr;
        return new JsonObject
        {
            ["messaging_product"] = "whatsapp",
            ["recipient_type"] = "individual",
            ["to"] = to,
            ["type"] = "template",
            ["template"] = new JsonObject
            {
                ["name"] = settings.Template,
                ["language"] = new JsonObject { ["code"] = language },
                ["components"] = new JsonArray(
                    new JsonObject
                    {
                        ["type"] = "body",
                        ["parameters"] = new JsonArray(new JsonObject { ["type"] = "text", ["text"] = code }),
                    },
                    // An authentication template's copy-code button carries the code too
                    new JsonObject
                    {
                        ["type"] = "button",
                        ["sub_type"] = "url",
                        ["index"] = "0",
                        ["parameters"] = new JsonArray(new JsonObject { ["type"] = "text", ["text"] = code }),
                    }),
            },
        };
    }

    public async Task<WhatsAppSendResult> SendAsync(WhatsAppSettings settings, string? number, string code, string? locale, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(settings.PhoneNumberId) || string.IsNullOrWhiteSpace(settings.Token))
            return new(false, 0, "WhatsApp is not set up: the number's id and the token are needed.");
        if (Recipient(number) is not { } to)
            return new(false, 0, "That is not a phone number.");
        if (!CodeShape().IsMatch(code))
            return new(false, 0, "That is not a code.");

        using var request = new HttpRequestMessage(HttpMethod.Post,
            $"https://graph.facebook.com/{settings.ApiVersion}/{settings.PhoneNumberId}/messages")
        {
            Content = JsonContent.Create(Message(settings, to, code, locale)),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", settings.Token);

        var watch = Stopwatch.StartNew();
        try
        {
            using var response = await clients.CreateClient(ClientName).SendAsync(request, ct);
            var ms = (int)watch.ElapsedMilliseconds;
            if (response.IsSuccessStatusCode)
                return new(true, ms, null);
            var said = await response.Content.ReadAsStringAsync(ct);
            var error = MetaError(said) ?? $"WhatsApp answered {(int)response.StatusCode}";
            logger.LogWarning("WhatsApp did not take a sign-in code ({Status}): {Error}", (int)response.StatusCode, error);
            return new(false, ms, error);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            logger.LogWarning("WhatsApp could not be reached for a sign-in code: {Error}", ex.Message);
            return new(false, (int)watch.ElapsedMilliseconds, $"WhatsApp could not be reached: {ex.Message}");
        }
    }

    /// <summary>Meta's error message (error.message, with error_data.details when it gives them), not the whole body.</summary>
    public static string? MetaError(string? body)
    {
        if (string.IsNullOrWhiteSpace(body)) return null;
        try
        {
            var error = JsonNode.Parse(body)?["error"];
            var message = error?["message"]?.GetValue<string>();
            var details = error?["error_data"]?["details"]?.GetValue<string>();
            var text = string.IsNullOrWhiteSpace(details) ? message : $"{message}: {details}";
            return string.IsNullOrWhiteSpace(text) ? null : text.Length > 400 ? text[..400] : text;
        }
        catch (JsonException)
        {
            return body.Length > 200 ? body[..200] : body;
        }
    }
}

/// <summary>Counts each business's codes by day: what the panel shows, and what Meta bills.</summary>
public sealed class PhoneCodeUsageRecorder(IServiceScopeFactory scopes, ILogger<PhoneCodeUsageRecorder> logger)
{
    public async Task RecordAsync(string slug, bool ok)
    {
        try
        {
            using var scope = scopes.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<ControlContext>();
            var day = DateOnly.FromDateTime(DateTime.UtcNow);
            var row = await context.PhoneCodeUsage.SingleOrDefaultAsync(u => u.Slug == slug && u.Day == day);
            if (row is null)
            {
                row = new PhoneCodeUsage { Slug = slug, Day = day };
                context.PhoneCodeUsage.Add(row);
            }
            if (ok) row.Sent++;
            else row.Failed++;
            await context.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            // Two codes of a business's first of the day can race to add the row; the count is a guide, not a bill
            logger.LogWarning(ex, "A sign-in code for {Slug} was not counted", slug);
        }
    }
}

/// <summary>What Keycloak's phone extension sends: the realm it is for, the number, the code and the customer's language.</summary>
public sealed record PhoneCodeRequest(string? Realm, string? Number, string? Code, string? Locale);

/// <summary>
/// The endpoints Keycloak's phone extension calls (src/keycloak-phone,
/// ControlSender.java), with the key derived from the platform's encryption
/// key: whether codes can go out at all, and one code to send.
/// </summary>
public static class PhoneSenderApi
{
    public static IEndpointRouteBuilder MapPhoneSender(this IEndpointRouteBuilder app)
    {
        app.MapGet("/phone/v1/status", StatusAsync).AllowAnonymous().ExcludeFromDescription();
        app.MapPost("/phone/v1/codes", SendAsync).AllowAnonymous().ExcludeFromDescription();
        return app;
    }

    private static bool Allowed(HttpContext http, PlatformOptions platform)
    {
        var presented = http.Request.Headers.Authorization.ToString();
        return PhoneSenderKey.Matches(presented.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase) ? presented[7..].Trim() : null, platform.EncryptionKey);
    }

    private static async Task<IResult> StatusAsync(HttpContext http, WhatsAppStore store, IOptions<PlatformOptions> options, CancellationToken ct)
    {
        if (!Allowed(http, options.Value)) return Results.Unauthorized();
        var settings = await store.CurrentAsync(ct);
        return Results.Ok(new { ready = settings.Ready });
    }

    private static async Task<IResult> SendAsync(
        PhoneCodeRequest request, HttpContext http, WhatsAppStore store, WhatsAppSender sender, PhoneCodeUsageRecorder usage,
        IOptions<PlatformOptions> options, CancellationToken ct)
    {
        if (!Allowed(http, options.Value)) return Results.Unauthorized();
        var settings = await store.CurrentAsync(ct);
        if (!settings.Ready)
            return Results.Problem("WhatsApp is switched off on the control panel.", statusCode: StatusCodes.Status503ServiceUnavailable);
        var slug = (request.Realm ?? "").Trim().ToLowerInvariant();
        if (slug.Length is 0 or > 64)
            return Results.BadRequest();

        var result = await sender.SendAsync(settings, request.Number, request.Code ?? "", request.Locale, ct);
        await usage.RecordAsync(slug, result.Ok);
        return result.Ok
            ? Results.NoContent()
            : Results.Problem(result.Error, statusCode: StatusCodes.Status502BadGateway);
    }
}
