import 'dart:async';
import 'dart:math' as math;
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:uuid/uuid.dart';
import '../../../core/offline/offline_queue.dart';
import '../../../core/offline/offline_sale.dart';
import '../../../core/printing/print_service.dart';
import '../../customers/providers/customer_providers.dart';
import '../../floor/just_settled.dart';
import '../../places/models/place.dart';
import '../../shifts/providers/shifts_provider.dart';
import '../../tickets/data/tickets_repository.dart';
import '../../tickets/models/enums.dart';
import '../../tickets/models/settle.dart';
import '../../tickets/models/ticket_detail.dart';
import '../../tickets/providers/tickets_provider.dart';

/// How a settle ended: what the receipt says and what the drawer gives back
class SettleOutcome {
  /// 0 for a sale kept on the till: its number comes when it is replayed
  final int receiptNumber;

  /// What the till printed instead, while offline
  final String? provisionalReceiptNumber;
  final double change;
  final List<SettlePayment> payments;
  const SettleOutcome({required this.receiptNumber, this.provisionalReceiptNumber, required this.change, required this.payments});
}

/// One tab the bill can go on: the person and their share of this bill
class SettleHolder {
  final String id;
  // Filled in from a line when the roster only had the id
  String name;
  double subtotal;
  SettleHolder({required this.id, required this.name, required this.subtotal});
}

/// Everyone a bill can go on, with their share. The people in the room come
/// first: a group splits the time between them however they agree, and
/// someone who ordered nothing still owes their part. Then whoever has lines,
/// with what those come to. A shared table can put Ahmed's items on his tab
/// and Sara's on hers, so the tab is chosen per payment rather than fixed to
/// the ticket. [named] are lines named at the settle, by line id: the ticket
/// is a snapshot, so the shares follow from them.
List<SettleHolder> settleHolders(TicketDetail ticket, List<StayMember> members, Map<int, SettleHolder> named) {
  final holders = <String, SettleHolder>{};
  for (final member in members) {
    if (member.customerId.isEmpty) continue;
    holders[member.customerId] = SettleHolder(id: member.customerId, name: member.customerName ?? '', subtotal: 0);
  }
  for (final line in ticket.lines) {
    final namedAs = named[line.id];
    final id = namedAs?.id ?? line.customerId;
    final name = namedAs?.name ?? line.customerName;
    // The room's time is nobody's share: the group splits it as they say
    if (id == null || id.isEmpty || line.source == 'SessionTime') continue;
    final holder = holders[id];
    if (holder != null) {
      holder.subtotal += line.total;
      if (holder.name.isEmpty && (name ?? '').isNotEmpty) holder.name = name!;
    } else {
      holders[id] = SettleHolder(id: id, name: name ?? '', subtotal: line.total);
    }
  }
  return holders.values.toList();
}

/// The rounds the till named nobody for. The room's time is nobody's and
/// never asked about; a loyalty line is money off, not a round.
List<TicketLineView> unnamedLines(TicketDetail ticket, Map<int, SettleHolder> named) => [
      for (final line in ticket.lines)
        if ((line.customerId ?? '').isEmpty &&
            (line.customerName ?? '').isEmpty &&
            line.source != 'SessionTime' &&
            line.total > 0 &&
            !named.containsKey(line.id))
          line,
    ];

/// What a tab payment starts from: the person's own items, capped at what is
/// still owed. Never the remainder: someone who ordered nothing owes only the
/// part of the time the group says, and that is typed. Empty for nobody.
String holderShare(SettleHolder? holder, double remaining) {
  if (holder == null || holder.subtotal <= 0) return '';
  return amountText(holder.subtotal < remaining ? holder.subtotal : remaining);
}

/// An amount as the keypad types it: two places, none when it is whole
String amountText(double v) {
  final s = v.toStringAsFixed(2);
  return s.endsWith('.00') ? s.substring(0, s.length - 3) : s;
}

/// What the till takes at the settle: the bill's total less what guests
/// paid online and less what the till took earlier in parts (the ticket's
/// `partPaid`), never below nothing.
double settleDue(double total, {double onlinePaid = 0, double partPaid = 0}) =>
    round2(math.max(0, total - onlinePaid - partPaid));

/// The payments on the receipt printed right after a settle, as pos_web
/// lists them: the tenders just taken, then the part payments taken while
/// the bill was open (as the payments they were, under who paid), then what
/// guests paid online, which the server adds to the settle by itself.
List<SettlePayment> receiptPayments(
  List<SettlePayment> taken, {
  List<PartPayment> partPayments = const [],
  double onlinePaid = 0,
}) =>
    [
      ...taken,
      for (final part in partPayments) SettlePayment(tender: part.tender, amount: part.amount, customerName: part.payerName),
      if (onlinePaid > 0) SettlePayment(tender: PaymentTender.online, amount: onlinePaid),
    ];

/// Two decimals, like pos_web's `+(x).toFixed(2)`
double round2(num value) => (value * 100).roundToDouble() / 100;

/// Taking a bill's money, without the screen: the settle with Sales, the
/// sale kept on the till while the network is away, the drawer for cash and
/// a line named at the settle. Each returns what happened or throws; the
/// screen shows it.
class SettleService {
  final Ref _ref;

  SettleService(this._ref);

  /// The bill settled with Sales. The bills, the bill and every tab charged
  /// are read again, the floor folds the bill away, and cash taken now opens
  /// the drawer (no paper by default: the receipt waits for Print).
  Future<SettleOutcome> settle(
    TicketDetail ticket,
    List<SettlePayment> payments, {
    required String requestId,
    double onlinePaid = 0,
  }) async {
    final result =
        await _ref.read(ticketsRepositoryProvider).settle(ticket.id, SettleRequest(payments: payments), requestId: requestId);
    unawaited(_ref.read(openTicketsProvider.notifier).refresh());
    _ref.invalidate(ticketProvider(ticket.id));
    // Whatever went on a tab changed what its holder owes
    for (final p in payments) {
      if (p.customerId case final id? when id.isNotEmpty) {
        _ref.invalidate(tabAccountProvider(id));
        _ref.invalidate(loyaltyAccountProvider(id));
      }
    }
    _ref.read(justSettledProvider.notifier).settled(ticket);
    // Only cash taken now: a part's cash went in when it was taken
    unawaited(openDrawerForCash(payments));
    return SettleOutcome(
      receiptNumber: result.receiptNumber,
      change: result.change,
      // The receipt lists what was taken earlier in parts and what guests paid online beside the till's tenders
      payments: receiptPayments(payments, partPayments: ticket.partPayments, onlinePaid: onlinePaid),
    );
  }

  /// The money is taken; the sale waits on the till for the network, with a
  /// receipt number of the till's own. The drawer it went into is the shift
  /// this till last knew open (kept through the outage), so the replay
  /// credits it and not whichever shift is open when the network is back.
  Future<(SettleOutcome, OfflineSale)> keepOffline(
    OfflineSaleDraft draft,
    TicketDetail ticket,
    List<SettlePayment> payments,
  ) async {
    final number = await nextProvisionalReceiptNumber();
    final shift = _ref.read(currentShiftProvider).value;
    final paid = payments.fold<double>(0, (sum, p) => sum + p.amount);
    final sale = OfflineSale(
      id: draft.requestId,
      settleRequestId: const Uuid().v4(),
      placedAt: draft.placedAt,
      branchId: _ref.read(selectedBranchIdProvider),
      shiftId: shift != null && !shift.isClosed ? shift.id : null,
      provisionalReceiptNumber: number,
      lines: draft.lines,
      note: draft.note,
      customer: draft.customer,
      payments: payments,
      subtotal: ticket.subtotal,
      vat: ticket.vat,
      total: ticket.total,
      change: round2(math.max(0, paid - ticket.total)),
    );
    await _ref.read(offlineQueueProvider.notifier).enqueue(sale);
    return (
      SettleOutcome(receiptNumber: 0, provisionalReceiptNumber: number, change: sale.change, payments: payments),
      sale,
    );
  }

  /// Cash opens the drawer even though the receipt no longer prints by
  /// itself: the cashier needs to make change. Quiet if there is no printer
  /// (the drawer kicks through it) or it cannot be reached.
  Future<void> openDrawerForCash(List<SettlePayment> payments) async {
    final service = _ref.read(printServiceProvider);
    if (!service.isConfigured) return;
    if (!payments.any((p) => p.tender == PaymentTender.cash)) return;
    try {
      await service.kickDrawer();
    } catch (_) {}
  }

  /// A round named for someone at the settle: the same call as naming lines
  /// on the bill; the bill behind is read again
  Future<void> nameLine(int ticketId, int lineId, SettleHolder holder) async {
    await _ref.read(ticketsRepositoryProvider).assignLinesCustomer(
          ticketId,
          lineIds: [lineId],
          customerId: holder.id,
          customerName: holder.name,
          requestId: const Uuid().v4(),
        );
    _ref.invalidate(ticketProvider(ticketId));
  }
}

final settleServiceProvider = Provider<SettleService>(SettleService.new);
