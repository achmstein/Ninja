namespace Ninja.Catalog.API.Infrastructure;

/// <remarks>
/// Add migrations using the following command inside the 'Catalog.API' project directory:
///
/// dotnet ef migrations add --context CatalogContext [migration-name]
/// </remarks>
public class CatalogContext : DbContext
{
    /// <summary>
    /// EF fills the sets below on construction, which the compiler cannot
    /// see; saying so lets a test build a context without naming each one.
    /// </summary>
    [System.Diagnostics.CodeAnalysis.SetsRequiredMembers]
    public CatalogContext(DbContextOptions<CatalogContext> options, IConfiguration configuration) : base(options)
    {
    }

    public required DbSet<CatalogItem> CatalogItems { get; set; }
    public required DbSet<CatalogType> CatalogTypes { get; set; }
    public required DbSet<ItemCustomization> ItemCustomizations { get; set; }
    public required DbSet<CustomizationOption> CustomizationOptions { get; set; }
    public required DbSet<UserItemPreference> UserItemPreferences { get; set; }
    public required DbSet<UserPreferenceOption> UserPreferenceOptions { get; set; }
    public required DbSet<UserItemFavorite> UserItemFavorites { get; set; }
    public required DbSet<CustomerItemPurchase> CustomerItemPurchases { get; set; }
    public required DbSet<CatalogItemPairing> CatalogItemPairings { get; set; }
    public required DbSet<BranchItemOverride> BranchItemOverrides { get; set; }
    public required DbSet<BranchOptionStockOut> BranchOptionStockOuts { get; set; }
    public required DbSet<PromoCode> PromoCodes { get; set; }
    public required DbSet<PromoRedemption> PromoRedemptions { get; set; }
    public required DbSet<Promotion> Promotions { get; set; }
    public required DbSet<MenuImport> MenuImports { get; set; }
    public required DbSet<ComposedItemRequest> ComposedItemRequests { get; set; }
    public required DbSet<Talabat.TalabatSettings> TalabatSettings { get; set; }
    public required DbSet<Talabat.TalabatTask> TalabatTasks { get; set; }

    /// <summary>What Talabat should hear about this save is queued inside it (Talabat.TalabatChanges).</summary>
    public override async Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        await Talabat.TalabatChanges.CaptureAsync(this, cancellationToken);
        return await base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        Talabat.TalabatChanges.CaptureAsync(this, CancellationToken.None).GetAwaiter().GetResult();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        builder.ApplyConfiguration(new CatalogTypeEntityTypeConfiguration());
        builder.ApplyConfiguration(new CatalogItemEntityTypeConfiguration());
        builder.ApplyConfiguration(new ItemCustomizationEntityTypeConfiguration());
        builder.ApplyConfiguration(new CustomizationOptionEntityTypeConfiguration());
        builder.ApplyConfiguration(new UserItemPreferenceEntityTypeConfiguration());
        builder.ApplyConfiguration(new UserPreferenceOptionEntityTypeConfiguration());
        builder.ApplyConfiguration(new UserItemFavoriteEntityTypeConfiguration());
        builder.ApplyConfiguration(new CustomerItemPurchaseEntityTypeConfiguration());
        builder.ApplyConfiguration(new CatalogItemPairingEntityTypeConfiguration());
        builder.ApplyConfiguration(new BranchItemOverrideEntityTypeConfiguration());
        builder.ApplyConfiguration(new BranchOptionStockOutEntityTypeConfiguration());
        builder.ApplyConfiguration(new PromoCodeEntityTypeConfiguration());
        builder.ApplyConfiguration(new Talabat.TalabatSettingsEntityTypeConfiguration());
        builder.ApplyConfiguration(new Talabat.TalabatTaskEntityTypeConfiguration());
        builder.ApplyConfiguration(new PromoRedemptionEntityTypeConfiguration());
        builder.ApplyConfiguration(new ComposedItemRequestEntityTypeConfiguration());
        builder.ApplyConfiguration(new PromotionEntityTypeConfiguration());

        // Add the outbox table to this context
        builder.UseIntegrationEventLogs();
    }
}
