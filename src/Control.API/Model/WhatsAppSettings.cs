namespace Ninja.Control.API.Model;

/// <summary>
/// The phone sign-in's WhatsApp: Ninja's one sending number for every
/// business, set on the control panel's WhatsApp tab (one row). Keycloak's
/// phone extension asks Control to deliver each code (Platform/WhatsApp.cs),
/// and Control sends it straight through Meta's Cloud API as the approved
/// authentication template. The token is encrypted at rest like the AI's keys.
/// </summary>
public class WhatsAppSettings
{
    /// <summary>The one row there is.</summary>
    public const int SingletonId = 1;

    public int Id { get; set; } = SingletonId;

    /// <summary>Whether codes go out at all; off, the phone sign-in is not offered.</summary>
    public bool Enabled { get; set; }

    /// <summary>The sending number's id in WhatsApp Manager (digits), not the number itself.</summary>
    public string? PhoneNumberId { get; set; }

    /// <summary>A system user's permanent access token with whatsapp_business_messaging.</summary>
    public string? Token { get; set; }

    /// <summary>The approved authentication template's name.</summary>
    public string Template { get; set; } = "sign_in_code";

    /// <summary>The template's Arabic language code, as approved.</summary>
    public string LanguageAr { get; set; } = "ar";

    /// <summary>The template's English language code, as approved.</summary>
    public string LanguageEn { get; set; } = "en";

    /// <summary>The Graph API version the call names.</summary>
    public string ApiVersion { get; set; } = "v23.0";

    public DateTime UpdatedAt { get; set; }

    /// <summary>Whether everything a code needs is here and it is switched on.</summary>
    public bool Ready => Enabled && !string.IsNullOrWhiteSpace(PhoneNumberId) && !string.IsNullOrWhiteSpace(Token);
}

/// <summary>Codes sent for one business on one day, and how many WhatsApp refused.</summary>
public class PhoneCodeUsage
{
    public long Id { get; set; }

    /// <summary>The business's realm (its slug; the platform's own realm by its name).</summary>
    public string Slug { get; set; } = "";

    public DateOnly Day { get; set; }

    public int Sent { get; set; }

    public int Failed { get; set; }
}
