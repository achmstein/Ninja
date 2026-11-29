import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../l10n/app_localizations.dart';
import '../brand/brand_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../motion/motion.dart';
import '../providers/branch_provider.dart';
import '../providers/branch_switch.dart';
import 'nearest_branch_primer.dart';
import '../providers/current_place_provider.dart';
import '../shell/item_layer.dart';
import '../shell/dock_bill.dart';
import '../shell/top_bar.dart';
import '../shell/tuck.dart';
import '../ui/ui.dart';
import '../../features/cart/services/cart_service.dart';
import '../../features/cart/services/order_move.dart';
import '../../features/delivery/providers/delivery_providers.dart';
import '../../features/cart/widgets/tray.dart';
import '../../features/cart/widgets/tray_flights.dart';
import '../../features/cart/widgets/tray_model.dart';
import '../../features/menu/item_link.dart';
import '../../features/promotions/promotion.dart';
import '../../features/orders/providers/order_providers.dart';
import '../../features/places/models/place.dart';
import '../../features/places/models/place_models.dart';
import '../../features/places/providers/place_providers.dart';
import '../../features/profile/providers/loyalty_provider.dart';
import 'dock_parts.dart';

part 'main_scaffold_view.dart';

/// Tracks the current route for tab-aware refreshing
class CurrentRouteNotifier extends Notifier<String> {
  @override
  String build() => '/menu';

  void setRoute(String route) {
    state = route;
  }
}

final currentRouteProvider = NotifierProvider<CurrentRouteNotifier, String>(
  CurrentRouteNotifier.new,
);

/// One of the app's tabs: where it goes, how it looks, and the place held
/// that the visit tab counts down for
typedef DockTab = ({String route, IconData icon, String label, Reservation? hold});

/// The app's frame in the Ninja style (client_web's routes/__root.tsx and
/// components/ninja/shell): the top bar over the page, and the dock
/// floating off the bottom edge, one dark slab holding the tabs and, above
/// them, the row of what can be acted on now: on the menu the order (the
/// tray, which opens into it), else the order on its way, the table or room
/// or the bill running. Scrolling down tucks the tabs away and sends the
/// top bar up. An item opens between the two ([ItemLayer]): over the page and
/// its bar, under the dock.
class MainScaffold extends ConsumerStatefulWidget {
  final Widget child;

  const MainScaffold({super.key, required this.child});

  @override
  ConsumerState<MainScaffold> createState() => _MainScaffoldState();
}

class _MainScaffoldState extends ConsumerState<MainScaffold> with TickerProviderStateMixin {
  late final TrayMotion _tray = TrayMotion(this);
  bool _wasExpanded = false;
  bool _primerScheduled = false;

  /// The items' layer, and the page it was opened on
  final _items = GlobalKey<NavigatorState>(debugLabel: 'items');
  String? _location;

  late final Timer _promotionAgain;
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();

    // Moving into a room means the customer left their table, so forget it.
    // Driven by the session appearing rather than by the join button, so it
    // also covers a session a cashier starts for a walk-in.
    ref.listenManual(myStaysProvider, (_, next) {
      final inRoom = next.whenOrNull(
            data: (sessions) => sessions.any((s) => s.status == StayStatus.active),
          ) ??
          false;
      if (inRoom && ref.read(currentPlaceProvider) != null) {
        ref.read(currentPlaceProvider.notifier).clear();
      }
    });

    // The address decides the branch: a delivery's order moves to the one that serves it
    // After the frame: switching the branch from inside the delivery state's own update would rebuild it
    // twice in one frame. Still wanted then, and not the branch already, it moves.
    ref.listenManual(deliveryStateProvider.select((d) => d.moveTo), (_, next) {
      if (next == null) return;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || ref.read(deliveryStateProvider).moveTo != next) return;
        ref.read(branchProvider.notifier).selectBranch(next);
      });
    }, fireImmediately: true);

    // Why the app would like the customer's position, before the phone asks: once the branches are in
    // and the menu has settled, where there is more than one to choose between
    ref.listenManual(branchProvider.select((s) => s.branches.length), (_, count) {
      if (count < 2 || _primerScheduled) return;
      _primerScheduled = true;
      Future<void>.delayed(const Duration(milliseconds: 1200), () {
        if (mounted) maybeAskNearestBranch(context, ref);
      });
    }, fireImmediately: true);

    // The order moved to another branch and something in it changed: said on the island
    ref.listenManual(orderMoveProvider, (_, next) {
      if (next != null && mounted) sayOrderMoved(context, ref.read(branchProvider).branches, next);
    });

    trayFlights.addListener(_onFlights);

    // The promotion asked again now and then and on coming back to the app, so one switched off goes without a
    // restart. Kept here, with the frame, so it stops with it
    _promotionAgain = Timer.periodic(promotionFresh, (_) => ref.invalidate(livePromotionProvider));
    _lifecycle = AppLifecycleListener(onResume: () => ref.invalidate(livePromotionProvider));

    // The order opened: what it will be checked against is fresh (points earned since, no stale error)
    _tray.addListener(() {
      if (_tray.expanded == _wasExpanded) return;
      _wasExpanded = _tray.expanded;
      // The dock follows the order: opened while the tabs were tucked away, the dock goes whole and the
      // page stops tucking it, where the shell kept its tucked layout and the sheet stood half under the dock
      setState(() {});
      ref.read(orderOpenProvider.notifier).set(_tray.expanded);
      if (!_tray.expanded) return;
      ref.read(checkoutProvider.notifier).reset();
      if (ref.read(featuresProvider).loyalty) ref.read(loyaltyProvider.notifier).loadLoyaltyInfo();
    });
  }

  void _onFlights() => setState(() {});

  @override
  void dispose() {
    _promotionAgain.cancel();
    _lifecycle.dispose();
    trayFlights.removeListener(_onFlights);
    _tray.dispose();
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final location = GoRouterState.of(context).matchedLocation;
    final moved = _location != null && _location != location;
    _location = location;
    Future.microtask(() {
      if (mounted) {
        ref.read(currentRouteProvider.notifier).setRoute(location);
        // Another page: it starts with its bar, and an item open on the last one goes with it
        if (moved) {
          ref.read(topBarHiddenProvider.notifier).set(false);
          final items = _items.currentState;
          if (items != null && items.canPop()) items.popUntil((route) => route.isFirst);
        }
      }
    });
  }

  @override
  Widget build(BuildContext context) => _screen(context);

}
