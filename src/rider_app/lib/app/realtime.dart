import '../app/router/app_router.dart';
import '../core/services/push_service.dart';
import '../core/services/signalr_service.dart';
import '../core/widgets/rider_toast.dart';
import '../features/deliveries/providers/deliveries_provider.dart';
import '../l10n/app_localizations.dart';
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/brand/brand_provider.dart';
import 'package:ninja_app_core/network/network_status.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/services/chime_service.dart';

/// The rider's live updates: the hub and the phone's pushes to the list's refresh, the duty switch resumed, and the chime and toast for a delivery given, ready, met at the door or taken back
class RiderRealtime {
  RiderRealtime(this.ref, this.navigatorKey);

  final WidgetRef ref;

  /// Where a toast is said from, outside any one screen
  final GlobalKey<NavigatorState> navigatorKey;
  final List<StreamSubscription<Object?>> _subscriptions = [];

  void _refresh() => ref.read(deliveriesProvider.notifier).refresh();

  void _toast(RiderToastType type, String Function(AppLocalizations l10n) message) {
    final context = navigatorKey.currentContext;
    if (context == null || !context.mounted) return;
    showRiderToast(context, type, message(AppLocalizations.of(context)!));
  }

  /// Connects the hub and listens: once somebody is signed in
  void connect() {
    final signalR = ref.read(signalRServiceProvider);
    signalR.connect();
    ref.read(dutyProvider.notifier).resume();

    for (final sub in _subscriptions) {
      sub.cancel();
    }
    _subscriptions.clear();

    // A delivery given, taken back or moved on: the list refetches. The push
    // says it out loud when the app is open; the hub only refreshes, so a
    // delivery is never rung twice.
    _subscriptions.add(signalR.onDeliveryChanged.listen((_) => _refresh()));
    _subscriptions.add(
      signalR.onBranchSettingsChanged.listen((_) {
        ref.read(branchProvider.notifier).refresh();
        ref.read(brandProvider.notifier).refresh();
      }),
    );
    _subscriptions.add(
      signalR.onReconnected.listen((_) {
        networkStatus.reportSuccess();
        _refresh();
        ref.read(branchProvider.notifier).refresh();
      }),
    );

    final push = ref.read(pushServiceProvider);
    _subscriptions.add(
      push.events.listen((event) {
        _refresh();
        if (event.opened) {
          // Tapped in the shade: the list, with that delivery brought into view.
          // Through the router, which exists even before any screen is mounted
          // (a tap that opened the app from cold)
          if (event.orderId > 0) ref.read(focusedDeliveryProvider.notifier).focus(event.orderId);
          ref.read(routerProvider).go('/');
          return;
        }
        if (event.type == 'delivery_assigned') {
          ref.read(chimeServiceProvider).play(times: 2);
          _toast(RiderToastType.info, (l10n) => l10n.newDelivery(event.orderId));
        } else if (event.type == 'delivery_ready') {
          ref.read(chimeServiceProvider).play();
          _toast(RiderToastType.success, (l10n) => l10n.deliveryReady(event.orderId));
        } else if (event.type == 'customer_coming') {
          ref.read(chimeServiceProvider).play();
          _toast(RiderToastType.success, (l10n) => l10n.customerComingFor(event.orderId));
        } else if (event.type == 'delivery_unassigned') {
          _toast(RiderToastType.warning, (l10n) => l10n.deliveryTakenBack(event.orderId));
        }
      }),
    );
    push.register();
  }

  void dispose() {
    for (final sub in _subscriptions) {
      sub.cancel();
    }
    _subscriptions.clear();
  }
}
