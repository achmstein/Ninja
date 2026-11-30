import 'dart:async';
import 'core/layout/device_mode.dart';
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
import 'app/realtime.dart';
import 'app/router/app_router.dart';
import 'package:ninja_app_core/network/network_status.dart';
import 'features/offline/offline_queue.dart';
import 'features/offline/offline_sale.dart';
import 'features/sending/sending.dart';
import 'core/services/kiosk_service.dart';
import 'core/services/signalr_service.dart';
import 'package:ninja_app_core/services/update_service.dart';
import 'l10n/app_localizations.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'core/auth/auth_service.dart';
import 'app/demo/demo.dart';
import 'features/orders/providers/pending_orders_provider.dart';
import 'features/service_requests/providers/service_requests_provider.dart';

/// Global navigator key for dialogs shown from outside the widget tree
final rootNavigatorKey = GlobalKey<NavigatorState>();

class NinjaPosApp extends ConsumerStatefulWidget {
  const NinjaPosApp({super.key});

  @override
  ConsumerState<NinjaPosApp> createState() => _NinjaPosAppState();
}

class _NinjaPosAppState extends ConsumerState<NinjaPosApp> with WidgetsBindingObserver {
  late final _realtime = TillRealtime(ref, rootNavigatorKey);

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
        _realtime.connect();
        ref.read(branchProvider.notifier).loadBranches();
      }
    });
  }

  @override
  void dispose() {
    _brandRecheck?.cancel();
    _sendSweep?.cancel();
    _realtime.dispose();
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
      if (!kDemoMode) _realtime.connect();
      unawaited(ref.read(branchProvider.notifier).loadBranches());
    }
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
