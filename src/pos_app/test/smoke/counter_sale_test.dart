import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:pos_app/app/demo/demo.dart';
import 'package:pos_app/app/router/app_router.dart';
import 'package:pos_app/features/tickets/data/tickets_repository.dart';
import 'package:pos_app/features/tickets/providers/tickets_provider.dart';
import 'package:pos_app/l10n/app_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../support/app_fonts.dart';

/// The till's smoke run for money (plan: one run that makes a sale): the whole app over the demo's
/// business, through the router, from a new sale to a paid receipt. Every step is the real screen;
/// only the server is the demo's.
void main() {
  setUpAll(loadAppFonts);

  testWidgets('a counter sale is rung up, charged, paid in cash and settled with a receipt', (tester) async {
    tester.view.physicalSize = const Size(1280, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    SharedPreferences.setMockInitialValues({});

    final container = ProviderContainer(overrides: demoOverrides);
    await container.read(branchProvider.notifier).loadBranches();
    final router = container.read(routerProvider);

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: MaterialApp.router(
          locale: const Locale('en'),
          supportedLocales: AppLocalizations.supportedLocales,
          localizationsDelegates: AppLocalizations.localizationsDelegates,
          routerConfig: router,
          builder: (context, child) => FTheme(
            data: const ThemeState(themeMode: AppThemeMode.light).getForuiTheme(context, locale: const Locale('en')),
            child: FToaster(child: child!),
          ),
        ),
      ),
    );
    Future<void> settle() async {
      for (var i = 0; i < 8; i++) {
        await tester.pump(const Duration(milliseconds: 300));
      }
    }

    router.go('/sale');
    await settle();

    // One item onto the sale, then Charge
    await tester.tap(find.text('Espresso'));
    await settle();
    await tester.tap(find.text('Charge').last);
    await settle();

    // The walk-in's bill lands and goes straight to paying: the exact note in cash
    expect(router.routerDelegate.currentConfiguration.uri.toString(), startsWith('/ticket/'));
    await tester.tap(find.text('35').last);
    await settle();
    await tester.tap(find.textContaining('Take Cash').last);
    await settle();
    expect(find.text('Ticket settled'), findsOneWidget);

    final settled = await container.read(ticketsRepositoryProvider).getSettledTickets();
    expect(settled, isNotEmpty, reason: 'the sale is on the receipts list');
    expect(container.read(openTicketsProvider).value?.where((t) => t.id == settled.first.id), isEmpty);

    // The providers poll; taking the app and its providers down stops them
    await tester.pumpWidget(const SizedBox());
    container.dispose();
    await tester.pump(const Duration(seconds: 5));
  });
}
