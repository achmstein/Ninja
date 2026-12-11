using Ninja.Sales.Domain.AggregatesModel.ShiftAggregate;

namespace Ninja.Sales.Infrastructure.EntityConfigurations;

class ShiftEntityTypeConfiguration : IEntityTypeConfiguration<Shift>
{
    public void Configure(EntityTypeBuilder<Shift> builder)
    {
        builder.ToTable("shifts");

        // A shift closed from two tills at once: the second close fails
        // rather than freezing a second Z report over the first
        builder.Property<uint>("xmin").IsRowVersion();

        builder.HasKey(s => s.Id);

        builder.Property(s => s.Id)
            .UseHiLo("shiftseq", "sales");

        builder.Ignore(s => s.DomainEvents);

        builder.Property(s => s.Status)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(s => s.OpeningFloat).HasPrecision(18, 2);
        builder.Property(s => s.ClosingCount).HasPrecision(18, 2);
        builder.Property(s => s.ExpectedCash).HasPrecision(18, 2);
        builder.Property(s => s.OverShort).HasPrecision(18, 2);

        builder.Property(s => s.OpenedBy).HasMaxLength(64).IsRequired();
        builder.Property(s => s.OpenedByUserId).HasMaxLength(100);
        builder.Property(s => s.ClosedBy).HasMaxLength(64);
        builder.Property(s => s.CorrectedBy).HasMaxLength(64);
        builder.Property(s => s.CorrectionReason).HasMaxLength(500);
        builder.Property(s => s.OpeningFloatWas).HasPrecision(18, 2);
        builder.Property(s => s.ClosingCountWas).HasPrecision(18, 2);

        builder.HasMany(s => s.Movements)
            .WithOne()
            .HasForeignKey("ShiftId")
            .OnDelete(DeleteBehavior.Cascade);

        builder.Navigation(s => s.Movements).AutoInclude();

        // One live drawer per branch — the DB enforces what the open command
        // checks, so a race can't open two
        builder.HasIndex(s => s.BranchId)
            .IsUnique()
            .HasFilter("\"Status\" = 'Open'");

        builder.HasIndex(s => new { s.BranchId, s.OpenedAt });
    }
}
