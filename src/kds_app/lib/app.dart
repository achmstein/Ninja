import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_native_splash/flutter_native_splash.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/brand/brand_provider.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/providers/locale_provider.dart';
import 'app/realtime.dart';
import 'app/router/app_router.dart';
import 'package:ninja_app_core/network/network_status.dart';
import 'core/services/kiosk_service.dart';
import 'core/services/signalr_service.dart';
import 'package:ninja_app_core/services/update_service.dart';
import 'l10n/app_localizations.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'core/auth/auth_service.dart';
import 'app/demo/demo.dart';
import 'features/kitchen/providers/kitchen_orders_provider.dart';

/// Global navigator key for dialogs shown from outside the widget tree
final rootNavigatorKey = GlobalKey<NavigatorState>();

class NinjaKdsApp extends ConsumerStatefulWidget {
  const NinjaKdsApp({super.key});

  @override
  ConsumerState<NinjaKdsApp> createState() => _NinjaKdsAppState();
}

class _NinjaKdsAppState extends ConsumerState<NinjaKdsApp> with WidgetsBindingObserver {
  late final _realtime = KitchenRealtime(ref, rootNavigatorKey);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _initializeApp();

    // The hub may have given up while the network was out; reopen it the
    // moment the backend answers again
    ref.listenManual(onlineProvider, (previous, next) {
      if (next && previous == false) ref.read(signalRServiceProvider).reconnectIfNeeded();
    });

    // When the kitchen signs in, load branches and connect SignalR
    ref.listenManual(authServiceProvider, (previous, next) {
      if (previous != null && !previous.isAuthenticated && next.isAuthenticated) {
        _realtime.connect();
        ref.read(branchProvider.notifier).loadBranches();
      }
    });
  }

  @override
  void dispose() {
    _realtime.dispose();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      final authService = ref.read(authServiceProvider.notifier);
      authService.refreshToken();
      ref.read(signalRServiceProvider).reconnectIfNeeded();
      ref.read(brandProvider.notifier).refresh();
      // Whatever was confirmed while the screen was away
      _refreshBoard();
      // Android drops immersive mode after some system UI; put it back
      SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
      // A display that asked to be pinned stays pinned
      ref.read(kioskServiceProvider).reapply();
    }
  }

  Future<void> _initializeApp() async {
    // Initialize auth service
    await ref.read(authServiceProvider.notifier).initialize();
    // Remove the native splash screen after auth is initialized
    FlutterNativeSplash.remove();

    // New builds from the platform's download page
    unawaited(ref.read(updateProvider.notifier).start());

    // Connect SignalR and load branches if authenticated
    final authState = ref.read(authServiceProvider);
    if (authState.isAuthenticated) {
      if (!kDemoMode) _realtime.connect();
      unawaited(ref.read(branchProvider.notifier).loadBranches());
    }
  }

  void _refreshBoard() => ref.read(kitchenOrdersProvider.notifier).refresh();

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

    return MaterialApp.router(
      title: ref.watch(brandProvider).name.isEmpty ? 'Kitchen' : '${ref.watch(brandProvider).name.primary} Kitchen',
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
      builder: (context, child) {
        return FTheme(
          data: themeState.getForuiTheme(context, locale: locale),
          child: FToaster(
            child: child ?? const SizedBox.shrink(),
          ),
        );
      },
    );
  }
}
