import '../core/brand/brand_provider.dart';
import '../core/providers/branch_provider.dart';
import '../core/services/signalr_service.dart';
import '../features/bills/data/bills_repository.dart';
import '../features/menu/data/menu_repository.dart';
import '../features/notifications/data/notification_repository.dart';
import '../features/orders/data/order_repository.dart';
import '../features/places/data/place_repository.dart';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// The customer app's live updates: hub events to provider refreshes (places, stays, bills, orders,
/// the branch and brand, the menu), the way client_web's hub maps them to query invalidations
class CustomerRealtime {
  CustomerRealtime(this.ref);

  final WidgetRef ref;
  final List<StreamSubscription<dynamic>> _subscriptions = [];

  /// Connects the hub and listens: once somebody is signed in
  void connect() {
    final signalR = ref.read(signalRServiceProvider);
    signalR.connect();

    _subscriptions.add(
      signalR.onRoomStatusChanged.listen((_) {
        final branchId = ref.read(selectedBranchIdProvider);
        if (branchId != null) ref.invalidate(placesProvider(branchId));
        ref.read(myStaysProvider.notifier).refresh();
        ref.read(myReservationsProvider.notifier).refresh();
        ref.read(myBillsProvider.notifier).refresh();
        ref.invalidate(roomAvailabilitySubscriptionProvider);
        WidgetsBinding.instance.ensureVisualUpdate();
      }),
    );
    _subscriptions.add(
      signalR.onOrderStatusChanged.listen((_) {
        ref.read(ordersProvider.notifier).refresh();
        ref.read(myBillsProvider.notifier).refresh();
        WidgetsBinding.instance.ensureVisualUpdate();
      }),
    );
    _subscriptions.add(
      signalR.onBranchSettingsChanged.listen((_) async {
        // The brand is edited on the same admin page as the branch settings
        unawaited(ref.read(brandProvider.notifier).refresh());
        await ref.read(branchProvider.notifier).refreshSilently();
        WidgetsBinding.instance.ensureVisualUpdate();
      }),
    );
    _subscriptions.add(
      signalR.onCatalogChanged.listen((_) {
        // An item went sold out (or came back) at the till: drop every
        // cached menu (all locales and branches) so the open screen refetches
        ref.invalidate(groupedMenuItemsProvider);
        ref.invalidate(topMenuItemsProvider);
        WidgetsBinding.instance.ensureVisualUpdate();
      }),
    );
  }

  /// Stops listening: signed out, or the app closing
  void cancel() {
    for (final sub in _subscriptions) {
      sub.cancel();
    }
    _subscriptions.clear();
  }
}
