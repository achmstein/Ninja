using System.Text.Json.Nodes;
using Ninja.EventBus.Abstractions;
using Ninja.Identity.API.Directory;
using Ninja.Identity.API.IntegrationEvents;
using Ninja.ServiceDefaults;

namespace Ninja.Identity.API;

/// <summary>
/// One person who signed up twice (two emails, or once at the counter and
/// once in the app) is two accounts, each with its own tab, points and
/// orders. The owner names the one to keep; the other is switched off and
/// signed out, its phone goes to the kept account when that one has none,
/// and every service is told to move what it kept under the first to the
/// second. It cannot be undone: two histories become one.
///
/// A customer does it to themselves by proving a number that already has an
/// account (in by Google or Apple, then the number's code): theirs folds into
/// the number's, and their Google or Apple opens it from then on.
/// </summary>
public static class CustomerMergeApi
{
    private sealed class MergeLog;

    public static void MapCustomerMerge(this WebApplication app)
    {
        app.MapPost("/api/identity/users/{userId}/merge-into/{intoUserId}", async (
            string userId, string intoUserId, HttpContext http, KeycloakAdmin keycloak, UserDirectory directory, IEventBus eventBus, ILogger<MergeLog> logger) =>
        {
            var client = await keycloak.AuthorizedClientAsync();
            return await MergeAsync(client, keycloak, directory, eventBus, logger, userId, intoUserId, http.User.GetUserId());
        }).RequireAuthorization("Owner");

        // The caller's own account into the account of the number they proved a moment ago. Keycloak answered
        // "merge" to their code and kept the proof where only Identity reads it; it is taken once
        app.MapPost("/api/identity/me/merge-into-proved", async (
            HttpContext http, KeycloakAdmin keycloak, UserDirectory directory, IEventBus eventBus, ILogger<MergeLog> logger) =>
        {
            var userId = http.User.GetUserId();
            if (string.IsNullOrEmpty(userId)) return Results.Unauthorized();

            var client = await keycloak.AuthorizedClientAsync();
            var intoUserId = await keycloak.TakeMergeProofAsync(client, userId);
            if (intoUserId is null)
                return Results.BadRequest(new { message = "Prove the number again.", code = "no_proof" });
            if (intoUserId == userId)
                return Results.BadRequest(new { message = "The number is already this account's.", code = "self" });

            var links = await keycloak.GetFederatedIdentitiesAsync(client, userId);
            var merged = await MergeAsync(client, keycloak, directory, eventBus, logger, userId, intoUserId, userId);
            if (merged is not IStatusCodeHttpResult { StatusCode: StatusCodes.Status200OK }) return merged;

            // Their Google or Apple opens the kept account from now on; a link is unique, so it leaves the spare first.
            // The kept account's own link to the same provider stays, and this one is then let go
            var keptLinks = await keycloak.GetFederatedIdentitiesAsync(client, intoUserId);
            foreach (var link in links)
            {
                await keycloak.RemoveFederatedIdentityAsync(client, userId, link.IdentityProvider);
                if (keptLinks.Any(k => k.IdentityProvider == link.IdentityProvider))
                {
                    logger.LogInformation("Folded {From} into {Into}; the kept account has its own {Provider}", userId, intoUserId, link.IdentityProvider);
                    continue;
                }
                var moved = await keycloak.AddFederatedIdentityAsync(client, intoUserId, link);
                if (!moved.IsSuccessStatusCode)
                    logger.LogWarning("Folded {From} into {Into}, but {Provider} did not move: {Status}", userId, intoUserId, link.IdentityProvider, (int)moved.StatusCode);
            }
            return merged;
        }).RequireAuthorization();
    }

    /// <summary>The merge itself, whoever asked for it: <paramref name="userId"/> into <paramref name="intoUserId"/>.</summary>
    public static async Task<IResult> MergeAsync(
        HttpClient client, KeycloakAdmin keycloak, UserDirectory directory, IEventBus eventBus, ILogger logger,
        string userId, string intoUserId, string? actor)
    {
        if (string.IsNullOrWhiteSpace(userId) || string.IsNullOrWhiteSpace(intoUserId) || userId == intoUserId)
            return Results.BadRequest(new { message = "Choose two different customers." });

        var from = await keycloak.GetUserAsync(client, userId);
        var into = await keycloak.GetUserAsync(client, intoUserId);
        if (from is null || into is null)
            return Results.NotFound(new { message = "Customer not found" });

        // Staff sign in from the same directory; a login is not a customer to fold into another
        foreach (var id in new[] { userId, intoUserId })
        {
            var roles = await keycloak.GetUserRealmRolesAsync(client, id);
            if (roles.Any(RoleNames.Staff.Contains))
                return Results.BadRequest(new { message = "A staff account cannot be merged.", code = "staff" });
        }
        if (into["enabled"]?.GetValue<bool>() == false)
            return Results.BadRequest(new { message = "The account to keep is disabled; enable it first.", code = "disabled" });

        // The kept account takes the other's phone when it has none: the till finds people by it
        var fromPhone = Phone(from);
        var movePhone = fromPhone is not null && Phone(into) is null;

        from["enabled"] = false;
        // Noted on the duplicate, so the till leaves it out of a search and a lookup of its number finds the kept one
        var fromAttributes = from["attributes"] as JsonObject ?? [];
        from["attributes"] = fromAttributes;
        fromAttributes[UserAttributes.MergedInto] = new JsonArray(intoUserId);
        if (movePhone) fromAttributes.Remove("phoneNumber");
        var switchedOff = await keycloak.PutUserAsync(client, userId, from);
        if (!switchedOff.IsSuccessStatusCode)
            return Results.Problem($"The account could not be switched off: {await switchedOff.Content.ReadAsStringAsync()}", statusCode: (int)switchedOff.StatusCode);
        await keycloak.LogoutUserAsync(client, userId);

        if (movePhone)
        {
            var attributes = into["attributes"] as JsonObject ?? [];
            attributes["phoneNumber"] = new JsonArray(fromPhone);
            into["attributes"] = attributes;
            var phoned = await keycloak.PutUserAsync(client, intoUserId, into);
            // The merge stands without it: the phone can be typed onto the kept account by hand
            if (!phoned.IsSuccessStatusCode)
                logger.LogWarning("Merged {From} into {Into}, but the phone did not move: {Status}", userId, intoUserId, (int)phoned.StatusCode);
            else
                await eventBus.PublishAsync(UserProfileUpdatedIntegrationEvent.From(intoUserId, into));
        }

        var name = PersonName.Display((string?)into["firstName"], (string?)into["lastName"]);
        await eventBus.PublishAsync(new CustomersMergedIntegrationEvent(userId, intoUserId, name));
        directory.ScheduleRefresh();
        logger.LogInformation("Customer {From} merged into {Into} by {Actor}", userId, intoUserId, actor);
        return Results.Ok(new { mergedInto = intoUserId, phoneMoved = movePhone });
    }

    private static string? Phone(JsonObject user)
    {
        var phone = (string?)((user["attributes"] as JsonObject)?["phoneNumber"] as JsonArray)?.FirstOrDefault();
        return string.IsNullOrWhiteSpace(phone) ? null : phone.Trim();
    }
}
