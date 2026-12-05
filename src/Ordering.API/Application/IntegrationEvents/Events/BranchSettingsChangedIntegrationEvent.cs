namespace Ninja.Ordering.API.Application.IntegrationEvents.Events;

/// <summary>
/// Consumer copy of the event Tenant.API publishes whenever a branch's
/// operational flags change (the shift opening or closing, or a pause from
/// the till or the admin app). Same type name and properties as the source —
/// the routing key is the type name.
/// </summary>
public record BranchSettingsChangedIntegrationEvent(
    int BranchId,
    bool IsOrderingEnabled,
    bool IsReservationsEnabled,
    bool IsDeliveryEnabled = false,
    double? Latitude = null,
    double? Longitude = null,
    decimal? DeliveryRadiusKm = null,
    decimal DeliveryFee = 0,
    decimal DeliveryMinimumOrder = 0,
    bool IsActive = true,
    double[][] DeliveryArea = null,
    // Where a courier company collects a delivery from
    LocalizedText Name = null,
    LocalizedText Address = null,
    string Phone = null,
    // Orders to collect from anywhere; off, the branch takes orders at its tables only
    bool TakesOrdersToCollect = true) : IntegrationEvent;
