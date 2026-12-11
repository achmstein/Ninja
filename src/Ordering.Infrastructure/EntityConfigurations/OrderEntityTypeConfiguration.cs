namespace Ninja.Ordering.Infrastructure.EntityConfigurations;

class OrderEntityTypeConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> orderConfiguration)
    {
        orderConfiguration.ToTable("orders");

        orderConfiguration.Ignore(b => b.DomainEvents);

        // An order moved to the Deleted list is out of every list and figure;
        // the Deleted list and restore read past this
        orderConfiguration.HasQueryFilter(o => o.DeletedAt == null);
        orderConfiguration.Property(o => o.DeletedBy).HasMaxLength(200);

        orderConfiguration.Property(o => o.Id)
            .UseHiLo("orderseq");

        orderConfiguration
            .Property(o => o.OrderStatus)
            .HasConversion<string>()
            .HasMaxLength(30);

        orderConfiguration
            .Property(o => o.Source)
            .HasConversion<string>()
            .HasMaxLength(20)
            .HasDefaultValue(OrderSource.Customer);

        orderConfiguration
            .Property(o => o.Description)
            .HasMaxLength(500);

        orderConfiguration
            .Property(o => o.CustomerNote)
            .HasMaxLength(500);

        orderConfiguration
            .Property(o => o.PromoCode)
            .HasMaxLength(20);

        orderConfiguration
            .Property(o => o.PromoDiscount)
            .HasPrecision(18, 2);

        orderConfiguration
            .Property(o => o.GuestId)
            .HasMaxLength(64);

        orderConfiguration
            .Property(o => o.GuestName)
            .HasMaxLength(200);

        orderConfiguration
            .Property(o => o.GuestPhone)
            .HasMaxLength(30);

        // The cashier who rang it up, and the branch that took it when another makes it
        orderConfiguration.Property(o => o.TakenByUserId).HasMaxLength(OrderTaker.UserIdLength);
        orderConfiguration.Property(o => o.TakenByName).HasMaxLength(OrderTaker.NameLength);
        orderConfiguration.Ignore(o => o.WasSentFromAnotherBranch);

        // The Spaces place the order goes to
        orderConfiguration.Property(o => o.PlaceKind).HasMaxLength(20);
        orderConfiguration.OwnsOne(o => o.PlaceName, b => b.ToJson());
        orderConfiguration.Ignore(o => o.Destination);

        // A delivery platform's order: its details beside the order's own
        // columns, the token indexed because every status update names it
        orderConfiguration.OwnsOne(o => o.Platform, p =>
        {
            p.Property(x => x.Name).HasMaxLength(20).IsRequired();
            p.Property(x => x.Token).HasMaxLength(100).IsRequired();
            p.Property(x => x.Code).HasMaxLength(100).IsRequired();
            p.Property(x => x.ShortCode).HasMaxLength(20);
            p.Property(x => x.Expedition).HasConversion<string>().HasMaxLength(20);
            p.Property(x => x.DeliveryAddress).HasMaxLength(500);
            p.Property(x => x.CollectFromCustomer).HasPrecision(18, 2);
            p.Property(x => x.AcceptedUrl).HasMaxLength(500);
            p.Property(x => x.RejectedUrl).HasMaxLength(500);
            p.Property(x => x.PreparedUrl).HasMaxLength(500);
            p.Property(x => x.PickedUpUrl).HasMaxLength(500);
            p.Property(x => x.RejectReason).HasMaxLength(40);
            p.HasIndex(x => x.Token).IsUnique();
        });

        // The business's own delivery: the address as the customer gave it,
        // the fee, and the rider's progress; riders find theirs by the index
        orderConfiguration.OwnsOne(o => o.Delivery, d =>
        {
            // The lengths the aggregate holds an order to, so a long field is a 400, never a 500 here
            d.Property(x => x.Address).HasMaxLength(DeliveryLimits.Address).IsRequired();
            d.Property(x => x.Building).HasMaxLength(DeliveryLimits.Building);
            d.Property(x => x.Floor).HasMaxLength(DeliveryLimits.Floor);
            d.Property(x => x.Apartment).HasMaxLength(DeliveryLimits.Apartment);
            d.Property(x => x.Directions).HasMaxLength(DeliveryLimits.Directions);
            d.Property(x => x.Phone).HasMaxLength(DeliveryLimits.Phone).IsRequired();
            // How far the pin can be trusted, by name; orders from before it are the customer's own pin, or none
            d.Property(x => x.PinSource).HasConversion<string>().HasMaxLength(16);
            d.Property(x => x.LocationShareToken).HasMaxLength(DeliveryLimits.LocationShareToken);
            // A location shared after the order was placed finds it by its link
            d.HasIndex(x => x.LocationShareToken);
            d.Property(x => x.Fee).HasPrecision(18, 2);
            // The named area it went to, as it was when the order was placed
            d.Property(x => x.ZoneNameEn).HasMaxLength(DeliveryLimits.ZoneName);
            d.Property(x => x.ZoneNameAr).HasMaxLength(DeliveryLimits.ZoneName);
            d.Property(x => x.MinimumOrder).HasPrecision(18, 2);
            d.Ignore(x => x.ZoneName);
            d.Property(x => x.CashCollected).HasPrecision(18, 2);
            d.Property(x => x.RiderUserId).HasMaxLength(DeliveryLimits.RiderUserId);
            d.Property(x => x.RiderName).HasMaxLength(DeliveryLimits.RiderName);
            d.Property(x => x.RiderPhone).HasMaxLength(DeliveryLimits.Phone);
            d.Property(x => x.FailureReason).HasMaxLength(DeliveryLimits.FailureReason);
            // The courier company that has it instead of a rider
            d.Property(x => x.CourierProvider).HasMaxLength(DeliveryLimits.CourierProvider);
            d.Property(x => x.CourierName).HasMaxLength(DeliveryLimits.RiderName);
            d.Property(x => x.CourierPhone).HasMaxLength(DeliveryLimits.Phone);
            d.Property(x => x.CourierFee).HasPrecision(18, 2);
            d.Property(x => x.CourierJobId).HasMaxLength(DeliveryLimits.CourierJobId);
            d.Property(x => x.CourierTrackingUrl).HasMaxLength(DeliveryLimits.CourierTrackingUrl);
            d.Property(x => x.CourierCollected).HasPrecision(18, 2);
            d.Ignore(x => x.HasCourier);
            // Two people moving the same delivery at once: the second is told, not lost
            d.Property(x => x.Version).IsConcurrencyToken();
            d.Ignore(x => x.Stage);
            d.Ignore(x => x.IsFinished);
            d.HasIndex(x => x.RiderUserId);
            // The till finds a caller's earlier deliveries by the number they ring from
            d.HasIndex(x => x.Phone);
        });
        orderConfiguration.Ignore(o => o.IsDelivery);

        orderConfiguration.HasOne(o => o.Buyer)
            .WithMany()
            .HasForeignKey(o => o.BuyerId);

        orderConfiguration.Property(o => o.BranchId)
            .IsRequired()
            .HasDefaultValue(1);

        orderConfiguration.Property(o => o.ReminderCount)
            .IsRequired()
            .HasDefaultValue(0);

        orderConfiguration.Property(o => o.LastReminderSentAt);

        // Projected from Sales' receipt: what the customer's list shows as paid
        orderConfiguration.Property(o => o.PaidAt);
        orderConfiguration.Property(o => o.VoidedAt);
        // What became of the stock a confirmed order took, once it will never be sold
        orderConfiguration.Property(o => o.StockReleasedAt);
        orderConfiguration.Property(o => o.StockDisposition)
            .HasConversion<string>()
            .HasMaxLength(16);
        orderConfiguration.Property(o => o.ReceiptNumber);
        orderConfiguration.Property(o => o.PaidWith)
            .HasMaxLength(20);
        orderConfiguration.Property(o => o.RefundedAmount)
            .HasPrecision(18, 2)
            .HasDefaultValue(0m);

        // Paid ahead online: the order waits for the customer's payment before the till sees it
        orderConfiguration.Property(o => o.PaysOnline).HasDefaultValue(false);
        orderConfiguration.Property(o => o.PaymentDueBy);
        orderConfiguration.Property(o => o.PaidOnlineAt);
        orderConfiguration.Property(o => o.OnlinePaymentKey);
        // The sweep that cancels the unpaid looks for these
        orderConfiguration.HasIndex(o => new { o.OrderStatus, o.PaymentDueBy });

        orderConfiguration.HasIndex(o => o.BranchId);
        orderConfiguration.HasIndex(o => o.OrderStatus);
        orderConfiguration.HasIndex(o => o.OrderDate);

        // A guest's own order list is looked up by this and nothing else
        orderConfiguration.HasIndex(o => o.GuestId);

        // Sales assembles a session's bill by this
        orderConfiguration.HasIndex(o => o.SessionId);

        // Open orders are counted per place
        orderConfiguration.HasIndex(o => o.PlaceId);

        // A request sent again finds the order it already made
        orderConfiguration.HasIndex(o => o.RequestId);
    }
}
