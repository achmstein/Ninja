namespace Ninja.Accounts.Infrastructure.EntityConfigurations;

class AccountTransactionEntityTypeConfiguration : IEntityTypeConfiguration<AccountTransaction>
{
    public void Configure(EntityTypeBuilder<AccountTransaction> builder)
    {
        builder.ToTable("account_transactions");

        builder.HasKey(t => t.Id);

        builder.Property(t => t.Id)
            .UseHiLo("accounttransactionseq", "accounts");

        builder.Ignore(t => t.DomainEvents);
        builder.Ignore(t => t.IsVoided);
        builder.Property(t => t.VoidedBy).HasMaxLength(200);
        builder.Property(t => t.VoidReason).HasMaxLength(500);

        builder.Property(t => t.CustomerAccountId)
            .IsRequired();

        builder.Property(t => t.Type)
            .HasConversion<int>()
            .IsRequired();

        builder.Property(t => t.Amount)
            .HasPrecision(18, 2)
            .IsRequired();

        builder.Property(t => t.Description)
            .HasMaxLength(500);

        builder.Property(t => t.RecordedBy)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(t => t.CreatedAt)
            .IsRequired();

        builder.Property(t => t.Reference)
            .HasMaxLength(100);

        builder.Property(t => t.Source)
            .HasConversion<string>()
            .HasMaxLength(30)
            .HasDefaultValue(TransactionSource.Manual);

        builder.Property(t => t.SourceNumber);

        builder.HasIndex(t => t.CustomerAccountId);
        builder.HasIndex(t => t.CreatedAt);

        // What makes event-driven charges idempotent: one posting per source
        builder.HasIndex(t => t.Reference)
            .IsUnique()
            .HasFilter("\"Reference\" IS NOT NULL");
    }
}
