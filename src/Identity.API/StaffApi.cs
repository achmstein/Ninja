using System.Text.Json.Nodes;
using Ninja.EventBus.Abstractions;
using Ninja.Identity.API.Directory;
using Ninja.Identity.API.IntegrationEvents;
using Ninja.ServiceDefaults;

namespace Ninja.Identity.API;

/// <summary>
/// What an owner fixes on a staff account after it was made: the role it was
/// hired into (and whether it owns the place), the email it signs in with,
/// and taking it away altogether. The business always keeps one owner who
/// can sign in.
/// </summary>
public static class StaffApi
{
    /// <summary>Where a removed account's address is parked, so its real one is free to use again.</summary>
    public const string RemovedDomain = "removed.invalid";

    public static void MapStaffApi(this WebApplication app)
    {
        // The role a staff account works in, and whether it is an owner. Its sessions end, so the next sign-in carries it
        app.MapPut("/api/identity/users/{userId}/role", async (
            string userId, StaffRoleRequest request, KeycloakAdmin keycloak, UserDirectory directory, StaffAccounts staff, CancellationToken ct) =>
        {
            var role = (request.Role ?? "").Trim();
            if (!RoleNames.Creatable.Contains(role))
                return Results.BadRequest(new { message = $"role must be {string.Join(", ", RoleNames.Creatable[..^1])} or {RoleNames.Creatable[^1]}" });
            if (request.IsOwner && role != RoleNames.Admin)
                return Results.BadRequest(new { message = "only an Admin can be made Owner" });

            var client = await keycloak.AuthorizedClientAsync();
            if (await keycloak.GetUserAsync(client, userId) is null)
                return Results.NotFound(new { message = "User not found" });

            var held = (await keycloak.GetUserRealmRolesAsync(client, userId)).Where(r => RoleNames.Staff.Contains(r)).ToList();
            if (held.Count == 0)
                return Results.BadRequest(new { message = "This is not a staff account." });

            var wanted = request.IsOwner ? new[] { role, RoleNames.Owner } : [role];
            var giving = wanted.Except(held).ToList();
            var taking = held.Except(wanted).ToList();
            if (giving.Count == 0 && taking.Count == 0)
                return Results.Ok(new { roles = wanted });

            if (taking.Contains(RoleNames.Owner) && !await AnotherOwnerAsync(directory, userId, ct))
                return Results.Conflict(new { message = "This is the only owner. Make someone else an owner first." });

            // Given before taken: a failure in between leaves the account with more than it should hold, never with nothing
            foreach (var (names, give) in new[] { (giving, true), (taking, false) })
            {
                if (names.Count == 0) continue;
                var mappings = new List<JsonObject>();
                foreach (var name in names)
                {
                    if (await keycloak.GetRealmRoleAsync(client, name) is not { } found)
                        return Results.Problem($"{name} role not found in realm.", statusCode: 500);
                    mappings.Add(found);
                }
                var changed = give
                    ? await keycloak.AssignRealmRolesAsync(client, userId, mappings)
                    : await keycloak.RemoveRealmRolesAsync(client, userId, mappings);
                if (!changed.IsSuccessStatusCode)
                    return Results.Problem($"The role could not be changed: {await changed.Content.ReadAsStringAsync(ct)}", statusCode: (int)changed.StatusCode);
            }

            await keycloak.LogoutUserAsync(client, userId);
            await staff.AnnounceAsync(userId, ct);
            await directory.RefreshAsync(ct);
            return Results.Ok(new { roles = wanted });
        }).RequireAuthorization("Owner");

        // The address a staff account signs in with: typed wrong when it was made, or the person's own changed
        app.MapPut("/api/identity/users/{userId}/email", async (
            string userId, StaffEmailRequest request, KeycloakAdmin keycloak, CancellationToken ct) =>
        {
            var email = (request.Email ?? "").Trim().ToLowerInvariant();
            if (!IsSignInEmail(email))
                return Results.BadRequest(new { message = "That is not an email address." });

            var client = await keycloak.AuthorizedClientAsync();
            var user = await keycloak.GetUserAsync(client, userId);
            if (user is null)
                return Results.NotFound(new { message = "User not found" });
            if (!(await keycloak.GetUserRealmRolesAsync(client, userId)).Any(r => RoleNames.Staff.Contains(r)))
                return Results.BadRequest(new { message = "This is not a staff account." });

            // The whole person goes back: Keycloak drops any profile field the payload leaves out
            user["email"] = email;
            user["username"] = email;
            user["emailVerified"] = true;
            var saved = await keycloak.PutUserAsync(client, userId, user);
            if (saved.StatusCode == System.Net.HttpStatusCode.Conflict)
                return Results.Conflict(new { message = "Username or email already exists" });
            if (!saved.IsSuccessStatusCode)
                return Results.Problem($"The email could not be changed: {await saved.Content.ReadAsStringAsync(ct)}", statusCode: (int)saved.StatusCode);

            return Results.Ok(new { email });
        }).RequireAuthorization("Owner");

        // Someone who left, or an account made by mistake: off every list, signed out, and its email free for a new account.
        // The account itself is kept in Keycloak, switched off, so what it did still has a name
        app.MapDelete("/api/identity/users/{userId}/staff", async (
            string userId, HttpContext http, KeycloakAdmin keycloak, UserDirectory directory, StaffAccounts staff, CancellationToken ct) =>
        {
            if (userId == http.User.GetUserId())
                return Results.BadRequest(new { message = "You cannot remove your own account." });

            var client = await keycloak.AuthorizedClientAsync();
            var user = await keycloak.GetUserAsync(client, userId);
            if (user is null)
                return Results.NotFound(new { message = "User not found" });

            var held = (await keycloak.GetUserRealmRolesAsync(client, userId)).Where(r => RoleNames.Staff.Contains(r)).ToList();
            if (held.Count == 0)
                return Results.BadRequest(new { message = "This is not a staff account." });
            if (held.Contains(RoleNames.Owner) && !await AnotherOwnerAsync(directory, userId, ct))
                return Results.Conflict(new { message = "This is the only owner. Make someone else an owner first." });

            // Switched off and parked first, so a failure after it leaves nobody able to sign in with roles they should not hold
            var attributes = user["attributes"] as JsonObject ?? [];
            user["attributes"] = attributes;
            attributes[UserAttributes.RemovedStaff] = new JsonArray(DateTime.UtcNow.ToString("O"));
            if ((string?)user["email"] is { Length: > 0 } was)
                attributes[UserAttributes.RemovedEmail] = new JsonArray(was);
            // What it was hired as, so bringing it back gives the same
            attributes[UserAttributes.RemovedRoles] = new JsonArray(held.Select(r => (JsonNode)JsonValue.Create(r)!).ToArray());
            // The number is free again too: the till finds a customer by it
            attributes.Remove("phoneNumber");
            var parked = $"removed-{userId}@{RemovedDomain}";
            user["email"] = parked;
            user["username"] = parked;
            user["enabled"] = false;
            var saved = await keycloak.PutUserAsync(client, userId, user);
            if (!saved.IsSuccessStatusCode)
                return Results.Problem($"The account could not be removed: {await saved.Content.ReadAsStringAsync(ct)}", statusCode: (int)saved.StatusCode);
            await keycloak.LogoutUserAsync(client, userId);

            var mappings = new List<JsonObject>();
            foreach (var name in held)
            {
                if (await keycloak.GetRealmRoleAsync(client, name) is { } found) mappings.Add(found);
            }
            await keycloak.RemoveRealmRolesAsync(client, userId, mappings);

            // No roles, switched off: a rider's phone stops ringing, the till forgets the cashier
            await staff.AnnounceGoneAsync(userId);
            // The lists the owner is looking at are right when this answers, not a moment later
            await directory.RefreshAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization("Owner");
    }

    /// <summary>An address a staff account can sign in with: one @, something either side, not a stand-in or a parked one.</summary>
    internal static bool IsSignInEmail(string email)
    {
        var at = email.IndexOf('@');
        return at > 0 && at == email.LastIndexOf('@') && at < email.Length - 1 && !email.Any(char.IsWhiteSpace)
            && !CounterCustomer.IsStandInEmail(email) && !email.EndsWith("@" + RemovedDomain, StringComparison.Ordinal);
    }

    /// <summary>Whether someone else who can sign in is an owner. Read fresh: the answer guards the business's last key.</summary>
    private static async Task<bool> AnotherOwnerAsync(UserDirectory directory, string userId, CancellationToken ct)
    {
        await directory.RefreshAsync(ct);
        var snapshot = await directory.GetAsync(ct);
        return snapshot.Search(null, [RoleNames.Owner], []).Any(u => u.Enabled && u.Id != userId);
    }
}

public record StaffRoleRequest(string? Role, bool IsOwner = false);

public record StaffEmailRequest(string? Email);
