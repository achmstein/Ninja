import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../orders/models/order.dart';
import '../../orders/providers/order_providers.dart';
import '../data/bills_repository.dart';

/// The orders on their way with no open bill to land on (client_web's
/// live-bills.ts `forming`): sent and waiting, or confirmed and not on a bill
/// yet. They stand as a bill of their own, read from the server, so a reload
/// or another device still shows them.
final formingOrdersProvider = Provider<List<Order>>((ref) {
  final bills = ref.watch(myBillsProvider).value ?? const [];
  if (bills.any((b) => b.isOpen)) return const [];
  final onBills = {for (final bill in bills) for (final line in bill.lines) line.orderId};
  return [
    for (final order in ref.watch(ordersProvider).orders)
      if ((order.status != OrderStatus.confirmed && order.status != OrderStatus.cancelled) ||
          (order.status == OrderStatus.confirmed && !onBills.contains(order.id) && order.ticketId == null))
        order,
  ];
});
