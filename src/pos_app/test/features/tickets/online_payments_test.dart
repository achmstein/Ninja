import 'package:ninja_app_core/models/localized_text.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/motion/motion.dart';
import 'package:ninja_app_core/brand/brand_repository.dart';
import 'package:ninja_app_core/brand/tenant_brand.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:pos_app/core/utils/bidi.dart';
import 'package:pos_app/features/tickets/screens/settle_screen.dart';
import 'package:pos_app/features/tickets/widgets/online_payments_card.dart';
import 'package:pos_app/features/tickets/models/enums.dart';
import 'package:pos_app/features/tickets/models/online_payment.dart';
import 'package:pos_app/features/tickets/models/settle.dart';
import 'package:pos_app/features/tickets/models/ticket_detail.dart';
import 'package:pos_app/features/tickets/data/tickets_repository.dart';
import 'package:pos_app/l10n/app_localizations.dart';

/// Online payments on the till's ticket screen: the guests' payments, what is
/// left for the till, and a settle that takes only the rest.

class _Tenant implements TenantRepository {
  @override
  Future<TenantBrand> getBrand() async => TenantBrand.neutral;
}

/// Records the settle; nothing else is called
class _Tickets extends Fake implements TicketsRepository {
  SettleRequest? settled;

  @override
  Future<SettleResult> settle(int id, SettleRequest request, {String? requestId}) async {
    settled = request;
    return const SettleResult(receiptNumber: 12, change: 0);
  }
}

const _bill = TicketDetail(id: 7, total: 100);

Widget _app(Widget home, {_Tickets? tickets}) => ProviderScope(
      overrides: [
        selectedBranchIdProvider.overrideWithValue(1),
        tenantRepositoryProvider.overrideWithValue(_Tenant()),
        if (tickets != null) ticketsRepositoryProvider.overrideWithValue(tickets),
      ],
      child: MaterialApp(
        locale: const Locale('en'),
        supportedLocales: AppLocalizations.supportedLocales,
        localizationsDelegates: const [
          AppLocalizations.delegate,
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        builder: (context, child) => FTheme(
          data: const ThemeState(themeMode: AppThemeMode.dark).getForuiTheme(context, locale: const Locale('en')),
          child: FToaster(child: child!),
        ),
        home: Scaffold(body: home),
      ),
    );

/// The bundled fonts, so widths are the tablet's and not the test font's
Future<void> _loadFonts() async {
  for (final family in ['Inter', 'Alexandria']) {
    final loader = FontLoader(family);
    for (final weight in ['Regular', 'Medium', 'SemiBold', 'Bold']) {
      loader.addFont(rootBundle.load('assets/fonts/$family-$weight.ttf'));
    }
    await loader.load();
  }
}

void main() {
  setUpAll(_loadFonts);

  const payments = [
    OnlinePaymentView(key: 'a', payerName: 'Sara', amount: 40, fee: 1.5, status: 'Paid'),
    OnlinePaymentView(key: 'b', amount: 30, status: 'Pending'),
  ];

  testWidgets('each guest payment shows its payer, its status and the fee apart, then what is left', (tester) async {
    final refunded = <String>[];
    await tester.pumpWidget(_app(OnlinePaymentsCard(ticket: _bill, payments: payments, onRefund: (p) => refunded.add(p.key))));
    await tester.pump();

    expect(find.text('Sara'), findsOneWidget);
    expect(find.text('Customer'), findsOneWidget);
    expect(find.text('Paying…'), findsOneWidget);
    expect(find.textContaining('fee 1.50 EGP'), findsOneWidget);
    // Paid online is the shares that landed; the pending one still owes
    expect(find.text('Remaining'), findsOneWidget);
    // What is left, in the foot (the Settle button names it too)
    expect(find.text('60.00 EGP'), findsWidgets);
    expect(find.text('Paying online… Settle once they finish.'), findsOneWidget);

    // Only a paid payment on an open bill can go back
    expect(find.byKey(const ValueKey('refund-a')), findsOneWidget);
    expect(find.byKey(const ValueKey('refund-b')), findsNothing);
    await tester.tap(find.byKey(const ValueKey('refund-a')));
    await tester.pump(const Duration(seconds: 2));
    expect(refunded, ['a']);
  });

  testWidgets('the one paying online is named when the bill knows them', (tester) async {
    await tester.pumpWidget(_app(OnlinePaymentsCard(
      ticket: _bill,
      payments: const [OnlinePaymentView(key: 'c', payerName: 'Omar', amount: 30, status: 'Pending')],
    )));
    await tester.pump();

    expect(find.text('${bidiIsolate('Omar')} is paying online. Settle once they finish.'), findsOneWidget);
  });

  testWidgets('a payment still in checkout can be released, a paid one cannot', (tester) async {
    final released = <String>[];
    await tester.pumpWidget(_app(OnlinePaymentsCard(
      ticket: _bill,
      payments: payments,
      onRefund: (_) {},
      onRelease: (p) => released.add(p.key),
    )));
    await tester.pump();

    expect(find.byKey(const ValueKey('release-a')), findsNothing);
    expect(find.byKey(const ValueKey('release-b')), findsOneWidget);
    expect(find.text('Release'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('release-b')));
    await tester.pump(const Duration(seconds: 2));
    expect(released, ['b']);
  });

  testWidgets('a settled bill lists its online payments with nothing to refund or take', (tester) async {
    const settled = TicketDetail(id: 7, total: 100, status: TicketStatus.settled);
    await tester.pumpWidget(_app(OnlinePaymentsCard(
      ticket: settled,
      payments: const [OnlinePaymentView(key: 'a', amount: 100, status: 'Paid')],
      onRefund: (_) {},
    )));
    await tester.pump();

    expect(find.byKey(const ValueKey('refund-a')), findsNothing);
    expect(find.text('Remaining'), findsNothing);
  });

  testWidgets('the settle takes only what guests left, and nothing when they paid it all', (tester) async {
    tester.view.physicalSize = const Size(1280, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);

    final tickets = _Tickets();
    await tester.pumpWidget(_app(
      Builder(
        builder: (context) => TextButton(
          onPressed: () => showSettle(context, _bill, onlinePaid: 100),
          child: const Text('open'),
        ),
      ),
      tickets: tickets,
    ));
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();

    expect(find.text('Paid online'), findsOneWidget);
    expect(find.text('−100.00 EGP'), findsOneWidget);
    // Nothing left to take: confirm straight away, with no till payment
    await tester.tap(find.byType(MorphButton));
    await tester.pumpAndSettle();
    expect(tickets.settled, isNotNull);
    expect(tickets.settled!.payments, isEmpty);
    await tester.pump(const Duration(seconds: 5));
  });

  testWidgets('with part paid online the settle starts from the rest', (tester) async {
    tester.view.physicalSize = const Size(1280, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);

    await tester.pumpWidget(_app(
      Builder(
        builder: (context) => TextButton(
          onPressed: () => showSettle(context, _bill, onlinePaid: 40),
          child: const Text('open'),
        ),
      ),
      tickets: _Tickets(),
    ));
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();

    // The amount starts from what is left, not the whole bill
    expect(find.text('60'), findsOneWidget);
    // What is left, in the foot (the button names it too)
    expect(find.text('60.00 EGP'), findsWidgets);
    // Nothing typed: one tap takes the rest in cash and closes the bill
    final confirm = tester.widget<MorphButton>(find.byType(MorphButton));
    expect(confirm.onPressed, isNotNull);
    expect(find.textContaining('Take Cash'), findsOneWidget);
    // As wide as it ever was: only words that need more (a tab's) widen it, never the bar's spare room
    expect(tester.getSize(find.byType(MorphButton)).width, 300);
  });

  testWidgets('a count that is not whole keeps the names in one line on the payment page', (tester) async {
    tester.view.physicalSize = const Size(1280, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    const room = TicketDetail(id: 8, total: 220, lines: [
      TicketLineView(id: 1, description: LocalizedText(en: 'Latte', ar: 'Latte'), qty: 1, unitPrice: 70, total: 70),
      TicketLineView(
          id: 2,
          source: 'SessionTime',
          description: LocalizedText(en: 'Room 1 time', ar: 'Room 1 time'),
          qty: 1.25,
          unitPrice: 120,
          total: 150),
    ]);

    await tester.pumpWidget(_app(
      Builder(
        builder: (context) => TextButton(onPressed: () => showSettle(context, room), child: const Text('open')),
      ),
      tickets: _Tickets(),
    ));
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();

    // The room's hours (1.25×) are wider than a whole count: the column widens for every row
    final latte = tester.getTopLeft(find.text('Latte'));
    final time = tester.getTopLeft(find.text('Room 1 time'));
    expect(time.dx, latte.dx);
    expect(tester.getSize(find.text('1.25×')).height, tester.getSize(find.text('1×')).height, reason: 'on one line');
  });
}
