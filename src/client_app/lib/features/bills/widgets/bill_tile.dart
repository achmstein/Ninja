import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/motion/motion.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import 'package:intl/intl.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/providers/locale_provider.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/utils/money.dart';
import '../../orders/models/order.dart';
import '../../places/models/place.dart';
import '../../pay/widgets/pay_bill_bar.dart';
import '../../places/providers/place_providers.dart';
import '../models/bill.dart';
import '../models/bill_math.dart';
import '../providers/bills_providers.dart';
import 'bill_slip.dart';
import '../../receipts/screens/receipt_screen.dart' show BillReceipt;
import 'bill_stars.dart';
import 'bill_tile_parts.dart';
import 'bill_rounds.dart';
export 'bill_rounds.dart';

part 'bill_tile_view.dart';

/// The customer's own lines, and the ones nobody's name is on, by the order they came in, newest first
List<BillRound> _roundsOf(Iterable<BillLine> lines, Map<int, Order>? ordersById) {
  final byOrder = <String, ({DateTime? at, List<BillLine> lines, bool unnamed})>{};
  for (final line in lines) {
    final key = line.orderId != null ? 'o${line.orderId}' : 'l${line.id}';
    final orderId = line.orderId;
    final at = orderId == null || ordersById == null ? null : ordersById[orderId]?.date;
    final round = byOrder[key] ?? (at: at, lines: <BillLine>[], unnamed: true);
    round.lines.add(line);
    byOrder[key] = (at: round.at, lines: round.lines, unnamed: round.unnamed && line.isUnassigned);
  }
  return [for (final e in byOrder.entries) BillRound(key: e.key, at: e.value.at, lines: e.value.lines, unnamed: e.value.unnamed)].reversed.toList();
}

/// A bill as a stack of its rounds (client_web's bill-card.tsx). The total
/// sits on top and rolls to each new value; a tap fans the stack open to
/// every round and what the till added to them, and folds it back. An open
/// bill is the dock's dark slab with the way to pay under it, its stack
/// standing open; a closed one is a light card, with the stars once paid.
class BillTile extends ConsumerStatefulWidget {
  final Bill bill;

  /// Today's orders by number: when each round was sent, and the stars on a paid bill
  final Map<int, Order>? ordersById;

  /// Rounds on their way to this bill, shown faint on top of its stack
  final List<PendingRound> pending;

  /// The bill forming out of orders the till has no bill for yet: no receipt and nothing to pay
  final bool forming;

  const BillTile({super.key, required this.bill, this.ordersById, this.pending = const [], this.forming = false});

  @override
  ConsumerState<BillTile> createState() => _BillTileState();
}

class _BillTileState extends ConsumerState<BillTile> {
  /// For the parts drawn in part files, which cannot call setState themselves
  void _update(VoidCallback fn) => setState(fn);

  late bool _fanned = widget.bill.isOpen;

  /// The receipt printed out inside the card, under its button
  bool _paper = false;

  @override
  Widget build(BuildContext context) => _screen(context);

}
