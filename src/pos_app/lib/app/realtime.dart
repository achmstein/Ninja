import 'dart:async';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/network/network_status.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/services/chime_service.dart';
import '../core/brand/brand_provider.dart';
import '../core/orders/own_orders.dart';
import '../core/services/branch_names.dart';
import '../core/services/signalr_service.dart';
import '../core/widgets/pos_toast.dart';
import '../features/catalog/providers/catalog_provider.dart';
import '../features/deliveries/providers/deliveries_provider.dart';
import '../features/orders/providers/pending_orders_provider.dart';
import '../features/places/providers/places_provider.dart';
import '../features/printing/kitchen_printing.dart';
import '../features/service_requests/providers/service_requests_provider.dart';
import '../features/tickets/providers/tickets_provider.dart';
import '../l10n/app_localizations.dart';

/// The till's live updates: hub events to provider refreshes, the way pos_web's use-pos-notifications
/// maps them to query invalidations, and the chime and toast for what waits for a tap
class TillRealtime {
  TillRealtime(this.ref, this.navigatorKey);

  final WidgetRef ref;

  /// Where a toast is said from, outside any one screen
  final GlobalKey<NavigatorState> navigatorKey;
  final List<StreamSubscription<dynamic>> _subscriptions = [];

  /// Connects the hub and listens: once a cashier is signed in
  void connect() {
    final signalR = ref.read(signalRServiceProvider);
    signalR.connect();
    // Printing the kitchen's tickets, when this till is set to: its poll starts here
    ref.read(kitchenPrintHostProvider);

    void refreshTickets() => ref.read(openTicketsProvider.notifier).refresh();
    // An item marked sold out on another till, or a price change from admin
    void refreshCatalog() {
      ref.read(catalogItemsProvider.notifier).refresh();
      ref.invalidate(catalogCategoriesProvider);
    }

    void refreshOrders() => ref.read(pendingOrdersProvider.notifier).refresh();
    void refreshRequests() => ref.read(serviceRequestsProvider.notifier).refresh();
    void refreshRooms() => ref.read(placesProvider.notifier).refresh();
    // Events for another branch still refetch (the refetch carries
    // X-Branch-Id), but only this branch's ring the till
    bool forActiveBranch(Map<String, dynamic> event) {
      final branchId = event['branchId'];
      return branchId == null || branchId == ref.read(selectedBranchIdProvider);
    }

    void toast(PosToastType type, String Function(AppLocalizations l10n) message) {
      final context = navigatorKey.currentContext;
      if (context == null || !context.mounted) return;
      showPosToast(context, type, message(AppLocalizations.of(context)!));
    }

    _subscriptions.add(signalR.onTicketUpdated.listen((_) => refreshTickets()));
    // Customer app orders wait for a cashier's tap, so the till gets the
    // alerts the admin board gets: a chime and a toast when one arrives, and
    // the backend's escalating reminders for anything left waiting (1/2/4/7/
    // 10 min) — from the third one on, ring rather than politely ping.
    _subscriptions.add(
      signalR.onOrderStatusChanged.listen((event) {
        // A kitchen ticket waiting for a printer: nothing on the till changed
        if (event['type'] == 'kitchen_ticket') {
          if (forActiveBranch(event)) ref.read(kitchenPrintHostProvider).nudge();
          return;
        }
        refreshTickets();
        refreshOrders();
        if (!forActiveBranch(event)) return;
        final orderId = (event['orderId'] as num?)?.toInt() ?? 0;
        switch (event['type']) {
          case 'order_submitted':
            // The till that rang it up says nothing: its cashier just did it, and the
            // floor shows it land. Every other till at the branch is told
            unawaited(ownOrders.isOwn(orderId).then((own) {
              if (own) return;
              // An order rung up at another till needs nothing from this one: a quiet
              // line saying who took it. The chime is kept for what waits for a tap
              if (event['source'] == 'Pos') {
                final by = event['takenBy'] as String?;
                toast(PosToastType.info, (l10n) => by == null || by.isEmpty ? l10n.tillOrderToast(orderId) : l10n.tillOrderToastBy(by, orderId));
                return;
              }
              ref.read(chimeServiceProvider).play();
              final name = event['buyerName'] as String?;
              toast(PosToastType.info, (l10n) => name == null || name.isEmpty ? l10n.newOrderToast(orderId) : l10n.newOrderToastFrom(name, orderId));
            }));
          case 'order_reminder':
            final count = (event['reminderCount'] as num?)?.toInt() ?? 1;
            final minutes = (event['minutesPending'] as num?)?.toInt() ?? 0;
            ref.read(chimeServiceProvider).play(times: count >= 3 ? 3 : 1);
            toast(PosToastType.warning, (l10n) => l10n.orderWaitingToast(minutes, orderId));
        }
      }),
    );
    // A customer in a room asked for something — call a waiter, the bill,
    // a controller. Same alert a new order gets: chime + toast.
    _subscriptions.add(
      signalR.onServiceRequestCreated.listen((event) {
        refreshRequests();
        if (!forActiveBranch(event)) return;
        ref.read(chimeServiceProvider).play();
        toast(PosToastType.info, (l10n) => l10n.newServiceRequestToast);
      }),
    );
    _subscriptions.add(signalR.onRoomStatusChanged.listen((_) => refreshRooms()));
    _subscriptions.add(signalR.onCatalogChanged.listen((_) => refreshCatalog()));
    // A delivery given to a rider, out of the door, delivered, its cash in:
    // the board and the rider picker read again (a delivery's bill moves too)
    void refreshDeliveries() {
      ref.read(deliveriesProvider.notifier).refresh();
      ref.invalidate(tillRidersProvider);
    }

    _subscriptions.add(
      signalR.onDeliveryChanged.listen((_) {
        refreshDeliveries();
        refreshTickets();
      }),
    );
    // A phone delivery another branch's till sent here: nobody at this till
    // touched it, so it rings like a new order and says where it came from
    _subscriptions.add(
      signalR.onOrderSentToBranch.listen((event) {
        refreshDeliveries();
        refreshTickets();
        if (event['branchId'] == null || event['branchId'] != ref.read(selectedBranchIdProvider)) return;
        ref.read(chimeServiceProvider).play();
        final orderId = (event['orderId'] as num?)?.toInt() ?? 0;
        final from = (event['fromBranchId'] as num?)?.toInt();
        final takenBy = event['takenBy'] as String?;
        final context = navigatorKey.currentContext;
        if (context == null || !context.mounted) return;
        final branch = branchNameOf(ref.read(allBranchesProvider).value, from, context);
        toast(PosToastType.info,
            (l10n) => takenBy == null || takenBy.isEmpty ? l10n.newSentDeliveryToastNoName(orderId, branch) : l10n.newSentDeliveryToast(orderId, branch, takenBy));
      }),
    );
    // A rider went on duty or off: only the picker moves
    _subscriptions.add(
      signalR.onRiderStatusChanged.listen((_) => ref.invalidate(tillRidersProvider)),
    );
    _subscriptions.add(
      signalR.onBranchSettingsChanged.listen((_) {
        ref.read(branchProvider.notifier).refresh();
        // The brand is edited on the same admin page as the branch settings
        ref.read(brandProvider.notifier).refresh();
      }),
    );
    _subscriptions.add(
      signalR.onReconnected.listen((_) {
        // New connection id: anything missed while offline is refetched
        networkStatus.reportSuccess();
        refreshTickets();
        refreshOrders();
        refreshRequests();
        refreshRooms();
        refreshCatalog();
        refreshDeliveries();
        ref.read(branchProvider.notifier).refresh();
        ref.read(brandProvider.notifier).refresh();
        ref.read(kitchenPrintHostProvider).nudge();
      }),
    );
    }

  void dispose() {
    for (final sub in _subscriptions) {
      sub.cancel();
    }
    _subscriptions.clear();
  }
}
