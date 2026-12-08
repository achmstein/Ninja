namespace Ninja.Control.API.Platform;

/// <summary>
/// A web app's sign-in as the realm templates declare it, for a realm made
/// before: the one address Keycloak may send its code back to (not anything
/// under the app's host), where it may return after signing out, and how long
/// a sign-in on it lasts at most.
/// </summary>
/// <param name="ClientId">The app's client in the realm</param>
/// <param name="Url">The app's origin, as the realm's old wildcard named it</param>
/// <param name="PostLogout">Where the app lands after signing out</param>
/// <param name="Limited">Whether the client's own session limits apply (the staff and customer apps; the platform's control app keeps its realm's)</param>
/// <param name="Customer">The customers' own app: it stays signed in as long as the realm lets anyone, and signs in by a phone number's code on its own page (the direct grant, PhoneDirectGrant)</param>
/// <param name="OfflineIdleSeconds">Its lasting sign-in ends after this long unused; null is the realm's (a year). The admin app's is shorter: it can refund, delete and change staff</param>
public sealed record WebSignInClient(string ClientId, string Url, string PostLogout, bool Limited = true, bool Customer = false, int? OfflineIdleSeconds = null)
{
    /// <summary>A sign-in not used for this long ends</summary>
    public int IdleSeconds => Customer ? Templates.CustomerWebIdleSeconds : Templates.WebClientIdleSeconds;

    /// <summary>A sign-in ends after this long however much it is used</summary>
    public int MaxSeconds => Customer ? Templates.CustomerWebMaxSeconds : Templates.WebClientMaxSeconds;

    /// <summary>The app's sign-in callback, its only redirect</summary>
    public string Callback => $"{Url}/auth/callback";

    /// <summary>The redirect the realm template gave before: anything under the app's host</summary>
    public string Wildcard => $"{Url}/*";
}

public static partial class Templates
{
    /// <summary>
    /// An access token lasts five minutes (it was two hours): one that leaks
    /// is soon worthless, and the apps renew theirs before it runs out.
    /// </summary>
    public const int AccessTokenSeconds = 5 * 60;

    /// <summary>
    /// How many times a refresh token may be used again after its first use: once. A phone that lost
    /// the reply to a renewal (the new token issued, the answer dropped on the way) still holds the
    /// spent one, and its next renewal is forgiven rather than ending the session; a stolen token is
    /// worthless once the real app has renewed again
    /// </summary>
    public const int RefreshTokenMaxReuse = 1;

    /// <summary>A web sign-in not used for two weeks ends</summary>
    public const int WebClientIdleSeconds = 14 * 24 * 60 * 60;

    /// <summary>A web sign-in ends after thirty days however much it is used (the realm's own sessions run to ninety)</summary>
    public const int WebClientMaxSeconds = 30 * 24 * 60 * 60;

    /// <summary>A customer is asked to sign in again only after a month away (the realm's own limit)</summary>
    public const int CustomerWebIdleSeconds = 30 * 24 * 60 * 60;

    /// <summary>A customer's sign-in runs as long as the realm's sessions do: ninety days</summary>
    public const int CustomerWebMaxSeconds = 90 * 24 * 60 * 60;

    /// <summary>
    /// The admin app stays signed in while it is used, and asks again after thirty days unused: an owner who
    /// opens it now and then is never asked, a lost phone's sign-in does not last
    /// </summary>
    public const int AdminOfflineIdleSeconds = 30 * 24 * 60 * 60;

    /// <summary>The business's four web apps, as tenant-realm.json declares them</summary>
    public static IReadOnlyList<WebSignInClient> WebSignInClients(TenantHosts hosts) =>
    [
        new("admin-panel", hosts.AdminUrl, $"{hosts.AdminUrl}/signed-out", OfflineIdleSeconds: AdminOfflineIdleSeconds),
        // The customer app signs out to its home page
        new("client-web", hosts.CustomerUrl, hosts.CustomerUrl, Customer: true),
        new("pos-web", hosts.PosUrl, $"{hosts.PosUrl}/signed-out"),
        new("kds-web", hosts.KdsUrl, $"{hosts.KdsUrl}/signed-out"),
    ];

    /// <summary>The control app, as platform-realm.json declares it</summary>
    public static WebSignInClient ControlSignInClient(string controlUrl)
    {
        var url = controlUrl.TrimEnd('/');
        return new("control-web", url, $"{url}/signed-out", Limited: false);
    }
}
