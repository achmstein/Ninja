namespace Ninja.E2E.Manifest;

/// <summary>
/// Every integration event declared under src/ (routing key = CLR short name),
/// with who publishes and who subscribes. The guard test fails when a new
/// event appears in the source without being listed here; the contract tests
/// (tests/Ninja.Contracts.Tests) check the publisher/consumer wiring itself.
/// </summary>
public static class KnownEvents
{
    public const string Suffix = "IntegrationEvent";

    public sealed record Choreography(string Name, string Publisher, string[] Consumers);

    public static readonly Choreography[] Catalog =
    [
        new("BranchSettingsChanged", "Tenant", ["Ordering", "Spaces", "Notification", "Finance"]),
        new("BranchDeliveryZonesChanged", "Tenant", ["Ordering"]),
        new("CashMoved", "Sales", ["Finance"]),
        new("CashMovementVoided", "Sales", ["Payroll", "Finance"]),
        new("CashPaidOut", "Sales", ["Payroll"]),
        new("TabPaymentVoided", "Sales", ["Accounts"]),
        new("TicketRefundVoided", "Sales", ["Accounts", "Loyalty", "Ordering", "Finance"]),
        new("CatalogItemAvailabilityChanged", "Catalog", ["Notification"]),
        new("CatalogItemStockChanged", "Inventory", ["Catalog"]),
        new("CatalogOptionStockChanged", "Inventory", ["Catalog"]),
        new("CourierFeeCharged", "Sales", ["Finance"]),
        new("EmployeeEarningsChanged", "Payroll", ["Finance"]),
        new("KitchenTicketQueued", "Ordering", ["Notification"]),
        new("OrderAwaitingPayment", "Ordering", ["Sales"]),
        new("OrderConfirmedWithPreferences", "", ["Catalog"]),          // dead consumer: nobody publishes it
        new("OrderCustomerAssigned", "Ordering", ["Sales", "Loyalty"]),
        new("OrderDeliveryChanged", "Ordering", ["Notification", "Sales"]),
        new("OrderOnlinePaymentRefused", "Ordering", ["Sales"]),
        new("OrderPaidOnline", "Sales", ["Ordering"]),
        new("OrderPaymentChanged", "Ordering", ["Notification"]),
        new("OrderReadyChanged", "Ordering", ["Notification"]),
        new("OrderReminder", "Ordering", ["Notification"]),
        new("OrderStarted", "Ordering", []),                            // dead publisher: nobody subscribes
        new("OrderStatusChangedToAwaitingValidation", "Ordering", ["Catalog"]),
        new("OrderStatusChangedToCancelled", "Ordering", ["Notification"]),
        new("OrderStatusChangedToConfirmed", "Ordering", ["Sales", "Inventory", "Loyalty", "Catalog", "Notification"]),
        new("OrderStatusChangedToPaid", "", ["Catalog"]),               // dead consumer
        new("OrderStatusChangedToSubmitted", "Ordering", ["Notification"]),
        new("OrderStockConfirmed", "", ["Ordering"]),               // dead consumer: read one release for answers queued at upgrade
        new("OrderStockRejected", "", ["Ordering"]),                // dead consumer: as above
        new("OrderStockReleased", "Ordering", ["Inventory"]),
        new("OrderValidated", "Catalog", ["Ordering"]),
        new("OrderValidationFailed", "Catalog", ["Ordering"]),
        new("PlaceUpdated", "Spaces", ["Ordering", "Notification", "Sales"]),
        new("PlaceBecameAvailable", "Spaces", ["Notification"]),
        new("PlaceReserved", "Spaces", ["Notification"]),
        new("ProductPriceChanged", "Catalog", []),                      // dead publisher
        new("PurchaseReceived", "Inventory", ["Finance"]),
        new("PurchaseVoided", "Inventory", ["Finance"]),
        new("ReservationCancelled", "Spaces", ["Sales", "Notification"]),
        new("ReservationCompleted", "Spaces", ["Notification"]),
        new("ReservationSeated", "Spaces", ["Notification"]),
        new("RiderStatusChanged", "Ordering", ["Notification"]),
        new("ServiceRequestCreated", "Notification", ["Notification"]),
        new("SessionCompleted", "Spaces", ["Sales"]),
        new("SessionCustomerAssigned", "Spaces", ["Notification"]),
        new("SessionEnded", "Spaces", ["Notification"]),
        new("SessionMemberJoined", "Spaces", ["Notification"]),
        new("SessionPaid", "Spaces", ["Notification"]),
        new("SessionReopened", "Spaces", ["Sales"]),
        new("SessionStarted", "Spaces", ["Sales", "Notification"]),
        new("ShiftClosed", "Sales", ["Tenant"]),
        new("ShiftOpened", "Sales", ["Tenant", "Payroll"]),
        new("StaffAccountChanged", "Identity", ["Notification", "Ordering"]),
        new("StockConsumed", "Inventory", ["Finance"]),
        new("StockLow", "Inventory", ["Notification"]),
        new("TabPaymentRecorded", "Sales", ["Accounts"]),
        new("TenantFeaturesChanged", "Tenant", ["Spaces", "Sales"]),
        new("TicketRefunded", "Sales", ["Finance", "Loyalty", "Accounts"]),
        new("TicketDiscarded", "Sales", ["Ordering"]),
        new("TicketOpened", "Sales", ["Ordering"]),
        new("TicketSettled", "Sales", ["Finance", "Accounts", "Notification"]),
        new("TicketUpdated", "Sales", ["Notification"]),
        new("TicketVoided", "Sales", ["Loyalty", "Notification"]),
        new("UserProfileUpdated", "Identity", ["Loyalty", "Accounts"]),
    ];

    /// <summary>Routing keys: the CLR type names the services publish under.</summary>
    public static readonly string[] All = Catalog.Select(c => c.Name + Suffix).ToArray();

    /// <summary>Events a background service emits on its own timer; never a failure when seen.</summary>
    public static readonly string[] Tolerated = ["OrderReminder" + Suffix];

    /// <summary>Events the full day-in-the-life script must see at least once.</summary>
    public static readonly string[] ExpectedInFullDay =
    [
        "BranchSettingsChanged", "CashMoved", "CashPaidOut", "CatalogItemAvailabilityChanged", "CatalogItemStockChanged",
        "EmployeeEarningsChanged", "OrderCustomerAssigned", "OrderReadyChanged", "OrderStarted",
        "OrderStatusChangedToAwaitingValidation", "OrderStatusChangedToCancelled", "OrderStatusChangedToConfirmed",
        "OrderStatusChangedToSubmitted", "OrderValidated", "OrderValidationFailed", "PlaceBecameAvailable", "PurchaseReceived",
        "ReservationCancelled", "ServiceRequestCreated", "SessionCompleted", "SessionEnded",
        "SessionMemberJoined", "SessionStarted", "ShiftClosed", "ShiftOpened", "StockConsumed", "StockLow",
        "TabPaymentRecorded", "TicketRefunded", "TicketSettled", "TicketUpdated", "TicketVoided",
    ];

    /// <summary>Normalises "TicketSettled" and "TicketSettledIntegrationEvent" to the routing key.</summary>
    public static string Key(string name) => name.EndsWith(Suffix, StringComparison.Ordinal) ? name : name + Suffix;
}
