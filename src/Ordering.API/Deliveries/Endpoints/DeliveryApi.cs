#nullable enable
using Ninja.ServiceDefaults;

namespace Ninja.Ordering.API.Deliveries;

/// <summary>
/// The business's own delivery: what a delivery here would cost, the
/// customer's saved addresses, the till's board and its riders, and the
/// rider app's list and its buttons. Thin: each endpoint reads the request,
/// sends a command or asks a query, and says the answer; the rules live in
/// the aggregate, <see cref="IDeliveryPolicy"/> and the step commands.
/// The endpoints are split by concern across DeliveryApi.*.cs.
/// </summary>
public static partial class DeliveryApi
{
    internal static RouteGroupBuilder MapDeliveryRoutes(this RouteGroupBuilder orders)
    {
        // What starts new work answers 402 while the business does not
        // deliver (not bought, or switched off), as the gateway does on a stack
        // whose plan leaves it out. Deliveries already under way can still be
        // finished: the board, the rider's list and every step after "given to
        // a rider" stay open, so a switch-off mid-shift strands nothing.
        var newWork = orders.MapGroup(string.Empty).AddEndpointFilter(DeliveryOnAsync);

        // The tray asks before the customer orders: the branch's answer for this pin
        orders.MapGet("/delivery/quote", GetDeliveryQuoteAsync)
            .WithName("GetDeliveryQuote")
            .WithSummary("Whether the branch delivers to a point, and what it asks")
            .WithDescription("For the branch in X-Branch-Id: whether it delivers right now, whether the point is within its radius, how far it is, the fee and the minimum order. The order itself is held to the same answer. Rate limited.")
            .AllowAnonymous()
            .RequireRateLimiting(DeliveryModule.QuotePolicy);

        // The address picks the branch: the customer never chooses one to be delivered from
        orders.MapGet("/delivery/resolve", ResolveDeliveryBranchAsync)
            .WithName("ResolveDeliveryBranch")
            .WithSummary("Which branches deliver to a point, nearest first")
            .WithDescription("Every branch that delivers right now and whose radius takes the point in, nearest first, with how far it is, the fee and the minimum order. No X-Branch-Id: the app moves the order to the first it lists. Rate limited.")
            .AllowAnonymous()
            .RequireRateLimiting(DeliveryModule.QuotePolicy);

        newWork.MapGet("/addresses", GetAddressesAsync)
            .WithName("GetMyAddresses")
            .WithSummary("The signed-in customer's saved delivery addresses, latest first");

        newWork.MapPost("/addresses", SaveAddressAsync)
            .WithName("AddMyAddress")
            .WithSummary("Save a delivery address for the signed-in customer");

        newWork.MapPut("/addresses/{addressId:int}", UpdateAddressAsync)
            .WithName("UpdateMyAddress")
            .WithSummary("Change one of the signed-in customer's saved addresses");

        newWork.MapDelete("/addresses/{addressId:int}", DeleteAddressAsync)
            .WithName("DeleteMyAddress")
            .WithSummary("Forget one of the signed-in customer's saved addresses");

        // The admin putting right what a customer saved (a wrong street, an old flat)
        newWork.MapGet("/customers/{customerId}/addresses", GetCustomerAddressesAsync)
            .WithName("GetCustomerAddresses")
            .WithSummary("A customer's saved delivery addresses, latest first (admin)")
            .RequireAuthorization("Admin");

        newWork.MapPut("/customers/{customerId}/addresses/{addressId:int}", UpdateCustomerAddressAsync)
            .WithName("UpdateCustomerAddress")
            .WithSummary("Correct one of a customer's saved addresses (admin)")
            .RequireAuthorization("Admin");

        newWork.MapDelete("/customers/{customerId}/addresses/{addressId:int}", DeleteCustomerAddressAsync)
            .WithName("DeleteCustomerAddress")
            .WithSummary("Forget one of a customer's saved addresses (admin)")
            .WithDescription("Deliveries already made keep the address they went to.")
            .RequireAuthorization("Admin");

        // The till taking a delivery over the phone
        newWork.MapGet("/delivery/till-quote", GetTillDeliveryQuoteAsync)
            .WithName("GetTillDeliveryQuote")
            .WithSummary("What a delivery the till takes over the phone asks, with or without a pin (staff)")
            .WithDescription("The branch's fee, minimum and radius even while customers' orders are paused. With a location the caller shared (a Google Maps link, short or long, or coordinates), the pin read from it, how far it is and whether it is within the radius. Without one, InRange is true: the cashier knows the streets.")
            .RequireAuthorization("Pos");

        // The call centre: the caller's address picks the branch that cooks
        newWork.MapGet("/delivery/resolve-staff", ResolveDeliveryBranchForStaffAsync)
            .WithName("ResolveDeliveryBranchForStaff")
            .WithSummary("Which branches would deliver to a caller, nearest first, paused ones flagged (staff)")
            .WithDescription("For the call centre, which answers for no branch: from a location the caller shared (a Google Maps link, short or long, or coordinates) or a latitude and longitude, every branch whose area takes the pin in, nearest first, with how far it is, the fee, the minimum and whether it paused its customers' orders (a phone order may still go there). LocationRead is false when a location was given and no point could be read from it.")
            .RequireAuthorization("Pos");

        newWork.MapGet("/delivery/known-addresses", GetKnownAddressesAsync)
            .WithName("GetKnownDeliveryAddresses")
            .WithSummary("Where a caller has asked to be delivered before (staff)")
            .WithDescription("A customer account's saved addresses, then the addresses this branch's earlier deliveries went to, for that account or that phone number; latest first, each address once. Every read is logged by who asked; rate limited.")
            .RequireAuthorization("Pos")
            .RequireRateLimiting(DeliveryModule.KnownAddressesPolicy);

        // The till: the branch's deliveries, its riders, and who takes what
        orders.MapGet("/deliveries", GetDeliveriesAsync)
            .WithName("GetDeliveries")
            .WithSummary("The branch's deliveries, for the till's board (staff)")
            .WithDescription("Confirmed, not voided delivery orders from the last two days: those still open (cash not in, bill not settled), and those finished in the last day. At most a page's worth.")
            .RequireAuthorization("Pos");

        orders.MapGet("/riders", GetRidersAsync)
            .WithName("GetRiders")
            .WithSummary("The branch's riders, on duty first (staff)")
            .WithDescription("Every enabled rider account given the branch, as Identity announced them, with whether their app has ever checked in (signedIn), whether they are on duty here, when the app was last heard from, and how many deliveries they have out.")
            .RequireAuthorization("Pos");

        // The admin's Riders page: who is working now, and each rider's deliveries over time
        orders.MapGet("/riders/overview", GetRidersOverviewAsync)
            .WithName("GetRidersOverview")
            .WithSummary("The branch's riders now, with their day so far (admin)")
            .WithDescription("Every rider account given the branch (disabled ones said so): Online (on duty here and heard from lately), Quiet (on duty here, not heard from lately) or Off; when last heard from; what they have out; what they delivered, failed and handed in since the start of the caller's day (tzOffsetMinutes as JavaScript's getTimezoneOffset). Online first.")
            .RequireAuthorization("Admin");

        orders.MapGet("/riders/{userId}/deliveries", GetRiderDeliveriesAsync)
            .WithName("GetRiderDeliveries")
            .WithSummary("A rider's deliveries at the branch over a window, newest first (admin)")
            .WithDescription("Every delivery given to the rider in [from, to) (UTC, by when it was given; by default the last week, at most 93 days), a page at a time. One taken from them before it left still shows, as TakenBack or GivenToOther with when and to whom. The window's figures (delivered, failed, brought back, cash handed in and its difference from what was due, average minutes from leaving to handing over) count only the deliveries that stayed theirs.")
            .RequireAuthorization("Admin");

        orders.MapGet("/{orderId:int}/delivery/timeline", GetDeliveryTimelineAsync)
            .WithName("GetDeliveryTimeline")
            .WithSummary("Every step of one delivery, in order: who had it, what was done, by whom (staff)")
            .WithDescription("Given, taken back, given to another, out, delivered, could not be delivered (and why), brought back, cash counted in (and how much); each with when, the rider, and the account that took the step (the rider, or the till for them). A delivery at another branch is not found.")
            .RequireAuthorization("Pos");

        newWork.MapPut("/{orderId:int}/delivery/rider", AssignRiderAsync)
            .WithName("AssignDeliveryRider")
            .WithSummary("Give a delivery to a rider, or to another before it leaves (staff)")
            .WithDescription("The rider must be one of the branch's riders (code rider.unknown otherwise); their name is Ordering's own record of them.")
            .RequireAuthorization("Pos");

        orders.MapDelete("/{orderId:int}/delivery/rider", UnassignRiderAsync)
            .WithName("UnassignDeliveryRider")
            .WithSummary("Take a delivery back from its rider before it leaves (staff)")
            .RequireAuthorization("Pos");

        orders.MapPut("/{orderId:int}/delivery/cash-in", CashInAsync)
            .WithName("HandInDeliveryCash")
            .WithSummary("The rider handed the cash in: the bill is settled in cash (staff)")
            .WithDescription("With the amount the till counted; the board shows it against the total.")
            .RequireAuthorization("Pos");

        orders.MapPut("/deliveries/cash-in", CashInManyAsync)
            .WithName("HandInRiderCash")
            .WithSummary("A rider handed in the cash for several deliveries at once: each bill is settled in cash (staff)")
            .WithDescription("Each delivery with the amount the till counted for it, at most 100. All or nothing: one not found here, not delivered yet or settled another way refuses the lot (its code says why), and nothing is counted in. A delivery whose cash is in already is passed over, as a repeated tap is.")
            .RequireAuthorization("Pos");

        orders.MapPut("/{orderId:int}/delivery/returned", MarkReturnedAsync)
            .WithName("MarkDeliveryReturned")
            .WithSummary("The rider brought the order back to the branch (staff)")
            .WithDescription("After it failed, or instead of handing it over. The till may then cancel the order.")
            .RequireAuthorization("Pos");

        // The rider app
        orders.MapGet("/deliveries/mine", GetMyDeliveriesAsync)
            .WithName("GetMyDeliveries")
            .WithSummary("The deliveries given to the signed-in rider")
            .WithDescription("Those still to go, then those finished in the last day.")
            .RequireAuthorization("Rider");

        orders.MapPut("/{orderId:int}/delivery/out", MarkOutAsync)
            .WithName("MarkDeliveryOut")
            .WithSummary("The rider left with it")
            .WithDescription("Said by the rider, for a delivery given to them; or by the till for its rider, when their phone cannot.")
            .RequireAuthorization("DeliveryProgress");

        orders.MapPut("/{orderId:int}/delivery/delivered", MarkDeliveredAsync)
            .WithName("MarkDeliveryDelivered")
            .WithSummary("The customer has it")
            .WithDescription("Said by the rider, for a delivery given to them; or by the till for its rider, when their phone cannot.")
            .RequireAuthorization("DeliveryProgress");

        orders.MapPut("/{orderId:int}/delivery/failed", MarkFailedAsync)
            .WithName("MarkDeliveryFailed")
            .WithSummary("It could not be handed over, and why")
            .WithDescription("Only on the way. Said by the rider, for a delivery given to them; or by the till for its rider.")
            .RequireAuthorization("DeliveryProgress");

        orders.MapPut("/riders/me", SetMyRiderStatusAsync)
            .WithName("SetMyRiderStatus")
            .WithSummary("The rider is on duty or off, at the branch in X-Branch-Id")
            .WithDescription("Sent when the rider starts and stops, and now and then while the app is open, so the till knows who it can give a delivery to. Kept only for a rider's own account.")
            .RequireAuthorization("Rider");

        orders.MapPut("/riders/me/location", ReportMyLocationAsync)
            .WithName("ReportMyRiderLocation")
            .WithSummary("Where the rider's phone is, while they have a delivery on the way")
            .WithDescription("Sent about every 20 seconds while a delivery is out. Kept as the rider's last spot only, never on an order; each customer is told how far along their delivery is when it moved ten points or more, and once when the rider is near. Answers how many deliveries the rider has out: at 0 the phone stops sending.")
            .RequireAuthorization("Rider");

        // The customer following their delivery
        orders.MapPut("/{orderId:int}/delivery/coming", CustomerComingAsync)
            .WithName("SayComingDown")
            .WithSummary("The customer is coming down to meet the rider")
            .WithDescription("For the customer's own delivery (their account, or the X-Guest-Id it was ordered under), only while it is on the way (code delivery.not_out otherwise). The rider is told. A second call changes nothing.")
            .AllowAnonymous();

        orders.MapGet("/{orderId:int}/delivery/live", GetDeliveryLiveAsync)
            .WithName("GetDeliveryLive")
            .WithSummary("A delivery as the customer's live card reads it")
            .WithDescription("For the customer's own delivery (their account, or the X-Guest-Id it was ordered under): its stage, who is bringing it and their number while they are, how far along it is and about how many minutes are left. Never where the rider is.")
            .AllowAnonymous();

        // A caller on the phone shares their location through a link the till sends
        orders.MapLocationShareRoutes();

        return orders;
    }

    private static async ValueTask<object?> DeliveryOnAsync(EndpointFilterInvocationContext invocation, EndpointFilterDelegate next)
    {
        var features = invocation.HttpContext.RequestServices.GetRequiredService<IBranchSettingsQueries>();
        return await features.IsDeliveryOnAsync()
            ? await next(invocation)
            : OrderingProblems.Of(OrderingProblems.ModuleOff, "This business does not deliver.");
    }
}
