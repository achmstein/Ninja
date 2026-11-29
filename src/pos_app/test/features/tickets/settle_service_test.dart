import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:pos_app/features/places/models/place.dart';
import 'package:pos_app/features/tickets/application/settle_service.dart';
import 'package:pos_app/features/tickets/models/enums.dart';
import 'package:pos_app/features/tickets/models/ticket_detail.dart';

TicketLineView _line(int id, double total, {String? customerId, String? customerName, String source = 'Order'}) =>
    TicketLineView(
      id: id,
      source: source,
      description: const LocalizedText(en: 'Latte', ar: 'Latte'),
      qty: 1,
      unitPrice: total,
      total: total,
      customerId: customerId,
      customerName: customerName,
    );

TicketDetail _bill(List<TicketLineView> lines) =>
    TicketDetail(id: 3, type: TicketType.room, status: TicketStatus.open, lines: lines);

void main() {
  group('settleHolders', () {
    test("the room's people first, someone who ordered nothing too; then whoever has lines", () {
      final ticket = _bill([
        _line(1, 60, customerId: 'u2', customerName: 'Sara'),
        _line(2, 40, customerId: 'u1'),
        _line(3, 200, customerId: 'u1', source: 'SessionTime'),
        _line(4, 30),
      ]);
      final members = [
        StayMember(customerId: 'u1', customerName: 'Ahmed', joinedAt: DateTime(2026, 11, 28), role: 'Owner'),
        StayMember(customerId: 'u3', joinedAt: DateTime(2026, 11, 28), role: 'Member'),
      ];
      final holders = settleHolders(ticket, members, const {});
      expect(holders.map((h) => (h.id, h.name, h.subtotal)), [
        // The room's time is nobody's share
        ('u1', 'Ahmed', 40.0),
        ('u3', '', 0.0),
        ('u2', 'Sara', 60.0),
      ]);
    });

    test('a round named at the settle counts for whom it was named', () {
      final ticket = _bill([_line(1, 25)]);
      final holders = settleHolders(ticket, const [], {1: SettleHolder(id: 'u9', name: 'Mona', subtotal: 0)});
      expect(holders.single.subtotal, 25);
      expect(holders.single.name, 'Mona');
    });
  });

  test("unnamedLines leaves out the room's time, money off, and what was named", () {
    final ticket = _bill([
      _line(1, 30),
      _line(2, 50, customerName: 'Omar'),
      _line(3, 200, source: 'SessionTime'),
      _line(4, -10, source: 'Loyalty'),
      _line(5, 20),
    ]);
    final named = {5: SettleHolder(id: 'u1', name: 'Ahmed', subtotal: 0)};
    expect(unnamedLines(ticket, named).map((l) => l.id), [1]);
  });

  test("holderShare is the person's items, capped at what is left, never for nothing", () {
    expect(holderShare(SettleHolder(id: 'u1', name: 'A', subtotal: 60), 100), '60');
    expect(holderShare(SettleHolder(id: 'u1', name: 'A', subtotal: 60), 45.5), '45.50');
    expect(holderShare(SettleHolder(id: 'u3', name: '', subtotal: 0), 100), '');
    expect(holderShare(null, 100), '');
  });

  test('settleDue never goes below nothing', () {
    expect(settleDue(100, onlinePaid: 30, partPaid: 20), 50);
    expect(settleDue(100, onlinePaid: 80, partPaid: 40), 0);
  });
}
