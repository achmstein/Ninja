import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:pos_app/features/sending/sending.dart';
import 'package:pos_app/features/sale/models/sale_line.dart';
import 'package:pos_app/features/tickets/application/bill_landing.dart';
import 'package:pos_app/features/tickets/models/enums.dart';
import 'package:pos_app/features/tickets/models/ticket_detail.dart';
import 'package:pos_app/features/tickets/providers/tickets_provider.dart';

/// The queue as it starts, with what was landed written down
class _Sends extends SendingNotifier {
  final List<Sending> initial;
  final landed = <(String, int)>[];
  _Sends(this.initial);

  @override
  List<Sending> build() => initial;

  @override
  Future<void> land(String requestId, int orderId) async => landed.add((requestId, orderId));
}

Sending _send(String id, {required int ticketId, int? orderId, SendStatus status = SendStatus.placed}) => Sending(
      requestId: id,
      ticketId: ticketId,
      branchId: 1,
      lines: const [SaleLine(productId: 1, nameEn: 'Latte', nameAr: 'لاتيه', price: 60, quantity: 1)],
      status: status,
      orderId: orderId,
      startedAt: DateTime(2026, 11, 28),
    );

TicketDetail _bill(List<int> orderIds) => TicketDetail(
      id: 7,
      type: TicketType.table,
      status: TicketStatus.open,
      lines: [
        for (final (i, orderId) in orderIds.indexed)
          TicketLineView(
            id: i + 1,
            orderId: orderId,
            description: const LocalizedText(en: 'Latte', ar: 'Latte'),
            qty: 1,
            unitPrice: 60,
            total: 60,
          ),
      ],
    );

void main() {
  test("a placed order whose lines are on the bill lands; others, and other bills', wait", () async {
    final sends = _Sends([
      _send('here', ticketId: 7, orderId: 41),
      _send('not-yet', ticketId: 7, orderId: 42),
      _send('elsewhere', ticketId: 8, orderId: 41),
      _send('sending', ticketId: 7, status: SendStatus.sending),
    ]);
    final container = ProviderContainer(overrides: [
      sendingProvider.overrideWith(() => sends),
      ticketProvider(7).overrideWith((ref) async => _bill([41])),
    ]);
    addTearDown(container.dispose);

    final sub = container.listen(billLandingProvider(7), (_, _) {});
    await container.read(ticketProvider(7).future);
    await Future<void>.delayed(Duration.zero);

    expect(sends.landed, [('here', 41)]);
    sub.close();
  });
}
