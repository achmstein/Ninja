using System.Text.Json;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Ninja.Tenant.API.Model;
using Ninja.Tenant.API.Services;
using Ninja.IntegrationEventLogEF;

namespace Ninja.Tenant.API.Infrastructure;

public class TenantContext(DbContextOptions<TenantContext> options) : DbContext(options)
{
    public DbSet<Model.Branch> Branches => Set<Model.Branch>();

    public DbSet<Model.Tenant> Tenants => Set<Model.Tenant>();

    public DbSet<Model.DeliveryZone> DeliveryZones => Set<Model.DeliveryZone>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // The outbox: events saved in the same transaction as the change they tell of
        modelBuilder.UseIntegrationEventLogs();

        modelBuilder.Entity<Model.Branch>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.OwnsOne(e => e.Name, b => b.ToJson());
            entity.OwnsOne(e => e.Address, b => b.ToJson());
            entity.Property(e => e.Phone).HasMaxLength(20);
            entity.Property(e => e.TaxNumber).HasMaxLength(30);
            entity.OwnsOne(e => e.ReceiptFooter, b => b.ToJson());
            entity.Property(e => e.IsActive).IsRequired();
            entity.Property(e => e.DisplayOrder).IsRequired();
            // The drawn delivery area: one jsonb document of [lat, lng] pairs, read whole
            entity.Property(e => e.DeliveryArea)
                .HasColumnType("jsonb")
                .HasConversion(
                    area => JsonSerializer.Serialize(area, (JsonSerializerOptions?)null),
                    json => JsonSerializer.Deserialize<double[][]>(json, (JsonSerializerOptions?)null),
                    new ValueComparer<double[][]?>(
                        (a, b) => JsonSerializer.Serialize(a, (JsonSerializerOptions?)null) == JsonSerializer.Serialize(b, (JsonSerializerOptions?)null),
                        v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null).GetHashCode(),
                        v => v == null ? null : v.Select(p => p.ToArray()).ToArray()));

            entity.HasIndex(e => e.IsActive);
            entity.HasIndex(e => e.DisplayOrder);
        });

        modelBuilder.Entity<Model.DeliveryZone>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.OwnsOne(e => e.Name, b => b.ToJson());
            entity.Property(e => e.Fee).HasPrecision(18, 2);
            entity.Property(e => e.MinimumOrder).HasPrecision(18, 2);
            // A removed area is kept for restoring, and read by nobody else
            entity.HasQueryFilter(e => e.RemovedAt == null);
            // Drawn like the branch's own area: one jsonb document of [lat, lng] pairs, read whole
            entity.Property(e => e.Shape)
                .HasColumnType("jsonb")
                .HasConversion(
                    area => JsonSerializer.Serialize(area, (JsonSerializerOptions?)null),
                    json => JsonSerializer.Deserialize<double[][]>(json, (JsonSerializerOptions?)null),
                    new ValueComparer<double[][]?>(
                        (a, b) => JsonSerializer.Serialize(a, (JsonSerializerOptions?)null) == JsonSerializer.Serialize(b, (JsonSerializerOptions?)null),
                        v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null).GetHashCode(),
                        v => v == null ? null : v.Select(p => p.ToArray()).ToArray()));
            entity.HasOne<Model.Branch>().WithMany().HasForeignKey(e => e.BranchId).OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(e => new { e.BranchId, e.SortOrder });
        });

        modelBuilder.Entity<Model.Tenant>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Id).ValueGeneratedNever();
            entity.OwnsOne(e => e.Name, b => b.ToJson());
            entity.Property(e => e.PrimaryColor).HasMaxLength(7);
            entity.Property(e => e.CustomerUrl).HasMaxLength(200);
            entity.Property(e => e.Country).HasMaxLength(2).IsRequired();
            entity.Property(e => e.Currency).HasMaxLength(3).IsRequired();
            entity.Property(e => e.TimeZone).HasMaxLength(64).IsRequired();
            entity.Property(e => e.DefaultLanguage).HasMaxLength(2).IsRequired();
            entity.Property(e => e.ArabicStyle).HasMaxLength(10);
            entity.Property(e => e.ContentLanguages).HasMaxLength(4).IsRequired().HasDefaultValue(ContentLanguages.Both);
            entity.Property(e => e.BusinessType).HasMaxLength(20);
            entity.Property(e => e.TillItems).HasMaxLength(10).IsRequired().HasDefaultValue(TillItemStyles.Photos);
            entity.Ignore(e => e.EffectiveArabicStyle);
            entity.OwnsOne(e => e.Assistant, b => b.ToJson());
            entity.OwnsOne(e => e.Theme, b =>
            {
                b.ToJson();
                b.OwnsOne(t => t.Dark);
                b.OwnsOne(t => t.Layout, l => l.Ignore(x => x.IsEmpty));
            });
            // A dictionary cannot be an owned JSON type; it is one jsonb document
            entity.Property(e => e.Images)
                .HasColumnType("jsonb")
                .HasConversion(
                    images => JsonSerializer.Serialize(images, ImagesJson),
                    json => JsonSerializer.Deserialize<Dictionary<string, TenantImage>>(json, ImagesJson) ?? new Dictionary<string, TenantImage>(),
                    new ValueComparer<Dictionary<string, TenantImage>>(
                        (a, b) => JsonSerializer.Serialize(a, ImagesJson) == JsonSerializer.Serialize(b, ImagesJson),
                        v => JsonSerializer.Serialize(v, ImagesJson).GetHashCode(),
                        v => JsonSerializer.Deserialize<Dictionary<string, TenantImage>>(JsonSerializer.Serialize(v, ImagesJson), ImagesJson)!));
            entity.Property(e => e.PreviousImages)
                .HasColumnType("jsonb")
                .HasConversion(
                    images => JsonSerializer.Serialize(images, ImagesJson),
                    json => JsonSerializer.Deserialize<Dictionary<string, TenantImage>>(json, ImagesJson) ?? new Dictionary<string, TenantImage>(),
                    new ValueComparer<Dictionary<string, TenantImage>>(
                        (a, b) => JsonSerializer.Serialize(a, ImagesJson) == JsonSerializer.Serialize(b, ImagesJson),
                        v => JsonSerializer.Serialize(v, ImagesJson).GetHashCode(),
                        v => JsonSerializer.Deserialize<Dictionary<string, TenantImage>>(JsonSerializer.Serialize(v, ImagesJson), ImagesJson)!));
            entity.Ignore(e => e.HasLogo);
            entity.Ignore(e => e.Version);
        });
    }

    /// <summary>camelCase keys in the stored document.</summary>
    public static readonly JsonSerializerOptions ImagesJson = new(JsonSerializerDefaults.Web);
}

public class TenantContextSeed(ILogger<TenantContextSeed> logger, IConfiguration configuration, TenantBrandStore brand, TenantCountry country) : IDbSeeder<TenantContext>
{
    public async Task SeedAsync(TenantContext context)
    {
        // Icons on disk cut by an older renderer are cut again from the mark, like a migration for the uploads
        if (await brand.RecutStaleIconsAsync(CancellationToken.None))
            logger.LogInformation("Cut the icons again from the mark (renderer {Renderer})", TenantBrandStore.IconRenderer);

        // Branch phones kept the old local way (010…) put in the one form (+2010…)
        await context.KeepPhonesInOneFormAsync<Model.Branch>(nameof(Model.Branch.Phone), PhoneColumns.Any(country.Code));

        // The stack's tenant, from the environment the stack was provisioned
        // with (Tenant__Name__En, Tenant__Name__Ar, Tenant__PrimaryColor,
        // Tenant__CustomerUrl, Tenant__Country, Tenant__Currency,
        // Tenant__TimeZone, Tenant__DefaultLanguage, Tenant__ArabicStyle, Tenant__ContentLanguages);
        // "Ninja" in Egypt until
        // someone says otherwise.
        if (!await context.Tenants.AnyAsync())
        {
            var section = configuration.GetSection("Tenant");
            var tenant = new Model.Tenant
            {
                Name = LocalizedText.From(section["Name:En"], section["Name:Ar"]) ?? new LocalizedText("Ninja", null),
                PrimaryColor = section["PrimaryColor"] is { Length: > 0 } color ? color.ToLowerInvariant() : null,
                CustomerUrl = section["CustomerUrl"] is { Length: > 0 } url ? url.TrimEnd('/') : null,
            };
            if (section["Country"] is { Length: > 0 } country) tenant.Country = country.ToUpperInvariant();
            if (section["Currency"] is { Length: > 0 } currency) tenant.Currency = currency.ToUpperInvariant();
            if (section["TimeZone"] is { Length: > 0 } timeZone) tenant.TimeZone = timeZone;
            if (section["DefaultLanguage"] is { Length: > 0 } language) tenant.DefaultLanguage = language.ToLowerInvariant();
            if (section["ArabicStyle"] is { Length: > 0 } arabic) tenant.ArabicStyle = arabic.ToLowerInvariant();
            if (section["ContentLanguages"] is { Length: > 0 } content) tenant.ContentLanguages = ContentLanguages.Normalize(content);
            tenant.DefaultLanguage = ContentLanguages.Opening(tenant.ContentLanguages, tenant.DefaultLanguage);
            context.Tenants.Add(tenant);
            await context.SaveChangesAsync();
            logger.LogInformation("Seeded the tenant");
        }

        // Every stack starts with one branch, so the till, the kitchen and
        // the customer app have somewhere to point; the owner renames it or
        // adds the rest. Tenant one (the dev AppHost, the E2E suite) plants
        // its own two with their late business day.
        if (!await context.Branches.AnyAsync())
        {
            if (SeedProfile.Of(configuration) == SeedProfile.Chillax)
            {
                context.Branches.AddRange(
                    new Model.Branch
                    {
                        Name = new LocalizedText("El-Manshia", "المنشية"),
                        DisplayOrder = 1,
                        // Open 17:00 to 05:00: the day turns over at closing, the night one day
                        DayStartTime = new TimeOnly(5, 0),
                    },
                    new Model.Branch
                    {
                        Name = new LocalizedText("El-Benzina", "البنزينة"),
                        DisplayOrder = 2,
                        DayStartTime = new TimeOnly(5, 0),
                    });
            }
            else
            {
                context.Branches.Add(new Model.Branch
                {
                    Name = new LocalizedText("Main", "الرئيسي"),
                    DisplayOrder = 1,
                });
            }

            await context.SaveChangesAsync();
            logger.LogInformation("Seeded {Count} branch(es)", context.Branches.Local.Count);
        }
    }
}
