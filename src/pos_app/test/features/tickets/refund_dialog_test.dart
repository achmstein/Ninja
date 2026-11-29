import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:pos_app/features/tickets/dialogs/refund_dialog.dart';
import 'package:pos_app/features/tickets/data/tickets_repository.dart';
import 'package:pos_app/features/tickets/models/enums.dart';
import 'package:pos_app/features/tickets/models/refund.dart';
import 'package:pos_app/features/tickets/models/ticket_detail.dart';
import 'package:pos_app/l10n/app_localizations.dart';

/// Records each refund sent, and answers as Sales.API does (or refuses)
class _Tickets implements TicketsRepository {
  final bool refuse;
  final sent = <(int, RefundRequest, String?)>[];
  _Tickets({this.refuse = false});

  @override
  Future<RefundResult> refund(int id, RefundRequest request, {String? requestId}) async {
    sent.add((id, request, requestId));
    if (refuse) throw Exception('refused');
    return const RefundResult(number: 3, amount: 112);
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => throw UnimplementedError('${invocation.memberName}');
}

/// A settled bill: two coffees at 50, a cake at 80 and a tea at 60, 12% service on top (268.80 of 240).
/// [tab] paid it from a customer's tab instead of cash
TicketDetail _bill({bool tab = false}) => TicketDetail(
      id: 7,
      status: TicketStatus.settled,
      receiptNumber: 41,
      subtotal: 240,
      total: 268.8,
      lines: const [
        TicketLineView(id: 1, description: LocalizedText(en: 'Coffee'), qty: 2, unitPrice: 50, total: 100),
        TicketLineView(id: 2, description: LocalizedText(en: 'Cake'), qty: 1, unitPrice: 80, total: 80),
        TicketLineView(id: 3, description: LocalizedText(en: 'Tea'), qty: 1, unitPrice: 60, total: 60),
      ],
      payments: [
        tab
            ? const PaymentView(id: 1, tender: PaymentTender.account, amount: 268.8, customerId: 'c9', customerName: 'Mona')
            : const PaymentView(id: 1, tender: PaymentTender.cash, amount: 268.8),
      ],
    );

RefundResult? _answer;

Widget _app(_Tickets tickets, TicketDetail ticket) => ProviderScope(
      overrides: [ticketsRepositoryProvider.overrideWithValue(tickets)],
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
          data: const ThemeState(themeMode: AppThemeMode.light).getForuiTheme(context, locale: const Locale('en')),
          child: FToaster(child: child!),
        ),
        home: Builder(
          builder: (context) => Center(
            child: TextButton(
              onPressed: () async => _answer = await showRefundDialog(context, ticket),
              child: const Text('open'),
            ),
          ),
        ),
      ),
    );

Future<void> _open(WidgetTester tester, _Tickets tickets, TicketDetail ticket) async {
  _answer = null;
  tester.view.physicalSize = const Size(1280, 900);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.resetPhysicalSize);
  await tester.pumpWidget(_app(tickets, ticket));
  await tester.tap(find.text('open'));
  await tester.pumpAndSettle();
}

/// The refund button, by the amount it says it gives back
Finder _confirm(String amount) => find.textContaining(RegExp('^Refund .*$amount'));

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

  testWidgets('sends the lines picked, the reason and the drawer, once, and closes with the answer', (tester) async {
    final tickets = _Tickets();
    await _open(tester, tickets, _bill());

    // Both coffees back: 100 of the menu, 112 paid with the service
    await tester.tap(find.byIcon(FIcons.plus).first);
    await tester.pump();
    await tester.tap(find.byIcon(FIcons.plus).first);
    await tester.pump();
    // No reason, no refund: it is the audit trail
    await tester.tap(_confirm('112'));
    await tester.pump();
    expect(tickets.sent, isEmpty);

    await tester.enterText(find.byType(TextField), 'Spilt');
    await tester.pump();
    await tester.tap(_confirm('112'));
    await tester.pumpAndSettle();

    expect(tickets.sent, hasLength(1));
    final (id, request, requestId) = tickets.sent.single;
    expect(id, 7);
    expect([for (final l in request.lines) (l.lineId, l.qty)], [(1, 2.0)]);
    expect(request.reason, 'Spilt');
    expect(request.tender, PaymentTender.cash);
    expect(request.customerId, isNull);
    expect(requestId, isNotEmpty);
    expect(_answer?.number, 3);
    expect(find.text('Spilt'), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('everything picked gives back exactly what is left, onto the tab that paid', (tester) async {
    final tickets = _Tickets();
    await _open(tester, tickets, _bill(tab: true));

    await tester.tap(find.text('Refund everything'));
    await tester.pump();
    expect(_confirm('268.80'), findsOneWidget);

    await tester.tap(find.text('On account'));
    await tester.enterText(find.byType(TextField), 'Wrong bill');
    await tester.pump();
    await tester.tap(_confirm('268.80'));
    await tester.pumpAndSettle();

    final (_, request, _) = tickets.sent.single;
    expect([for (final l in request.lines) (l.lineId, l.qty)], [(1, 2.0), (2, 1.0), (3, 1.0)]);
    expect(request.tender, PaymentTender.account);
    expect((request.customerId, request.customerName), ('c9', 'Mona'));
  });

  testWidgets('stays open when the server refuses, and a second try is the same command', (tester) async {
    final tickets = _Tickets(refuse: true);
    await _open(tester, tickets, _bill());

    await tester.tap(find.text('Refund everything'));
    await tester.enterText(find.byType(TextField), 'Wrong bill');
    await tester.pump();
    await tester.tap(_confirm('268.80'));
    await tester.pumpAndSettle();
    await tester.tap(_confirm('268.80'));
    await tester.pumpAndSettle();

    expect(tickets.sent, hasLength(2));
    expect(tickets.sent[1].$3, tickets.sent[0].$3);
    expect(_answer, isNull);
    expect(_confirm('268.80'), findsOneWidget);
  });
}
