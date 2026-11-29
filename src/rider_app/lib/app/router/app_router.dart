import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'navigator_key.dart';
import '../../core/auth/auth_service.dart';
import 'package:ninja_staff_ui/brand_mark.dart';
import '../../l10n/app_localizations.dart';
import '../shell/rider_shell.dart';
import '../../features/auth/screens/login_screen.dart';
import '../../features/deliveries/screens/deliveries_screen.dart';
import '../../features/deliveries/screens/today_screen.dart';
import '../../features/settings/screens/settings_screen.dart';

/// What shows while the rider app reads its session and business: Ninja's
/// own chrome, as control_web's splash draws it (the business's mark takes over
/// once it is known), on black. The native launch splash before it is drawn
/// to match (src/scripts/generate-app-icons.mjs).
class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  static const _background = Color(0xFF000000);
  static const _muted = Color(0xFFA1A1AA);

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: _background,
      body: Center(
        child: _SplashBody(
          lockup: PlatformLockup(
            label: 'RIDER',
            color: Colors.white,
            labelColor: _muted,
            lineColor: Color(0xFF3F3F46),
          ),
          muted: _muted,
        ),
      ),
    );
  }
}

/// The lockup, and under it a small spinner and what the app is doing
class _SplashBody extends StatelessWidget {
  final Widget lockup;
  final Color muted;

  const _SplashBody({required this.lockup, required this.muted});

  @override
  Widget build(BuildContext context) {
    final label = AppLocalizations.of(context)?.starting ?? 'Starting…';
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        lockup,
        const SizedBox(height: 32),
        Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(
              width: 16,
              height: 16,
              child: CircularProgressIndicator(color: muted, strokeWidth: 2),
            ),
            const SizedBox(width: 8),
            Text(label, style: TextStyle(color: muted, fontSize: 14)),
          ],
        ),
      ],
    );
  }
}

/// Shell route key for preserving state
final _shellNavigatorKey = GlobalKey<NavigatorState>();

/// Auth change notifier for GoRouter refreshListenable.
/// This avoids recreating the entire GoRouter on auth state changes.
class _AuthChangeNotifier extends ChangeNotifier {
  _AuthChangeNotifier(Ref ref) {
    ref.listen(authServiceProvider, (_, _) {
      notifyListeners();
    });
  }
}

/// Router provider: `/` is the rider's deliveries, `/today` their day so
/// far and `/settings` the settings, the three tabs of the same frame.
final routerProvider = Provider<GoRouter>((ref) {
  final authNotifier = _AuthChangeNotifier(ref);
  ref.onDispose(() => authNotifier.dispose());

  return GoRouter(
    navigatorKey: rootNavigatorKey,
    refreshListenable: authNotifier,
    initialLocation: '/splash',
    redirect: (context, state) {
      final authState = ref.read(authServiceProvider);
      final isInitializing = authState.isInitializing;
      final isAuthenticated = authState.isAuthenticated;
      final isRider = authState.isRider;
      final currentLocation = state.matchedLocation;

      final isOnSplash = currentLocation == '/splash';
      final isLoginRoute = currentLocation == '/login';

      // While initializing, stay on or go to splash
      if (isInitializing) {
        return isOnSplash ? null : '/splash';
      }

      // After initialization, redirect from splash based on auth status
      if (isOnSplash) {
        return (isAuthenticated && isRider) ? '/' : '/login';
      }

      // Not authenticated -> login
      if (!isAuthenticated && !isLoginRoute) {
        return '/login';
      }

      // Authenticated but not a rider -> login with error
      if (isAuthenticated && !isRider && !isLoginRoute) {
        return '/login?error=not_authorized';
      }

      // Authenticated and on login -> deliveries
      if (isAuthenticated && isRider && isLoginRoute) {
        return '/';
      }

      return null;
    },
    routes: [
      // Splash route
      GoRoute(
        path: '/splash',
        builder: (context, state) => const SplashScreen(),
      ),

      // Login route (outside shell)
      GoRoute(
        path: '/login',
        builder: (context, state) {
          final error = state.uri.queryParameters['error'];
          return LoginScreen(error: error);
        },
      ),

      // The frame: the branch at the top, the tabs at the foot
      ShellRoute(
        navigatorKey: _shellNavigatorKey,
        builder: (context, state, child) {
          return RiderShell(location: state.matchedLocation, child: child);
        },
        routes: [
          GoRoute(
            path: '/',
            pageBuilder: (context, state) => const NoTransitionPage(
              child: DeliveriesScreen(),
            ),
          ),
          GoRoute(
            path: '/today',
            pageBuilder: (context, state) => const NoTransitionPage(child: TodayScreen()),
          ),
          GoRoute(
            path: '/settings',
            pageBuilder: (context, state) => const NoTransitionPage(child: SettingsScreen()),
          ),
        ],
      ),
    ],
  );
});
