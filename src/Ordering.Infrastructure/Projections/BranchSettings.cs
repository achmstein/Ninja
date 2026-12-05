#nullable enable
namespace Ninja.Ordering.Infrastructure.Projections;

/// <summary>
/// Ordering's own copy of a branch's operational flags, kept up to date from
/// Tenant.API's BranchSettingsChangedIntegrationEvent — Ordering never calls
/// Tenant.API. No row means the branch has never been heard of and is treated
/// as open (fail-open), so a fresh deployment never refuses orders for want
/// of an event.
/// </summary>
public class BranchSettings
{
    public int BranchId { get; set; }

    /// <summary>
    /// The branch is one the business still runs: one switched off in the admin
    /// app delivers nothing and is offered to nobody. True for a row from before
    /// the event carried it.
    /// </summary>
    public bool IsActive { get; set; } = true;

    public bool IsOrderingEnabled { get; set; }

    public bool IsReservationsEnabled { get; set; }

    /// <summary>
    /// Signed-in customers may order to collect from anywhere. Off, the branch takes orders at its
    /// tables (and rooms) only. Fail-open: a branch never heard of takes them
    /// </summary>
    public bool TakesOrdersToCollect { get; set; } = true;

    /// <summary>
    /// The branch delivers with its own riders, within
    /// <see cref="DeliveryRadiusKm"/> of where it is. Unlike ordering, delivery
    /// fails closed: a branch never heard of does not deliver.
    /// </summary>
    public bool IsDeliveryEnabled { get; set; }

    /// <summary>Where the branch is; what a delivery's distance is measured from.</summary>
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }

    public decimal? DeliveryRadiusKm { get; set; }

    /// <summary>
    /// The area drawn on the map, as [lat, lng] points round it; null for none.
    /// When there is one it, not the radius, says where the branch delivers.
    /// </summary>
    public double[][]? DeliveryArea { get; set; }

    /// <summary>The branch's name, address and phone: where a courier company collects a delivery from.</summary>
    public string? NameEn { get; set; }
    public string? NameAr { get; set; }
    public string? AddressEn { get; set; }
    public string? AddressAr { get; set; }
    public string? Phone { get; set; }

    /// <summary>What a delivery adds to the bill.</summary>
    public decimal DeliveryFee { get; set; }

    /// <summary>The least the items must come to for a delivery; 0 for none.</summary>
    public decimal DeliveryMinimumOrder { get; set; }

    /// <summary>
    /// CreationDate of the last event applied — the out-of-order guard: an
    /// older event arriving late must not undo a newer one.
    /// </summary>
    public DateTime UpdatedAt { get; set; }
}
