import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_native_splash/flutter_native_splash.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/brand/brand_provider.dart';
import 'app/router/navigator_key.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/providers/locale_provider.dart';
import 'app/realtime.dart';
import 'app/router/app_router.dart';
import 'package:ninja_app_core/network/network_status.dart';
import 'core/services/push_service.dart';
import 'core/services/signalr_service.dart';
import 'package:ninja_app_core/services/update_service.dart';
import 'l10n/app_localizations.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'core/auth/auth_service.dart';
import 'features/deliveries/providers/deliveries_provider.dart';
import 'features/deliveries/services/way_reporter.dart';

class NinjaRiderApp extends ConsumerStatefulWidget {
  const NinjaRiderApp({super.key});

  @override
  ConsumerState<NinjaRiderApp> createState() => _NinjaRiderAppState();
}

class _NinjaRiderAppState extends ConsumerState<NinjaRiderApp> with WidgetsBindingObserver {
  late final _realtime = RiderRealtime(ref, rootNavigatorKey);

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

    // When the rider signs in: branches, the live hub, the phone's push
    // registration, and where they stand on duty
    ref.listenManual(authServiceProvider, (previous, next) {
      if (previous != null && !previous.isAuthenticated && next.isAuthenticated) {
        _realtime.connect();
        ref.read(branchProvider.notifier).loadBranches();
      }
    });

    // A delivery on the way: the customer's card follows the rider, for as long as one is out
    ref.listenManual(deliveriesProvider.select((d) => d.value?.anyOut), (previous, out) {
      if (out == null || out == previous) return;
      final reporter = ref.read(wayReporterProvider);
      if (!out) {
        reporter.stop();
        return;
      }
      final context = rootNavigatorKey.currentContext;
      final l10n = context == null ? null : AppLocalizations.of(context);
      reporter.start(WayNotice(
        title: l10n?.onADelivery ?? 'On a delivery',
        text: l10n?.onADeliveryHint ?? 'The customer sees how close you are',
      ));
    });

    // The branch decides where the till lists the rider and which deliveries show
    ref.listenManual(selectedBranchIdProvider, (previous, next) {
      if (next != null && next != previous && ref.read(authServiceProvider).isAuthenticated) {
        ref.read(pushServiceProvider).register();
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
    if (!ref.read(authServiceProvider).isAuthenticated) return;
    if (state == AppLifecycleState.resumed) {
      ref.read(authServiceProvider.notifier).refreshToken();
      ref.read(signalRServiceProvider).reconnectIfNeeded();
      ref.read(brandProvider.notifier).refresh();
      // Whatever was given or taken while the phone was in a pocket, then polling again
      ref.read(deliveriesProvider.notifier).resume();
      ref.read(dutyProvider.notifier).resume();
    } else if (state == AppLifecycleState.paused) {
      // Maps is in front on the way to a door: stop polling a list nobody
      // sees, but the rider stays on duty (only the switch takes them off)
      ref.read(deliveriesProvider.notifier).pause();
    }
  }

  Future<void> _initializeApp() async {
    await ref.read(authServiceProvider.notifier).initialize();
    FlutterNativeSplash.remove();

    // New builds from the platform's download page; never offered while a delivery is out
    final updates = ref.read(updateProvider.notifier);
    updates.isBusy = () => ref.read(deliveriesProvider).value?.anyOut ?? false;
    unawaited(updates.start());

    if (ref.read(authServiceProvider).isAuthenticated) {
      _realtime.connect();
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

    final brand = ref.watch(brandProvider).name;
    return MaterialApp.router(
      onGenerateTitle: (context) {
        final l10n = AppLocalizations.of(context)!;
        return brand.isEmpty ? l10n.appName : l10n.riderAppTitle(brand.primary);
      },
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
