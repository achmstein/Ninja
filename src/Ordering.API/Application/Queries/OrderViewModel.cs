#nullable enable
using Ninja.Ordering.Domain.Seedwork;

namespace Ninja.Ordering.API.Application.Queries;

public record Orderitem
{
    public LocalizedText ProductName { get; init; } = new();
    public int Units { get; init; }
    public double UnitPrice { get; init; }
    public string? PictureUrl { get; init; }
    public LocalizedText? CustomizationsDescription { get; init; }
    public string? SpecialInstructions { get; init; }
    /// <summary>The menu item, so the customer can have the same again</summary>
    public int ProductId { get; init; }
    /// <summary>The options chosen on it, by id</summary>
    public List<int>? OptionIds { get; init; }
}

public record OrderRatingDto
{
    public int RatingValue { get; init; }
    public string? Comment { get; init; }
    public DateTime CreatedAt { get; init; }
}

/// <summary>
/// What a delivery platform said about its order, as staff read it: the code
/// the rider asks for, how it leaves, when the rider comes, and — only when
/// the business's own rider takes it — where to. The platform's addresses stay
/// out.
/// </summary>
public record PlatformOrderView
{
    /// <summary>"Talabat".</summary>
    public string Name { get; init; } = string.Empty;
    public string Code { get; init; } = string.Empty;
    public string? ShortCode { get; init; }
    /// <summary>"PlatformDelivery", "VendorDelivery" or "Pickup".</summary>
    public string Expedition { get; init; } = string.Empty;
    public DateTime? RiderPickupAt { get; init; }
    public DateTime? DueAt { get; init; }
    public string? DeliveryAddress { get; init; }
    public bool PaidOnline { get; init; }
    public decimal? CollectFromCustomer { get; init; }
    /// <summary>Why it was turned down here, in the platform's words.</summary>
    public string? RejectReason { get; init; }
    /// <summary>The platform cancelled it.</summary>
    public DateTime? CancelledAt { get; init; }
    public DateTime? PickedUpAt { get; init; }

    public static PlatformOrderView? From(PlatformOrder? p) => p is null ? null : new()
    {
        Name = p.Name,
        Code = p.Code,
        ShortCode = p.ShortCode,
        Expedition = p.Expedition.ToString(),
        RiderPickupAt = p.RiderPickupAt,
        DueAt = p.DueAt,
        DeliveryAddress = p.DeliveryAddress,
        PaidOnline = p.PaidOnline,
        CollectFromCustomer = p.CollectFromCustomer,
        RejectReason = p.RejectReason,
        CancelledAt = p.CancelledAt,
        PickedUpAt = p.PickedUpAt,
    };
}

/// <summary>
/// The business's own delivery of an order, as the customer and the order
/// lists read it: where it goes, what it adds, where it has got to and who
/// has it, by name. Nothing internal: no account ids.
/// </summary>
public record DeliveryView
{
    /// <summary>The pin; null for an address the till took over the phone, found by its words.</summary>
    public double? Latitude { get; init; }
    public double? Longitude { get; init; }
    /// <summary>
    /// Where the pin came from, which says how far to trust it: "Customer" (their own GPS in the app),
    /// "Shared" (the caller shared it through the till's link), "Rider" (where a rider found this door
    /// before), "Search" (found on the map at the till: near, not the door) or "None" (no pin).
    /// </summary>
    public string PinSource { get; init; } = nameof(DeliveryPinSource.None);
    public string Address { get; init; } = string.Empty;
    public string? Building { get; init; }
    public string? Floor { get; init; }
    public string? Apartment { get; init; }
    public string? Directions { get; init; }
    /// <summary>The number the rider calls at the door.</summary>
    public string Phone { get; init; } = string.Empty;
    public decimal Fee { get; init; }
    public int? DistanceMeters { get; init; }
    /// <summary>The branch's named delivery area it goes to ("Maadi Degla"), as it was when the order was placed; null when in none.</summary>
    public LocalizedText? ZoneName { get; init; }
    /// <summary>About how many minutes that area said a delivery there takes; null when unsaid.</summary>
    public int? EtaMinutes { get; init; }
    /// <summary>"Waiting", "Assigned", "OnTheWay", "Delivered", "Failed" or "Returned".</summary>
    public string Stage { get; init; } = string.Empty;
    public string? RiderName { get; init; }
    /// <summary>The number to ring whoever is bringing it (the rider's own, or the courier's), from being given it until it is handed over; null otherwise, or when none is kept.</summary>
    public string? RiderPhone { get; init; }
    /// <summary>The rider has been near the door.</summary>
    public bool Nearby { get; init; }
    /// <summary>The customer said they are coming down to meet the rider.</summary>
    public bool CustomerComing { get; init; }
    /// <summary>The courier company that has it instead of a rider; null while a rider has it, or nobody.</summary>
    public string? CourierProvider { get; init; }
    /// <summary>The courier the company sent, when it said.</summary>
    public string? CourierName { get; init; }
    public DateTime? AssignedAt { get; init; }
    public DateTime? OutAt { get; init; }
    public DateTime? DeliveredAt { get; init; }
    /// <summary>It could not be handed over.</summary>
    public DateTime? FailedAt { get; init; }
    /// <summary>The rider brought it back to the branch.</summary>
    public DateTime? ReturnedAt { get; init; }
    /// <summary>The till took the rider's cash, which settled the bill.</summary>
    public DateTime? CashHandedInAt { get; init; }

    public static DeliveryView? From(Delivery? d) => d is null ? null : new()
    {
        Latitude = d.Latitude,
        Longitude = d.Longitude,
        PinSource = (d.Latitude is null ? DeliveryPinSource.None : d.PinSource).ToString(),
        Address = d.Address,
        Building = d.Building,
        Floor = d.Floor,
        Apartment = d.Apartment,
        Directions = d.Directions,
        Phone = d.Phone,
        Fee = d.Fee,
        DistanceMeters = d.DistanceMeters,
        ZoneName = d.ZoneName,
        EtaMinutes = d.EtaMinutes,
        Stage = d.Stage.ToString(),
        // The customer is told who is bringing it: a courier's name stands where a rider's would
        RiderName = d.RiderName ?? d.CourierName,
        RiderPhone = d.Stage is DeliveryStage.Assigned or DeliveryStage.OnTheWay ? d.RiderPhone ?? d.CourierPhone : null,
        Nearby = d.NearbyAt != null,
        CustomerComing = d.CustomerComingAt != null,
        CourierProvider = d.CourierProvider,
        CourierName = d.CourierName,
        AssignedAt = d.AssignedAt,
        OutAt = d.OutAt,
        DeliveredAt = d.DeliveredAt,
        FailedAt = d.FailedAt,
        ReturnedAt = d.ReturnedAt,
        CashHandedInAt = d.CashHandedInAt,
    };
}

/// <summary>
/// A delivery as the till's board and the rider app read it: the customer's
/// view, and what only staff need — whose account has it, why it failed,
/// what cash came in, and its version.
/// </summary>
public record DeliveryStaffView : DeliveryView
{
    public string? RiderUserId { get; init; }
    public string? FailureReason { get; init; }
    /// <summary>What the rider handed in, as the till counted it.</summary>
    public decimal? CashCollected { get; init; }
    public int? CourierProviderId { get; init; }
    public string? CourierPhone { get; init; }
    /// <summary>What the courier company charges the business for it.</summary>
    public decimal? CourierFee { get; init; }
    public string? CourierTrackingUrl { get; init; }
    /// <summary>A connected company's id for the job: set, its own system has it and says who it sends.</summary>
    public string? CourierJobId { get; init; }
    /// <summary>What the courier company said its courier collected; null until it said.</summary>
    public decimal? CourierCollected { get; init; }
    /// <summary>One more with every step; what the board has, to say it is behind.</summary>
    public int Version { get; init; }

    public DeliveryStaffView() { }

    private DeliveryStaffView(DeliveryView view) : base(view) { }

    public static DeliveryStaffView? ForStaff(Delivery? d) => d is null ? null : new DeliveryStaffView(From(d)!)
    {
        // Staff see the rider as the rider, and the courier on its own fields
        RiderName = d.RiderName,
        RiderUserId = d.RiderUserId,
        FailureReason = d.FailureReason,
        CashCollected = d.CashCollected,
        CourierProviderId = d.CourierProviderId,
        CourierPhone = d.CourierPhone,
        CourierFee = d.CourierFee,
        CourierTrackingUrl = d.CourierTrackingUrl,
        CourierJobId = d.CourierJobId,
        CourierCollected = d.CourierCollected,
        Version = d.Version,
    };
}

/// <summary>
/// Simplified order view model for business orders.
/// No address or payment information needed.
/// </summary>
public record Order
{
    public int OrderNumber { get; init; }
    public DateTime Date { get; init; }
    public string Status { get; init; } = string.Empty;
    public string? Description { get; init; }
    /// <summary>The Spaces place the order goes to; null for an order-ahead or a counter sale.</summary>
    public int? PlaceId { get; init; }
    /// <summary>"Room", "Table" or "Station".</summary>
    public string? PlaceKind { get; init; }
    public LocalizedText? PlaceName { get; init; }
    /// <summary>The stay the order was placed into, when ordered from a timed place.</summary>
    public int? SessionId { get; init; }
    /// <summary>Who placed the order: Customer, Guest, Pos or Talabat.</summary>
    public string Source { get; init; } = string.Empty;
    /// <summary>The cashier who rang it up at a till, by name; null for an order from the apps.</summary>
    public string? TakenByName { get; init; }
    /// <summary>The branch whose till took it and sent it here; null when it was taken where it is made.</summary>
    public int? TakenAtBranchId { get; init; }
    /// <summary>A delivery platform's details; null on every other order.</summary>
    public PlatformOrderView? Platform { get; init; }
    /// <summary>The business's own delivery: where it goes and who takes it; null on every other order.</summary>
    public DeliveryView? Delivery { get; init; }
    public string? CustomerNote { get; init; }
    /// <summary>Name a guest left at checkout; null on orders placed by a signed-in customer.</summary>
    public string? GuestName { get; init; }
    /// <summary>Phone number a guest left at checkout — the only way to reach them.</summary>
    public string? GuestPhone { get; init; }
    public List<Orderitem> OrderItems { get; set; } = new();
    public decimal Total { get; set; }
    public int PointsToRedeem { get; init; }
    public double LoyaltyDiscount { get; init; }
    /// <summary>The promo code redeemed on this order; null when none applied.</summary>
    public string? PromoCode { get; init; }
    /// <summary>What the promo code took off, already reflected in Total.</summary>
    public decimal PromoDiscount { get; init; }
    /// <summary>Paid online in the app before the business saw it: nothing is collected at the door or the counter.</summary>
    public bool PaysOnline { get; init; }
    /// <summary>An order paid ahead still waiting for its payment: when it is cancelled unpaid.</summary>
    public DateTime? PaymentDueBy { get; init; }
    /// <summary>When the customer's online payment for it came in.</summary>
    public DateTime? PaidOnlineAt { get; init; }
    /// <summary>When the till settled the bill this order was on; null while unpaid.</summary>
    public DateTime? PaidAt { get; init; }
    /// <summary>The receipt that covered it — the number the tab and the till show.</summary>
    public int? ReceiptNumber { get; init; }
    /// <summary>"Cash", "Card", "InstaPay", "Account" (on the customer's tab) or "Mixed".</summary>
    public string? PaidWith { get; init; }
    /// <summary>What credit notes have given back against it.</summary>
    public decimal RefundedAmount { get; init; }
    /// <summary>When the open bill it was on was voided; it will never be paid.</summary>
    public DateTime? VoidedAt { get; init; }
    /// <summary>The Sales ticket the order landed on — what the receipt link opens.</summary>
    public int? TicketId { get; init; }
    /// <summary>
    /// Whether the food was made, as far as Ordering can tell (the kitchen
    /// marked it ready, or it left with a rider): what a till asking "waste
    /// it or back to stock?" starts from when it cancels or voids it.
    /// </summary>
    public bool WasPrepared { get; init; }
    /// <summary>What became of its stock once it would never be sold: "Waste" or "Restock"; null while it stands.</summary>
    public string? StockDisposition { get; init; }
    public OrderRatingDto? Rating { get; init; }
}

/// <summary>
/// What the kitchen needs to make an order: the lines, the notes and where it
/// goes. Money, ratings and contact details stay off the card.
/// </summary>
public record KitchenOrder
{
    public int OrderNumber { get; init; }
    public DateTime Date { get; init; }
    /// <summary>When staff confirmed it — the kitchen's clock starts here.</summary>
    public DateTime? ConfirmedAt { get; init; }
    /// <summary>When the kitchen finished it; null while it is still on the board.</summary>
    public DateTime? ReadyAt { get; init; }
    /// <summary>
    /// When its bill was voided at the till: there is nothing left to make. The card stays on the
    /// board saying so until the kitchen clears it, with the call that marks an order ready.
    /// </summary>
    public DateTime? CancelledAt { get; init; }
    /// <summary>Who placed it: Customer, Guest, Pos or Talabat.</summary>
    public string Source { get; init; } = string.Empty;
    /// <summary>A delivery platform's details — the code the rider asks for; null on every other order.</summary>
    public PlatformOrderView? Platform { get; init; }
    /// <summary>The business's own rider takes it to the customer; the address stays off the card.</summary>
    public bool IsDelivery { get; init; }
    public int? PlaceId { get; init; }
    public string? PlaceKind { get; init; }
    public LocalizedText? PlaceName { get; init; }
    /// <summary>The buyer's name, or the name a guest or the cashier left.</summary>
    public string? CustomerName { get; init; }
    public string? CustomerNote { get; init; }
    public List<KitchenOrderItem> Items { get; init; } = new();
    /// <summary>The order by station, for the pass; empty on orders from before stations.</summary>
    public List<KitchenOrderPart> Parts { get; init; } = new();
}

public record KitchenOrderItem
{
    /// <summary>The menu item, for its recipe; null on a cancellation slip.</summary>
    public int? ProductId { get; init; }
    /// <summary>The choices made, as the recipe resolves them; null for none.</summary>
    public List<int>? OptionIds { get; init; }
    public LocalizedText ProductName { get; init; } = new();
    public int Units { get; init; }
    public LocalizedText? CustomizationsDescription { get; init; }
    public string? SpecialInstructions { get; init; }
    /// <summary>The station that makes it; null on orders from before stations.</summary>
    public int? StationId { get; init; }
    /// <summary>How many of <see cref="Units"/> were cancelled at the till after the kitchen had them: shown struck. Zero when none.</summary>
    public int CancelledUnits { get; init; }
    /// <summary>Why, as the till said.</summary>
    public string? CancelReason { get; init; }
}

/// <summary>One station's share of an order, as the pass shows it.</summary>
public record KitchenOrderPart
{
    public int StationId { get; init; }
    public LocalizedText StationName { get; init; } = new();
    public bool ShowsOnScreen { get; init; }
    public bool PrintsTickets { get; init; }
    /// <summary>When its screen marked it done; always null for a part that only prints.</summary>
    public DateTime? ReadyAt { get; init; }
}

/// <summary>
/// Aggregated order statistics for the admin dashboard.
/// </summary>
public record OrderStats
{
    public List<OrderStatsDay> Days { get; init; } = new();
    public List<OrderStatsItem> TopItems { get; init; } = new();
}

public record OrderStatsDay
{
    /// <summary>The day: a business day in the zone asked for, or the local calendar day at the caller's tz offset.</summary>
    public DateOnly Date { get; init; }
    public int Orders { get; init; }
    public double Revenue { get; init; }
}

public record OrderStatsItem
{
    /// <summary>The catalog item: what branches' rows are added up by.</summary>
    public int ProductId { get; init; }
    public LocalizedText ProductName { get; init; } = new();
    public int Units { get; init; }
    /// <summary>What was paid for the units: line discounts off, and the order's promo and loyalty money off spread over its lines.</summary>
    public double Revenue { get; init; }
}

public record OrderSummary
{
    /// <summary>When it was moved to the Deleted list, and by whom; only the Deleted list shows these.</summary>
    public DateTime? DeletedAt { get; init; }
    public string? DeletedBy { get; init; }
    public int OrderNumber { get; init; }
    public DateTime Date { get; init; }
    public string Status { get; init; } = string.Empty;
    public double Total { get; init; }
    public int PointsToRedeem { get; init; }
    public double LoyaltyDiscount { get; init; }
    /// <summary>The promo code redeemed on this order; null when none applied.</summary>
    public string? PromoCode { get; init; }
    /// <summary>What the promo code took off, already reflected in Total.</summary>
    public decimal PromoDiscount { get; init; }
    /// <summary>Paid online in the app before the business saw it: nothing is collected at the door or the counter.</summary>
    public bool PaysOnline { get; init; }
    /// <summary>An order paid ahead still waiting for its payment: when it is cancelled unpaid.</summary>
    public DateTime? PaymentDueBy { get; init; }
    /// <summary>When the customer's online payment for it came in.</summary>
    public DateTime? PaidOnlineAt { get; init; }
    /// <summary>When the kitchen screen marked it ready; null while being made, and always for a business without one.</summary>
    public DateTime? ReadyAt { get; init; }
    /// <summary>When the till settled the bill this order was on; null while unpaid.</summary>
    public DateTime? PaidAt { get; init; }
    /// <summary>The receipt that covered it — the number the tab and the till show.</summary>
    public int? ReceiptNumber { get; init; }
    /// <summary>"Cash", "Card", "InstaPay", "Account" (on the customer's tab) or "Mixed".</summary>
    public string? PaidWith { get; init; }
    /// <summary>What credit notes have given back against it.</summary>
    public decimal RefundedAmount { get; init; }
    /// <summary>When the open bill it was on was voided; it will never be paid.</summary>
    public DateTime? VoidedAt { get; init; }
    /// <summary>The Sales ticket the order landed on — what the receipt link opens.</summary>
    public int? TicketId { get; init; }
    public int? PlaceId { get; init; }
    public string? PlaceKind { get; init; }
    public LocalizedText? PlaceName { get; init; }
    /// <summary>The stay the order was placed into, when ordered from a timed place.</summary>
    public int? SessionId { get; init; }
    /// <summary>Who placed the order: Customer, Guest, Pos or Talabat.</summary>
    public string Source { get; init; } = string.Empty;
    /// <summary>The cashier who rang it up at a till, by name; null for an order from the apps.</summary>
    public string? TakenByName { get; init; }
    /// <summary>The branch whose till took it and sent it here; null when it was taken where it is made.</summary>
    public int? TakenAtBranchId { get; init; }
    /// <summary>A delivery platform's details; null on every other order.</summary>
    public PlatformOrderView? Platform { get; init; }
    /// <summary>The business's own delivery: where it goes and who takes it; null on every other order.</summary>
    public DeliveryView? Delivery { get; init; }
    /// <summary>Buyer's name, or the name a guest left at checkout.</summary>
    public string? UserName { get; init; }
    /// <summary>
    /// Buyer's identity guid — lets admin surfaces open the customer's profile.
    /// Null on a guest order, which has no profile behind it.
    /// </summary>
    public string? UserId { get; init; }
    /// <summary>Phone a guest left at checkout, so staff can reach an order with no account behind it.</summary>
    public string? GuestPhone { get; init; }
    /// <summary>
    /// On the pending queue, for a guest order: how many of this device's
    /// orders the till has confirmed at this branch before. Zero is a
    /// first-timer; null is an account holder.
    /// </summary>
    public int? GuestOrdersBefore { get; init; }
    public int? RatingValue { get; init; }
    /// <summary>The customer's note, on the pending queue only (null on paginated lists).</summary>
    public string? CustomerNote { get; init; }
    /// <summary>
    /// Line items, on the pending queue only so the admin board renders a whole
    /// ticket from one request; null on paginated lists.
    /// </summary>
    public IReadOnlyList<Orderitem>? Items { get; init; }
    /// <summary>On the table's tab: whether the caller placed this order.</summary>
    public bool IsMine { get; init; }
}
