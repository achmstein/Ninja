using System.Security.Claims;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Ninja.Notification.API.Apis;
using Ninja.Notification.API.Hubs;
using Ninja.Notification.API.Infrastructure;
using Ninja.Notification.API.IntegrationEvents.EventHandling;
using Ninja.Notification.API.IntegrationEvents.Events;
using Ninja.Notification.API.Localization;
using Ninja.Notification.API.Model;
using Ninja.Notification.API.Services;
using NSubstitute;

namespace Ninja.Notification.UnitTests;

/// <summary>
/// A delivery's moves reach the right phones once each: a redelivered or late
/// event rings nobody, a stage this copy does not know pushes nothing, a phone
/// rings for the rider who signed in on it last, and a rider switched off is
/// rung no more.
/// </summary>
[TestClass]
public sealed class DeliveryNoticeTests
{
    private NotificationContext _context = null!;
    private IFcmService _fcm = null!;
    private IHubContext<NotificationHub> _hub = null!;
    private Dictionary<string, List<object?[]>> _sent = null!;

    [TestInitialize]
    public void Setup()
    {
        _context = new NotificationContext(new DbContextOptionsBuilder<NotificationContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        _fcm = Substitute.For<IFcmService>();
        _fcm.SendNotificationAsync(default!, default!, default!, default).ReturnsForAnyArgs(true);
        _sent = [];
        _hub = Substitute.For<IHubContext<NotificationHub>>();
        _hub.Clients.Group(Arg.Any<string>()).Returns(call =>
        {
            var group = call.Arg<string>();
            var proxy = Substitute.For<IClientProxy>();
            proxy.SendCoreAsync(Arg.Any<string>(), Arg.Any<object?[]>(), Arg.Any<CancellationToken>())
                .Returns(Task.CompletedTask)
                .AndDoes(c => (_sent.TryGetValue(group, out var list) ? list : _sent[group] = []).Add(c.Arg<object?[]>()));
            return proxy;
        });

        _context.Subscriptions.AddRange(
            new NotificationSubscription { UserId = "rider-1", FcmToken = "phone-r1", Type = SubscriptionType.RiderDeliveries },
            new NotificationSubscription { UserId = "customer-1", FcmToken = "phone-c1", Type = SubscriptionType.UserOrderNotification });
        _context.SaveChanges();
    }

    private OrderDeliveryChangedIntegrationEventHandler Handler() => new(
        _context, _fcm, _hub, new TenantArabic(new ConfigurationBuilder().Build()), TimeProvider.System,
        NullLogger<OrderDeliveryChangedIntegrationEventHandler>.Instance);

    private static OrderDeliveryChangedIntegrationEvent Move(string stage, int version, string? rider = "rider-1") =>
        new(42, 1, stage, rider, "Ali", null, "customer-1", null, false, 115m, "Tahrir St", version);

    private int PushesTo(string token) =>
        _fcm.ReceivedCalls().Count(c => c.GetMethodInfo().Name == nameof(IFcmService.SendNotificationAsync) && (string)c.GetArguments()[0]! == token);

    private OrderReadyChangedIntegrationEventHandler ReadyHandler() =>
        new(_context, _fcm, _hub, new TenantArabic(new ConfigurationBuilder().Build()),
            NullLogger<OrderReadyChangedIntegrationEventHandler>.Instance);

    [TestMethod]
    public async Task The_kitchen_marking_a_delivery_ready_rings_the_rider_waiting_for_it()
    {
        await ReadyHandler().Handle(new OrderReadyChangedIntegrationEvent(42, 1, true, "rider-1"));

        Assert.AreEqual(1, PushesTo("phone-r1"));
        Assert.HasCount(1, _sent["user:rider-1"], "their list moves");
        Assert.HasCount(1, _sent["admin"], "the kitchen screens are nudged as before");
        Assert.AreEqual(0, PushesTo("phone-c1"), "a delivery's customer hears from the rider, not the kitchen");
    }

    [TestMethod]
    public async Task An_order_to_collect_made_ready_tells_its_customer_to_come_for_it()
    {
        await ReadyHandler().Handle(new OrderReadyChangedIntegrationEvent(42, 1, true, CollectorIdentityGuid: "customer-1"));

        Assert.AreEqual(1, PushesTo("phone-c1"));
        await _fcm.Received().SendNotificationAsync("phone-c1", Arg.Any<string>(), Arg.Any<string>(),
            Arg.Is<Dictionary<string, string>>(d => d["type"] == "order_ready"));
        Assert.HasCount(1, _sent["user:customer-1"], "their page moves the order on");
    }

    [TestMethod]
    public async Task An_order_to_collect_brought_back_moves_the_page_and_rings_nobody()
    {
        await ReadyHandler().Handle(new OrderReadyChangedIntegrationEvent(42, 1, false, CollectorIdentityGuid: "customer-1"));

        Assert.AreEqual(0, PushesTo("phone-c1"));
        Assert.HasCount(1, _sent["user:customer-1"]);
    }

    [TestMethod]
    public async Task A_customer_who_turned_order_updates_off_is_not_rung()
    {
        _context.Preferences.Add(new NotificationPreferences { UserId = "customer-1", OrderStatusUpdates = false });
        await _context.SaveChangesAsync();

        await ReadyHandler().Handle(new OrderReadyChangedIntegrationEvent(42, 1, true, CollectorIdentityGuid: "customer-1"));

        Assert.AreEqual(0, PushesTo("phone-c1"));
        Assert.HasCount(1, _sent["user:customer-1"], "the page still moves");
    }

    [TestMethod]
    public async Task A_delivery_made_ready_moves_its_customers_page_and_rings_only_the_rider()
    {
        await ReadyHandler().Handle(new OrderReadyChangedIntegrationEvent(42, 1, true, "rider-1", CustomerIdentityGuid: "customer-1"));

        Assert.HasCount(1, _sent["user:customer-1"], "their page says it is ready and waiting for the rider");
        Assert.AreEqual(0, PushesTo("phone-c1"), "nothing to come for: the rider brings it");
        Assert.AreEqual(1, PushesTo("phone-r1"));
    }

    [TestMethod]
    public async Task A_guest_collecting_is_told_on_their_page()
    {
        await ReadyHandler().Handle(new OrderReadyChangedIntegrationEvent(42, 1, true, CollectorGuestId: "device-9"));

        Assert.HasCount(1, _sent["guest:device-9"]);
        Assert.AreEqual(0, PushesTo("phone-c1"));
    }

    [TestMethod]
    public async Task Brought_back_to_the_board_moves_the_riders_list_and_rings_nobody()
    {
        await ReadyHandler().Handle(new OrderReadyChangedIntegrationEvent(42, 1, false, "rider-1"));

        Assert.AreEqual(0, PushesTo("phone-r1"));
        Assert.HasCount(1, _sent["user:rider-1"]);
    }

    [TestMethod]
    public async Task An_order_no_rider_waits_for_rings_no_rider()
    {
        await ReadyHandler().Handle(new OrderReadyChangedIntegrationEvent(42, 1, true));

        Assert.AreEqual(0, PushesTo("phone-r1"));
        Assert.IsFalse(_sent.ContainsKey("user:rider-1"));
    }

    [TestMethod]
    public void A_stage_this_copy_does_not_know_is_unknown()
    {
        Assert.AreEqual(DeliveryStage.OnTheWay, OrderDeliveryChangedIntegrationEventHandler.StageOf("OnTheWay"));
        Assert.AreEqual(DeliveryStage.Failed, OrderDeliveryChangedIntegrationEventHandler.StageOf("failed"));
        Assert.AreEqual(DeliveryStage.Unknown, OrderDeliveryChangedIntegrationEventHandler.StageOf("Teleported"));
        Assert.AreEqual(DeliveryStage.Unknown, OrderDeliveryChangedIntegrationEventHandler.StageOf(null));
    }

    [TestMethod]
    public async Task The_same_move_heard_twice_rings_the_rider_once()
    {
        var assigned = Move("Assigned", 1);

        await Handler().Handle(assigned);
        await Handler().Handle(assigned);

        Assert.AreEqual(1, PushesTo("phone-r1"));
    }

    [TestMethod]
    public async Task A_move_older_than_the_last_told_rings_nobody()
    {
        await Handler().Handle(Move("OnTheWay", 3));
        await Handler().Handle(Move("Assigned", 2));

        Assert.AreEqual(0, PushesTo("phone-r1"), "a late Assigned after On the way never rings the rider");
        Assert.AreEqual(1, PushesTo("phone-c1"), "only On the way reached the customer");
    }

    [TestMethod]
    public async Task A_delivery_that_could_not_be_handed_over_tells_the_rider_and_the_customer()
    {
        await Handler().Handle(Move("Failed", 4));

        Assert.AreEqual(1, PushesTo("phone-r1"));
        Assert.AreEqual(1, PushesTo("phone-c1"));
        await _fcm.Received().SendNotificationAsync("phone-c1", Arg.Any<string>(), Arg.Any<string>(),
            Arg.Is<Dictionary<string, string>>(d => d["type"] == "order_not_delivered"));
    }

    [TestMethod]
    public async Task The_customer_never_learns_whose_account_has_their_order()
    {
        await Handler().Handle(Move("OnTheWay", 1));

        var payload = _sent["user:customer-1"].Single()[0]!;
        Assert.IsNull(payload.GetType().GetProperty("riderUserId"), "the customer's payload carries no rider id");
        Assert.IsNotNull(_sent["admin"].Single()[0]!.GetType().GetProperty("riderUserId"), "the till's still does");
    }

    [TestMethod]
    public async Task A_phone_rings_for_the_rider_who_signed_in_on_it_last()
    {
        var second = new ClaimsPrincipal(new ClaimsIdentity([new Claim("sub", "rider-2")], "test"));

        await NotificationApi.SubscribeToRiderDeliveries(_context, second, new SubscribeRequest("phone-r1"));

        var onThePhone = await _context.Subscriptions.Where(s => s.FcmToken == "phone-r1" && s.Type == SubscriptionType.RiderDeliveries).ToListAsync();
        Assert.AreEqual("rider-2", onThePhone.Single().UserId);
    }

    [TestMethod]
    public async Task A_rider_switched_off_is_rung_no_more()
    {
        var handler = new StaffAccountChangedIntegrationEventHandler(_context, NullLogger<StaffAccountChangedIntegrationEventHandler>.Instance);

        await handler.Handle(new StaffAccountChangedIntegrationEvent("rider-1", "Ali", ["Rider"], [1], Enabled: true));
        Assert.AreEqual(1, await _context.Subscriptions.CountAsync(s => s.UserId == "rider-1"), "still a rider, still rung");

        await handler.Handle(new StaffAccountChangedIntegrationEvent("rider-1", "Ali", ["Rider"], [1], Enabled: false));
        Assert.AreEqual(0, await _context.Subscriptions.CountAsync(s => s.UserId == "rider-1"));
        Assert.AreEqual(1, await _context.Subscriptions.CountAsync(s => s.UserId == "customer-1"), "nobody else's");
    }
}
