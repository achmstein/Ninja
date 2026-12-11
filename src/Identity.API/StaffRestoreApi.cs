using System.Text.Json.Nodes;
using Ninja.Identity.API.Directory;
using Ninja.ServiceDefaults;

namespace Ninja.Identity.API;

/// <summary>
/// A staff account removed by mistake, or someone who came back: the removed
/// accounts are listed for the owner, and one is brought back with the email
/// and roles it had, or with others when those are taken or unknown.
/// </summary>
public static class StaffRestoreApi
{
    public static void MapStaffRestoreApi(this WebApplication app)
    {
        app.MapGet("/api/identity/staff/removed", async (KeycloakAdmin keycloak, UserDirectory directory, CancellationToken ct) =>
        {
            var snapshot = await directory.GetAsync(ct);
            var client = await keycloak.AuthorizedClientAsync();
            var removed = new List<RemovedStaffResponse>();
            foreach (var person in snapshot.Users.Where(u => u.RemovedStaff))
            {
                if (await keycloak.GetUserAsync(client, person.Id) is not { } user) continue;
                var attributes = user["attributes"] as JsonObject;
                removed.Add(new RemovedStaffResponse(
                    person.Id,
                    person.FirstName,
                    person.LastName,
                    First(attributes, UserAttributes.RemovedEmail),
                    DateTime.TryParse(First(attributes, UserAttributes.RemovedStaff), null, System.Globalization.DateTimeStyles.RoundtripKind, out var at) ? at : null,
                    All(attributes, UserAttributes.RemovedRoles)));
            }
            return Results.Ok(removed.OrderByDescending(r => r.RemovedAt).ToList());
        })
        .WithName("GetRemovedStaff")
        .WithSummary("Staff accounts the owner removed, newest first, with the email and roles each had")
        .RequireAuthorization("Owner");

        app.MapPost("/api/identity/users/{userId}/staff/restore", async (
            string userId, RestoreStaffRequest request, KeycloakAdmin keycloak, UserDirectory directory, StaffAccounts staff, CancellationToken ct) =>
        {
            var client = await keycloak.AuthorizedClientAsync();
            var user = await keycloak.GetUserAsync(client, userId);
            if (user is null)
                return Results.NotFound(new { message = "User not found" });
            var attributes = user["attributes"] as JsonObject ?? [];
            if (First(attributes, UserAttributes.RemovedStaff) is null)
                return Results.BadRequest(new { message = "This account was not removed." });

            // The roles it had, unless the owner picks others; an account removed before they were kept needs a pick
            string[] wanted;
            if (!string.IsNullOrWhiteSpace(request.Role))
            {
                var role = request.Role.Trim();
                if (!RoleNames.Creatable.Contains(role))
                    return Results.BadRequest(new { message = $"role must be {string.Join(", ", RoleNames.Creatable[..^1])} or {RoleNames.Creatable[^1]}" });
                if (request.IsOwner && role != RoleNames.Admin)
                    return Results.BadRequest(new { message = "only an Admin can be made Owner" });
                wanted = request.IsOwner ? [role, RoleNames.Owner] : [role];
            }
            else
            {
                wanted = All(attributes, UserAttributes.RemovedRoles).Where(r => RoleNames.Staff.Contains(r)).ToArray();
                if (wanted.Length == 0)
                    return Results.BadRequest(new { message = "Pick the role to give back." });
            }

            var email = (string.IsNullOrWhiteSpace(request.Email) ? First(attributes, UserAttributes.RemovedEmail) : request.Email)?.Trim().ToLowerInvariant();
            if (email is null || !StaffApi.IsSignInEmail(email))
                return Results.BadRequest(new { message = "Give the email it signs in with." });

            attributes.Remove(UserAttributes.RemovedStaff);
            attributes.Remove(UserAttributes.RemovedEmail);
            attributes.Remove(UserAttributes.RemovedRoles);
            user["attributes"] = attributes;
            user["email"] = email;
            user["username"] = email;
            user["emailVerified"] = true;
            user["enabled"] = true;
            var saved = await keycloak.PutUserAsync(client, userId, user);
            if (saved.StatusCode == System.Net.HttpStatusCode.Conflict)
                return Results.Conflict(new { message = $"{email} is used by another account now. Give another email." });
            if (!saved.IsSuccessStatusCode)
                return Results.Problem($"The account could not be brought back: {await saved.Content.ReadAsStringAsync(ct)}", statusCode: (int)saved.StatusCode);

            var mappings = new List<JsonObject>();
            foreach (var name in wanted)
            {
                if (await keycloak.GetRealmRoleAsync(client, name) is not { } found)
                    return Results.Problem($"{name} role not found in realm.", statusCode: 500);
                mappings.Add(found);
            }
            var given = await keycloak.AssignRealmRolesAsync(client, userId, mappings);
            if (!given.IsSuccessStatusCode)
                return Results.Problem($"The roles could not be given back: {await given.Content.ReadAsStringAsync(ct)}", statusCode: (int)given.StatusCode);

            // The till and the rider app learn the account is back
            await staff.AnnounceAsync(userId, ct);
            await directory.RefreshAsync(ct);
            return Results.Ok(new { email, roles = wanted });
        })
        .WithName("RestoreStaff")
        .WithSummary("Bring back a removed staff account, with the email and roles it had or others given here")
        .RequireAuthorization("Owner");
    }

    private static string? First(JsonObject? attributes, string key)
        => attributes?[key] is JsonArray { Count: > 0 } values ? (string?)values[0] : null;

    private static string[] All(JsonObject? attributes, string key)
        => attributes?[key] is JsonArray values ? values.Select(v => (string?)v).OfType<string>().ToArray() : [];
}

/// <summary>A removed staff account as the owner sees it in the list to bring back from.</summary>
public record RemovedStaffResponse(string Id, string? FirstName, string? LastName, string? Email, DateTime? RemovedAt, string[] Roles);

/// <summary>Role and email are optional: left out, the account comes back as it was.</summary>
public record RestoreStaffRequest(string? Role = null, bool IsOwner = false, string? Email = null);
