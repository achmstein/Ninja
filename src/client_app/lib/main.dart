import 'dart:async';
import 'dart:ui';
import 'package:flutter/services.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_native_splash/flutter_native_splash.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/brand/brand_fonts.dart';
import 'l10n/app_localizations.dart';
import 'app/router/app_router.dart';
import 'core/auth/auth_service.dart';
import 'core/brand/brand_provider.dart';
import 'core/brand/brand_theme.dart';
import 'core/brand/tenant_brand.dart';
import 'core/brand/brand_style.dart';
import 'core/brand/styles.dart';
import 'core/providers/branch_provider.dart';
import 'features/places/providers/current_place_provider.dart';
import 'core/providers/locale_provider.dart';
import 'features/notifications/application/firebase_service.dart';
import 'features/orders/application/delivery_card_service.dart';
import 'app/session_notification/session_notification_service.dart';
import 'core/services/signalr_service.dart';
import 'core/theme/theme_provider.dart';
import 'core/theme/ninja_theme.dart';
import 'core/ui/island.dart';
import 'features/cart/application/cart_service.dart';
import 'features/cart/widgets/tray_flights.dart';
import 'features/menu/providers/favorites_provider.dart';
import 'features/menu/data/menu_repository.dart';
import 'features/notifications/data/notification_repository.dart';
import 'features/bills/data/bills_repository.dart';
import 'features/orders/data/order_repository.dart';
import 'features/places/data/place_repository.dart';
import 'features/settings/providers/settings_provider.dart';
import 'features/places/providers/at_branch_provider.dart';

void main() async {
  // debugPrint still writes in a release build, and what the app logs names customers (their name,
  // email, phone): a phone's log is readable by anyone with a cable, so a release build logs nothing
  if (kReleaseMode) debugPrint = (String? message, {int? wrapWidth}) {};
  WidgetsBinding widgetsBinding = WidgetsFlutterBinding.ensureInitialized();
  FlutterNativeSplash.preserve(widgetsBinding: widgetsBinding);

  await initializeLocale();
  await initializeBranch();
  await initializeCurrentPlace();
  await initializeBrand();

  // Initialize Firebase before setting up Crashlytics handlers
  try {
    await Firebase.initializeApp();

    // Set up background message handler
    FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);

    // Send Flutter errors to Crashlytics
    FlutterError.onError = FirebaseCrashlytics.instance.recordFlutterFatalError;

    // Send async errors to Crashlytics
    PlatformDispatcher.instance.onError = (error, stack) {
      FirebaseCrashlytics.instance.recordError(error, stack, fatal: true);
      return true;
    };
  } catch (_) {
    // Firebase not configured - app will work without crash reporting
  }

  runApp(
    const ProviderScope(
      child: NinjaApp(),
    ),
  );
}

class NinjaApp extends ConsumerStatefulWidget {
  const NinjaApp({super.key});

  @override
  ConsumerState<NinjaApp> createState() => _NinjaAppState();
}

class _NinjaAppState extends ConsumerState<NinjaApp>
    with WidgetsBindingObserver {
  final List<StreamSubscription<dynamic>> _signalRSubscriptions = [];
  bool _wasAuthenticated = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    // A first visit opens at the owner's first branch: the nearest one instead once the phone says
    // where the customer is, unless they are at a branch already
    ref.listenManual(branchProvider.select((s) => s.guessed), (_, guessed) {
      if (guessed) {
        unawaited(ref.read(branchProvider.notifier).moveToNearest(atBranch: () => ref.read(atBranchProvider)));
      }
    }, fireImmediately: true);
    // The customer moved to another branch: the order comes along
    ref.listenManual<int?>(selectedBranchIdProvider, (previous, next) {
      if (previous != null && next != null && previous != next) {
        unawaited(ref.read(cartProvider.notifier).followBranch(next));
      }
    });
    _initializeApp();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _cancelSignalRSubscriptions();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && _wasAuthenticated) {
      ref.read(signalRServiceProvider).reconnectIfNeeded();
      // What the till did while the app was away (an order confirmed, a bill paid) came over a
      // connection that was down: asked again, so the dock and the bills show it on return
      ref.read(ordersProvider.notifier).refresh();
      ref.read(myBillsProvider.notifier).refresh();
      ref.read(myStaysProvider.notifier).refresh();
      ref.read(myReservationsProvider.notifier).refresh();
      ref.read(branchProvider.notifier).refreshSilently();
      ref.read(brandProvider.notifier).refresh();
      final branchId = ref.read(selectedBranchIdProvider);
      if (branchId != null) ref.invalidate(placesProvider(branchId));
      _reregisterNotificationsIfEnabled();
    }
  }

  void _reregisterNotificationsIfEnabled() {
    final prefs = ref.read(settingsProvider).preferences;
    if (prefs.orderStatusUpdates) {
      _registerForNotifications();
    }
  }

  Future<void> _initializeApp() async {
    try {
      await ref.read(authServiceProvider.notifier).initialize();

      final authState = ref.read(authServiceProvider);
      if (authState.isAuthenticated) {
        _connectSignalR();
        _wasAuthenticated = true;
        // Start session notification listener — it will eagerly fetch
        // sessions and show the notification if one is already active.
        ref.read(sessionNotificationServiceProvider).startListening();
        ref.read(deliveryCardServiceProvider).startListening();
      }
    } catch (e, stack) {
      debugPrint('App initialization error: $e\n$stack');
    } finally {
      FlutterNativeSplash.remove();
    }

    // Initialize Firebase messaging in background (never blocks UI)
    unawaited(_initializeFirebaseMessaging());

    // Listen for navigation from native (e.g. notification tap)
    const navigationChannel = MethodChannel('com.chillax.client/navigation');
    navigationChannel.setMethodCallHandler((call) async {
      if (call.method == 'navigateTo') {
        final route = call.arguments as String?;
        if (route != null) {
          final router = ref.read(routerProvider);
          router.go(route);
        }
      }
    });
  }

  Future<void> _initializeFirebaseMessaging() async {
    try {
      await ref.read(firebaseServiceProvider).initialize();

      if (ref.read(authServiceProvider).isAuthenticated) {
        _registerForNotifications();
      }
    } catch (e) {
      debugPrint('Firebase messaging initialization failed: $e');
    }
  }

  void _cancelSignalRSubscriptions() {
    for (final sub in _signalRSubscriptions) {
      sub.cancel();
    }
    _signalRSubscriptions.clear();
  }

  void _registerForNotifications() {
    final lang = ref.read(localeProvider).languageCode;
    final notificationRepo = ref.read(notificationRepositoryProvider);

    notificationRepo.registerForOrderNotifications(preferredLanguage: lang);
    notificationRepo.registerForSessionNotifications(preferredLanguage: lang);

    ref.read(firebaseServiceProvider).onTokenRefresh((_) {
      final lang = ref.read(localeProvider).languageCode;
      ref.read(notificationRepositoryProvider).registerForOrderNotifications(
        preferredLanguage: lang,
      );
      ref.read(notificationRepositoryProvider).registerForSessionNotifications(
        preferredLanguage: lang,
      );
    });
  }

  void _connectSignalR() {
    final signalR = ref.read(signalRServiceProvider);
    signalR.connect();

    _signalRSubscriptions.add(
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
    _signalRSubscriptions.add(
      signalR.onOrderStatusChanged.listen((_) {
        ref.read(ordersProvider.notifier).refresh();
        ref.read(myBillsProvider.notifier).refresh();
        WidgetsBinding.instance.ensureVisualUpdate();
      }),
    );
    _signalRSubscriptions.add(
      signalR.onBranchSettingsChanged.listen((_) async {
        // The brand is edited on the same admin page as the branch settings
        unawaited(ref.read(brandProvider.notifier).refresh());
        await ref.read(branchProvider.notifier).refreshSilently();
        WidgetsBinding.instance.ensureVisualUpdate();
      }),
    );
    _signalRSubscriptions.add(
      signalR.onCatalogChanged.listen((_) {
        // An item went sold out (or came back) at the till: drop every
        // cached menu (all locales and branches) so the open screen refetches
        ref.invalidate(groupedMenuItemsProvider);
        ref.invalidate(topMenuItemsProvider);
        WidgetsBinding.instance.ensureVisualUpdate();
      }),
    );
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authServiceProvider);
    final router = ref.watch(routerProvider);
    final themeState = ref.watch(themeProvider);
    final locale = ref.watch(localeProvider);
    final brand = ref.watch(brandProvider);
    final brandName = ref.watch(brandNameProvider);
    // The style's defaults fill whatever seed the business left unset
    final brandFont = brandFontFor(withStyleDefaults(brand.theme), locale);
    final themeMode = themeState.themeMode;

    if (authState.isAuthenticated && !_wasAuthenticated) {
      _wasAuthenticated = true;
      try {
        if (authState.userId != null) {
          FirebaseCrashlytics.instance.setUserIdentifier(authState.userId!);
        }
      } catch (_) {}
      _connectSignalR();
      _registerForNotifications();
      ref.read(sessionNotificationServiceProvider).startListening();
      ref.read(deliveryCardServiceProvider).startListening();
    } else if (!authState.isAuthenticated && _wasAuthenticated) {
      _wasAuthenticated = false;
      _cancelSignalRSubscriptions();
      ref.read(notificationRepositoryProvider).unregisterFromOrderNotifications();
      ref.read(notificationRepositoryProvider).unregisterFromSessionNotifications();
      ref.read(sessionNotificationServiceProvider).stopListening();
      ref.read(deliveryCardServiceProvider).stopListening();
      ref.invalidate(favoritesProvider);
    }

    final light = _materialTheme(Brightness.light, locale, brand, brandFont);
    final dark = _materialTheme(Brightness.dark, locale, brand, brandFont);

    return MaterialApp.router(
      title: brandName,
      debugShowCheckedModeBanner: false,
      routerConfig: router,
      // Standard Arabic is its own locale (ar_001); Egyptian stays plain ar
      locale: locale.languageCode == 'ar' && brand.locale.speaksStandardArabic ? const Locale('ar', '001') : locale,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
      theme: light,
      darkTheme: dark,
      themeMode: themeMode == AppThemeMode.light
          ? ThemeMode.light
          : themeMode == AppThemeMode.dark
              ? ThemeMode.dark
              : ThemeMode.system,
      builder: (context, child) {
        return BrandFont(
          family: brandFont,
          child: NinjaSchemes(
            light: light,
            dark: dark,
            child: IslandHost(child: TrayFlightLayer(child: child ?? const SizedBox.shrink())),
          ),
        );
      },
    );
  }

  /// The app's theme for [brightness]: the brand's colours on the neutral
  /// palette (NinjaTheme, read as `context.theme`) with Material's around it,
  /// set in the locale's family or the tenant's font for it
  static ThemeData _materialTheme(Brightness brightness, Locale locale, TenantBrand brand, String? brandFont) {
    final theme = materialThemeFor(
      ThemeState.themeFor(brightness, brand),
      fontFamily: getFontFamily(locale),
      // The brand's style: its layout, headings and the measures they move
      extensions: [BrandStyle.fromTheme(brand.theme)],
    );
    if (brandFont == null) return theme;
    return theme.copyWith(textTheme: brandTextTheme(brandFont, theme.textTheme));
  }
}
