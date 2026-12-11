namespace Ninja.Tenant.API.Model;

public class Branch
{
    public int Id { get; set; }
    public LocalizedText Name { get; set; } = new();
    public LocalizedText? Address { get; set; }
    public string? Phone { get; set; }

    /// <summary>The tax registration number printed on receipts.</summary>
    public string? TaxNumber { get; set; }

    /// <summary>The line under the receipt, in both languages; the till's own thank-you when empty.</summary>
    public LocalizedText? ReceiptFooter { get; set; }
    public bool IsActive { get; set; } = true;

    /// <summary>
    /// A shift was opened here at least once: the branch has sold, so it is
    /// switched off and never deleted. One that never opened was most likely
    /// made by mistake and can go.
    /// </summary>
    public bool HasOpened { get; set; }
    public int DisplayOrder { get; set; }
    /// <summary>
    /// When the branch's day turns over: a day runs from it to the same time the next day, so every sale,
    /// cash movement and report lands in a day, whatever hours the branch keeps (a branch open all night
    /// or all week included). Not its opening hours: set it where nothing is sold, 06:00 by default, as
    /// Finance and Payroll turn their day over.
    /// </summary>
    public TimeOnly DayStartTime { get; set; } = new(6, 0);
    public bool IsOrderingEnabled { get; set; } = true;
    public bool IsReservationsEnabled { get; set; } = true;

    /// <summary>
    /// The branch takes orders to collect, placed from anywhere by a signed-in customer. Off, it takes
    /// orders at its tables (and rooms) only; delivery is its own switch. On by default
    /// </summary>
    public bool TakesOrdersToCollect { get; set; } = true;

    /// <summary>
    /// Where the branch is, for a customer's nearest branch and the way there;
    /// set from its Google Maps link. Both or neither.
    /// </summary>
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }

    /// <summary>
    /// The branch delivers with its own riders, to anywhere within
    /// <see cref="DeliveryRadiusKm"/> of where it is. Needs the location and
    /// the radius; Ordering enforces it from its projection.
    /// </summary>
    public bool IsDeliveryEnabled { get; set; }

    /// <summary>How far the riders go, straight-line from the branch; null until set.</summary>
    public decimal? DeliveryRadiusKm { get; set; }

    /// <summary>
    /// The streets the riders reach, drawn on the map: a ring of [lat, lng] points
    /// (<see cref="Services.DeliveryAreaRules"/>), stored as one JSON document; null
    /// for none. When drawn it, not <see cref="DeliveryRadiusKm"/>, says where the
    /// branch delivers; the radius stays for reference.
    /// </summary>
    public double[][]? DeliveryArea { get; set; }

    /// <summary>What a delivery adds to the bill, the same wherever it goes.</summary>
    public decimal DeliveryFee { get; set; }

    /// <summary>The least the items must come to for a delivery; 0 for none.</summary>
    public decimal DeliveryMinimumOrder { get; set; }

    /// <summary>Whether delivery can be on: the branch is on the map and says how far it goes, by a radius or a drawn area.</summary>
    public bool CanDeliver => Latitude != null && Longitude != null && (DeliveryRadiusKm > 0 || DeliveryArea is { Length: >= 3 });
}
