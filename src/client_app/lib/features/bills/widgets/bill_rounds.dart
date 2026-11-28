import '../../orders/models/order.dart';
import '../models/bill.dart';

/// A round on its way to a bill: sent and waiting for the staff, or
/// confirmed and about to be put on it
class PendingRound {
  final Order order;

  /// Confirmed: the till is putting it on the bill
  final bool adding;

  const PendingRound(this.order, {required this.adding});
}

/// The rounds on their way, each put with the open bill it will land on
/// (client_web's live-bills.ts): the one at the same place, else the first
/// open one. With no open bill they are left out, for the page to show them
/// on their own.
Map<int, List<PendingRound>> placeRounds(List<Bill> bills, List<Order> orders) {
  final byBill = <int, List<PendingRound>>{};
  final open = bills.where((b) => b.isOpen).toList();
  if (open.isEmpty) return byBill;
  // On any bill, open or closed: only the ones on none are still being added
  final onBills = {for (final bill in bills) for (final line in bill.lines) line.orderId};
  final rounds = [
    for (final order in orders)
      if (order.status != OrderStatus.confirmed && order.status != OrderStatus.cancelled)
        PendingRound(order, adding: false)
      // Confirmed, but the bill has not caught up yet
      else if (order.status == OrderStatus.confirmed && !onBills.contains(order.id) && order.ticketId == null)
        PendingRound(order, adding: true),
  ]..sort((x, y) => y.order.date.compareTo(x.order.date));
  for (final round in rounds) {
    final bill = open.where((b) => b.locationName != null && b.locationName == round.order.placeName).firstOrNull ?? open.first;
    (byBill[bill.id] ??= []).add(round);
  }
  return byBill;
}

/// One round of a bill: the lines that came in one order (newest first), or a line on its own
class BillRound {
  final String key;
  final DateTime? at;
  final List<BillLine> lines;

  /// The till put it on the bill without a name: there, but not read as theirs
  final bool unnamed;

  const BillRound({required this.key, required this.at, required this.lines, required this.unnamed});
}
