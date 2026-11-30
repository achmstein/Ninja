import '../core/services/signalr_service.dart';
import '../core/widgets/kds_toast.dart';
import '../features/kitchen/printing/kitchen_printing.dart';
import '../features/kitchen/providers/kitchen_orders_provider.dart';
import '../l10n/app_localizations.dart';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/brand/brand_provider.dart';
import 'package:ninja_app_core/network/network_status.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/services/chime_service.dart';

/// The kitchen's live updates: hub events to the board's refresh, the way kds_web's use-kitchen-notifications maps them to query invalidations, and the chime and toast for a new or cancelled order
class KitchenRealtime {
  KitchenRealtime(this.ref, this.navigatorKey);

  final WidgetRef ref;

  /// Where a toast is said from, outside any one screen
  final GlobalKey<NavigatorState> navigatorKey;
  final List<StreamSubscription<Object?>> _subscriptions = [];

  void _refreshBoard() => ref.read(kitchenOrdersProvider.notifier).refresh();

  /// Connects the hub and listens: once somebody is signed in
  void connect() {
    final signalR = ref.read(signalRServiceProvider);
    signalR.connect();
    // Printing the kitchen's tickets, when this tablet is set to: its poll starts here
    ref.read(kitchenPrintHostProvider);

    // Events for another branch still refetch (the refetch carries
    // X-Branch-Id), but only this branch's ring the kitchen. An event with
    // no branch id is for everyone.
    bool forActiveBranch(Map<String, dynamic> event) {
      final branchId = event['branchId'];
      return branchId == null || branchId == ref.read(selectedBranchIdProvider);
    }

    void toast(KdsToastType type, String Function(AppLocalizations l10n) message) {
      final context = navigatorKey.currentContext;
      if (context == null || !context.mounted) return;
      showKdsToast(context, type, message(AppLocalizations.of(context)!));
    }

    // Every order event moves something on the board — a confirmation lands
    // a card, a Ready or Bring back on another screen moves one, a
    // cancellation turns one red. A confirmation is worth a sound, and so is
    // a cancellation: nobody looks again at a card they have already read.
    _subscriptions.add(
      signalR.onOrderStatusChanged.listen((event) {
        // A ticket waiting for a kitchen printer: nothing on the board changed
        if (event['type'] == 'kitchen_ticket') {
          if (forActiveBranch(event)) ref.read(kitchenPrintHostProvider).nudge();
          return;
        }
        _refreshBoard();
        if (!forActiveBranch(event)) return;
        final orderId = (event['orderId'] as num?)?.toInt() ?? 0;
        if (event['type'] == 'order_voided') {
          ref.read(chimeServiceProvider).play();
          toast(KdsToastType.error, (l10n) => l10n.orderCancelledToast(orderId));
          return;
        }
        if (event['type'] != 'order_confirmed') return;
        final name = event['buyerName'] as String?;
        ref.read(chimeServiceProvider).play();
        toast(
          KdsToastType.info,
          (l10n) => name == null || name.isEmpty ? l10n.newOrderToast(orderId) : l10n.newOrderToastFrom(name, orderId),
        );
      }),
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
        _refreshBoard();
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
