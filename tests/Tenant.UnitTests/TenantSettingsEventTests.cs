using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Ninja.Tenant.API.Infrastructure;
using Ninja.Tenant.API.IntegrationEvents;
using Ninja.Tenant.API.Model;
using Ninja.Tenant.API.Services;
using Ninja.EventBus.Abstractions;
using Ninja.EventBus.Events;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Ninja.IntegrationEventLogEF;
using Ninja.IntegrationEventLogEF.Services;

namespace Ninja.Tenant.UnitTests;

/// <summary>
/// What the business says of itself: its switches once at every start, and a
/// branch's flags on the branch's own event. Every customer orders signed in,
/// so neither carries a guest setting any more.
/// </summary>
[TestClass]
public sealed class TenantSettingsEventTests
{
    private static (ServiceProvider Services, RecordingBus Bus) AStack()
    {
        var bus = new RecordingBus();
        var name = $"branch-{Guid.NewGuid()}";
        var services = new ServiceCollection()
            // The in-memory store has no transactions; the outbox's is a no-op here
            .AddDbContext<TenantContext>(o => o.UseInMemoryDatabase(name).ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)))
            .AddSingleton<IEventBus>(bus)
            .AddSingleton<IIntegrationEventLogService, NoLog>()
            .AddLogging()
            .AddScoped<TenantEvents>()
            .BuildServiceProvider();

        using var scope = services.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<TenantContext>();
        context.Tenants.Add(new API.Model.Tenant { Name = new LocalizedText("Chillax", null) });
        context.Branches.Add(new API.Model.Branch { Name = new LocalizedText("El-Manshia", null) });
        context.SaveChanges();

        return (services, bus);
    }

    [TestMethod]
    public async Task Every_start_says_the_business_switches_as_they_stand()
    {
        var (services, bus) = AStack();

        var announcer = new TenantSettingsAnnouncer(services.GetRequiredService<IServiceScopeFactory>(), bus, NullLogger<TenantSettingsAnnouncer>.Instance);
        await announcer.AnnounceAsync();
        await announcer.AnnounceAsync();

        Assert.HasCount(2, bus.Published.OfType<TenantFeaturesChangedIntegrationEvent>(), "saying it again is harmless: a new copy (Ordering's delivery) gets its row");
        Assert.HasCount(2, bus.Published, "nothing else is said: there is no guest setting left to say");
    }

    [TestMethod]
    public async Task A_branch_event_carries_only_the_branch()
    {
        var (services, bus) = AStack();
        using var scope = services.CreateScope();
        var settings = new BranchSettingsService(scope.ServiceProvider.GetRequiredService<TenantContext>(), scope.ServiceProvider.GetRequiredService<TenantEvents>(), NullLogger<BranchSettingsService>.Instance);

        await settings.ApplyAsync(1, isOrderingEnabled: false, isReservationsEnabled: null);

        var said = bus.Published.OfType<BranchSettingsChangedIntegrationEvent>().Single();
        Assert.AreEqual(1, said.BranchId);
        Assert.IsFalse(said.IsOrderingEnabled);
        Assert.IsTrue(said.IsReservationsEnabled, "the switches left out stay as they were");
        Assert.IsNull(typeof(BranchSettingsChangedIntegrationEvent).GetProperty("RequireSignInForDelivery"), "every customer orders signed in: a branch has no sign-in rule of its own");
        Assert.IsNull(typeof(BranchSettingsChangedIntegrationEvent).GetProperty("RequireSignInForTableOrders"));
    }

    /// <summary>The outbox, as far as these tests go: nothing kept, everything sent straight away.</summary>
    private sealed class NoLog : IIntegrationEventLogService
    {
        public Task<IEnumerable<IntegrationEventLogEntry>> RetrieveEventLogsPendingToPublishAsync(Guid transactionId) => Task.FromResult(Enumerable.Empty<IntegrationEventLogEntry>());
        public Task<IEnumerable<IntegrationEventLogEntry>> RetrieveStuckEventLogsAsync(DateTime createdBefore, int maxAttempts) => Task.FromResult(Enumerable.Empty<IntegrationEventLogEntry>());
        public Task SaveEventAsync(IntegrationEvent @event, Microsoft.EntityFrameworkCore.Storage.IDbContextTransaction transaction) => Task.CompletedTask;
        public Task MarkEventAsPublishedAsync(Guid eventId) => Task.CompletedTask;
        public Task MarkEventAsInProgressAsync(Guid eventId) => Task.CompletedTask;
        public Task MarkEventAsFailedAsync(Guid eventId) => Task.CompletedTask;
    }

    private sealed class RecordingBus : IEventBus
    {
        public List<IntegrationEvent> Published { get; } = [];

        public Task PublishAsync(IntegrationEvent @event)
        {
            Published.Add(@event);
            return Task.CompletedTask;
        }
    }
}
