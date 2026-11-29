import 'dart:async';
import 'core/layout/device_mode.dart';
import 'core/orders/own_orders.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_native_splash/flutter_native_splash.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'core/brand/brand_provider.dart';
import 'package:ninja_app_core/utils/phone.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/providers/locale_provider.dart';
import 'app/router/app_router.dart';
import 'package:ninja_app_core/network/network_status.dart';
import 'features/offline/offline_queue.dart';
import 'features/offline/offline_sale.dart';
import 'features/sending/sending.dart';
import 'package:ninja_app_core/services/chime_service.dart';
import 'core/services/branch_names.dart';
import 'core/services/kiosk_service.dart';
import 'core/services/signalr_service.dart';
import 'package:ninja_app_core/services/update_service.dart';
import 'core/widgets/pos_toast.dart';
import 'l10n/app_localizations.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'core/auth/auth_service.dart';
import 'app/demo/demo.dart';
import 'features/printing/kitchen_printing.dart';
import 'features/catalog/providers/catalog_provider.dart';
import 'features/deliveries/providers/deliveries_provider.dart';
import 'features/orders/providers/pending_orders_provider.dart';
import 'features/places/providers/places_provider.dart';
import 'features/service_requests/providers/service_requests_provider.dart';
import 'features/tickets/providers/tickets_provider.dart';

/// Global navigator key for dialogs shown from outside the widget tree
final rootNavigatorKey = GlobalKey<NavigatorState>();

class NinjaPosApp extends ConsumerStatefulWidget {
  const NinjaPosApp({super.key});

  @override
  ConsumerState<NinjaPosApp> createState() => _NinjaPosAppState();
}

class _NinjaPosAppState extends ConsumerState<NinjaPosApp> with WidgetsBindingObserver {
  final List<StreamSubscription<dynamic>> _signalRSubscriptions = [];

  /// A till on screen all day never comes back to the front, so it asks again
  /// what the business has set (its till items, its features) every few
  /// minutes, as the web till does: a change saved in admin reaches it
  /// without a restart
  Timer? _brandRecheck;
  Timer? _sendSweep;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _initializeApp();
    _brandRecheck = Timer.periodic(const Duration(minutes: 5), (_) => ref.read(brandProvider.notifier).refresh());

    // Sales rung up offline replay the moment the network is back — and at
    // start, in case the till was restarted while some were still waiting
    ref.listenManual(onlineProvider, (previous, next) {
      if (next && previous == false) {
        ref.read(offlineQueueProvider.notifier).drain();
        // The hub may have given up while the network was out
        ref.read(signalRServiceProvider).reconnectIfNeeded();
      }
    });
    Future.microtask(() {
      if (ref.read(onlineProvider)) ref.read(offlineQueueProvider.notifier).drain();
    });

    // Charges a restart cut off are sent again (features/sending); placed
    // ones whose lines never showed are let go after a while
    Future.microtask(() => ref.read(sendingProvider.notifier).resume());
    _sendSweep = Timer.periodic(const Duration(seconds: 3), (_) => ref.read(sendingProvider.notifier).sweep());

    // When the cashier signs in, load branches and connect SignalR
    ref.listenManual(authServiceProvider, (previous, next) {
      if (previous != null && !previous.isAuthenticated && next.isAuthenticated) {
        _connectSignalR();
        ref.read(branchProvider.notifier).loadBranches();
      }
    });
  }

  @override
  void dispose() {
    _brandRecheck?.cancel();
    _sendSweep?.cancel();
    for (final sub in _signalRSubscriptions) {
      sub.cancel();
    }
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  /// The screen said its size (at start it had not yet), or changed it: the
  /// till turns the way it is held (core/layout/device_mode.dart)
  @override
  void didChangeMetrics() {
    applyDeviceMode(View.of(context));
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      final authService = ref.read(authServiceProvider.notifier);
      authService.refreshToken();
      ref.read(signalRServiceProvider).reconnectIfNeeded();
      ref.read(brandProvider.notifier).refresh();
      // Timers and the hub sleep while the till is in the background: an order
      // sent meanwhile is asked for the moment the till is looked at again
      if (!kDemoMode && ref.read(authServiceProvider).isAuthenticated) {
        ref.read(pendingOrdersProvider.notifier).refresh();
        ref.read(serviceRequestsProvider.notifier).refresh();
      }
      // Android drops immersive mode after some system UI; put it back.
      // Not on a phone, which keeps its system bars (main.dart)
      if (!runsAsPhone) {
        SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
      }
      // A till that asked to be pinned stays pinned
      ref.read(kioskServiceProvider).reapply();
    }
  }

  Future<void> _initializeApp() async {
    // Initialize auth service
    await ref.read(authServiceProvider.notifier).initialize();
    // Remove the native splash screen after auth is initialized
    FlutterNativeSplash.remove();

    // New builds from the platform's download page; sales still waiting to replay hold an install back
    final updates = ref.read(updateProvider.notifier);
    updates.isBusy = () => ref.read(offlineQueueProvider).any((sale) => sale.status == OfflineSaleStatus.queued);
    unawaited(updates.start());

    // Connect SignalR and load branches if authenticated
    final authState = ref.read(authServiceProvider);
    if (authState.isAuthenticated) {
      if (!kDemoMode) _connectSignalR();
      unawaited(ref.read(branchProvider.notifier).loadBranches());
    }
  }

  /// Maps hub events to provider refreshes, the way pos_web's
  /// use-pos-notifications maps them to query invalidations.
  void _connectSignalR() {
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
      final context = rootNavigatorKey.currentContext;
      if (context == null || !context.mounted) return;
      showPosToast(context, type, message(AppLocalizations.of(context)!));
    }

    _signalRSubscriptions.add(signalR.onTicketUpdated.listen((_) => refreshTickets()));
    // Customer app orders wait for a cashier's tap, so the till gets the
    // alerts the admin board gets: a chime and a toast when one arrives, and
    // the backend's escalating reminders for anything left waiting (1/2/4/7/
    // 10 min) — from the third one on, ring rather than politely ping.
    _signalRSubscriptions.add(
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
    _signalRSubscriptions.add(
      signalR.onServiceRequestCreated.listen((event) {
        refreshRequests();
        if (!forActiveBranch(event)) return;
        ref.read(chimeServiceProvider).play();
        toast(PosToastType.info, (l10n) => l10n.newServiceRequestToast);
      }),
    );
    _signalRSubscriptions.add(signalR.onRoomStatusChanged.listen((_) => refreshRooms()));
    _signalRSubscriptions.add(signalR.onCatalogChanged.listen((_) => refreshCatalog()));
    // A delivery given to a rider, out of the door, delivered, its cash in:
    // the board and the rider picker read again (a delivery's bill moves too)
    void refreshDeliveries() {
      ref.read(deliveriesProvider.notifier).refresh();
      ref.invalidate(tillRidersProvider);
    }

    _signalRSubscriptions.add(
      signalR.onDeliveryChanged.listen((_) {
        refreshDeliveries();
        refreshTickets();
      }),
    );
    // A phone delivery another branch's till sent here: nobody at this till
    // touched it, so it rings like a new order and says where it came from
    _signalRSubscriptions.add(
      signalR.onOrderSentToBranch.listen((event) {
        refreshDeliveries();
        refreshTickets();
        if (event['branchId'] == null || event['branchId'] != ref.read(selectedBranchIdProvider)) return;
        ref.read(chimeServiceProvider).play();
        final orderId = (event['orderId'] as num?)?.toInt() ?? 0;
        final from = (event['fromBranchId'] as num?)?.toInt();
        final takenBy = event['takenBy'] as String?;
        final context = rootNavigatorKey.currentContext;
        if (context == null || !context.mounted) return;
        final branch = branchNameOf(ref.read(allBranchesProvider).value, from, context);
        toast(PosToastType.info,
            (l10n) => takenBy == null || takenBy.isEmpty ? l10n.newSentDeliveryToastNoName(orderId, branch) : l10n.newSentDeliveryToast(orderId, branch, takenBy));
      }),
    );
    // A rider went on duty or off: only the picker moves
    _signalRSubscriptions.add(
      signalR.onRiderStatusChanged.listen((_) => ref.invalidate(tillRidersProvider)),
    );
    _signalRSubscriptions.add(
      signalR.onBranchSettingsChanged.listen((_) {
        ref.read(branchProvider.notifier).refresh();
        // The brand is edited on the same admin page as the branch settings
        ref.read(brandProvider.notifier).refresh();
      }),
    );
    _signalRSubscriptions.add(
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

  @override
  Widget build(BuildContext context) {
    final router = ref.watch(routerProvider);
    final locale = ref.watch(localeProvider);
    final themeState = ref.watch(themeProvider);

    ThemeData materialTheme(Brightness brightness) => ThemeData(
          colorScheme: ColorScheme.fromSeed(
            seedColor: const Color(0xFF0F172A), // slate-900
            brightness: brightness,
          ),
          useMaterial3: true,
          fontFamily: getFontFamily(locale),
          splashFactory: NoSplash.splashFactory,
          highlightColor: Colors.transparent,
        );

    // Phone numbers are read and shown the way the business's country writes them
    phoneCountry = ref.watch(brandProvider).locale.country;

    return MaterialApp.router(
      title: ref.watch(brandProvider).name.isEmpty ? 'POS' : '${ref.watch(brandProvider).name.primary} POS',
      debugShowCheckedModeBanner: false,
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: const [
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      themeMode: themeState.materialThemeMode,
      theme: materialTheme(Brightness.light),
      darkTheme: materialTheme(Brightness.dark),
      routerConfig: router,
      // No overscroll effect: Android 12's stretch pulled the text out of
      // shape at either end of every list, which on a till read as a glitch
      scrollBehavior: const MaterialScrollBehavior().copyWith(overscroll: false),
      builder: (context, child) {
        final data = themeState.getForuiTheme(context, locale: locale);
        final dark = data.colors.brightness == Brightness.dark;
        // A phone keeps its system bars (core/layout/device_mode.dart): they
        // are see-through over the till's own background, with signs that
        // read on it, where Android's default was a black band on top
        return AnnotatedRegion<SystemUiOverlayStyle>(
          value: SystemUiOverlayStyle(
            statusBarColor: Colors.transparent,
            statusBarIconBrightness: dark ? Brightness.light : Brightness.dark,
            statusBarBrightness: dark ? Brightness.dark : Brightness.light,
            systemNavigationBarColor: data.colors.background,
            systemNavigationBarIconBrightness: dark ? Brightness.light : Brightness.dark,
          ),
          child: FTheme(
            data: data,
            child: FToaster(
              child: child ?? const SizedBox.shrink(),
            ),
          ),
        );
      },
    );
  }
}
