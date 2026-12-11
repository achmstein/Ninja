using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace Ninja.Identity.API;

/// <summary>
/// The Keycloak Admin REST calls the staff handlers share: a service-account
/// token, a user's full representation, and putting it back whole. The older
/// handlers still inline their own token fetch; they are not rewritten here.
/// </summary>
public sealed class KeycloakAdmin(IHttpClientFactory httpClientFactory, IConfiguration config)
{
    private readonly string _realmUrl = config["Identity:Url"] ?? throw new InvalidOperationException("Identity:Url not configured");
    private readonly string _realm = config["Keycloak:Realm"] ?? "chillax";
    private readonly string _clientId = config["Keycloak:AdminClientId"] ?? "admin-cli";
    private readonly string _clientSecret = config["Keycloak:AdminClientSecret"] ?? "";

    /// <summary>The realm's admin REST root.</summary>
    public string AdminUrl => $"{_realmUrl.Replace($"/realms/{_realm}", "")}/admin/realms/{_realm}";

    /// <summary>A client carrying a fresh service-account token.</summary>
    public async Task<HttpClient> AuthorizedClientAsync()
    {
        var client = httpClientFactory.CreateClient("KeycloakAdmin");
        var tokenResponse = await client.PostAsync(
            $"{_realmUrl}/protocol/openid-connect/token",
            new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"] = "client_credentials",
                ["client_id"] = _clientId,
                ["client_secret"] = _clientSecret,
            }));
        if (!tokenResponse.IsSuccessStatusCode)
        {
            throw new InvalidOperationException("Failed to authenticate with identity provider");
        }
        var tokenJson = await tokenResponse.Content.ReadFromJsonAsync<JsonElement>();
        var accessToken = tokenJson.GetProperty("access_token").GetString();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        return client;
    }

    /// <summary>
    /// The user's full representation, or null when there is no such user.
    /// Always PUT it back whole: Keycloak's declarative user profile removes
    /// any field missing from the payload.
    /// </summary>
    public async Task<JsonObject?> GetUserAsync(HttpClient client, string userId)
    {
        var response = await client.GetAsync($"{AdminUrl}/users/{userId}");
        if (response.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            return null;
        }
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<JsonObject>();
    }

    public Task<HttpResponseMessage> PutUserAsync(HttpClient client, string userId, JsonObject user) =>
        client.PutAsJsonAsync($"{AdminUrl}/users/{userId}", user);

    /// <summary>Revokes the user's sessions, so existing tokens stop working.</summary>
    public Task<HttpResponseMessage> LogoutUserAsync(HttpClient client, string userId) =>
        client.PostAsync($"{AdminUrl}/users/{userId}/logout", null);

    /// <summary>The Google, Apple or other outside sign-ins linked to the user.</summary>
    public async Task<IReadOnlyList<FederatedIdentity>> GetFederatedIdentitiesAsync(HttpClient client, string userId)
    {
        var response = await client.GetAsync($"{AdminUrl}/users/{userId}/federated-identity");
        response.EnsureSuccessStatusCode();
        var links = await response.Content.ReadFromJsonAsync<List<FederatedIdentity>>(System.Text.Json.JsonSerializerOptions.Web) ?? [];
        return links.Where(l => !string.IsNullOrEmpty(l.IdentityProvider) && !string.IsNullOrEmpty(l.UserId)).ToList();
    }

    /// <summary>Links an outside sign-in to the user: signing in with it then opens this account.</summary>
    public Task<HttpResponseMessage> AddFederatedIdentityAsync(HttpClient client, string userId, FederatedIdentity link) =>
        client.PostAsJsonAsync($"{AdminUrl}/users/{userId}/federated-identity/{Uri.EscapeDataString(link.IdentityProvider)}", link, System.Text.Json.JsonSerializerOptions.Web);

    /// <summary>Unlinks an outside sign-in from the user.</summary>
    public Task<HttpResponseMessage> RemoveFederatedIdentityAsync(HttpClient client, string userId, string provider) =>
        client.DeleteAsync($"{AdminUrl}/users/{userId}/federated-identity/{Uri.EscapeDataString(provider)}");

    /// <summary>
    /// The account whose number the user proved a moment ago while signed in as another (keycloak-phone's
    /// "merge" answer), or null when there is no such proof: never made, already taken, or too long ago.
    /// Taken once: a second call finds nothing.
    /// </summary>
    public async Task<string?> TakeMergeProofAsync(HttpClient client, string userId)
    {
        var response = await client.PostAsync($"{_realmUrl}/phone-sign-in/merge-proof",
            new FormUrlEncodedContent(new Dictionary<string, string> { ["user"] = userId }));
        if (response.StatusCode == System.Net.HttpStatusCode.NotFound) return null;
        response.EnsureSuccessStatusCode();
        var proof = await response.Content.ReadFromJsonAsync<JsonObject>();
        var owner = (string?)proof?["owner"];
        return string.IsNullOrWhiteSpace(owner) ? null : owner;
    }

    /// <summary>A realm role's representation (what a role mapping is made of), or null when the realm has no such role.</summary>
    public async Task<JsonObject?> GetRealmRoleAsync(HttpClient client, string name)
    {
        var response = await client.GetAsync($"{AdminUrl}/roles/{Uri.EscapeDataString(name)}");
        if (response.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            return null;
        }
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<JsonObject>();
    }

    /// <summary>The names of the realm roles the user holds directly.</summary>
    public async Task<IReadOnlyList<string>> GetUserRealmRolesAsync(HttpClient client, string userId)
    {
        var response = await client.GetAsync($"{AdminUrl}/users/{userId}/role-mappings/realm");
        response.EnsureSuccessStatusCode();
        var roles = await response.Content.ReadFromJsonAsync<JsonArray>() ?? [];
        return roles.Select(r => r?["name"]?.GetValue<string>()).OfType<string>().ToList();
    }

    public Task<HttpResponseMessage> AssignRealmRolesAsync(HttpClient client, string userId, IEnumerable<JsonObject> roles) =>
        client.PostAsJsonAsync($"{AdminUrl}/users/{userId}/role-mappings/realm", new JsonArray(roles.Select(r => (JsonNode)r.DeepClone()).ToArray()));

    /// <summary>Takes realm roles off a user. Keycloak reads the roles from the body of a DELETE.</summary>
    public Task<HttpResponseMessage> RemoveRealmRolesAsync(HttpClient client, string userId, IEnumerable<JsonObject> roles) =>
        client.SendAsync(new HttpRequestMessage(HttpMethod.Delete, $"{AdminUrl}/users/{userId}/role-mappings/realm")
        {
            Content = JsonContent.Create(new JsonArray(roles.Select(r => (JsonNode)r.DeepClone()).ToArray())),
        });

    public Task<HttpResponseMessage> CreateUserAsync(HttpClient client, object user) =>
        client.PostAsJsonAsync($"{AdminUrl}/users", user);

    public Task<HttpResponseMessage> DeleteUserAsync(HttpClient client, string userId) =>
        client.DeleteAsync($"{AdminUrl}/users/{userId}");

    /// <summary>The id of the user with exactly this email, or null.</summary>
    public async Task<string?> FindUserIdByEmailAsync(HttpClient client, string email)
    {
        var response = await client.GetAsync($"{AdminUrl}/users?email={Uri.EscapeDataString(email)}&exact=true");
        if (!response.IsSuccessStatusCode) return null;
        var users = await response.Content.ReadFromJsonAsync<JsonArray>() ?? [];
        return users.FirstOrDefault()?["id"]?.GetValue<string>();
    }
}

/// <summary>One outside sign-in linked to a user: the provider's alias in the realm, and who they are there.</summary>
public sealed record FederatedIdentity(string IdentityProvider, string UserId, string? UserName);
