import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../customers/providers/customer_providers.dart';
import '../../orders/data/order_repository.dart';
import '../../shifts/providers/shifts_provider.dart';
import '../data/tickets_repository.dart';
import '../models/enums.dart';
import '../models/open_ticket.dart';
import '../models/refund.dart';
import '../models/settled_ticket_summary.dart';
import '../models/tab_payment.dart';
import '../models/ticket_detail.dart';
import '../providers/tickets_provider.dart';

/// What the till's screens ask of the server about bills, each with the refreshes it needs after:
/// the screen calls one and decides what to show and where to go. Each throws as the repository does.
class TicketCommands {
  TicketCommands(this._ref);

  final Ref _ref;

  TicketsRepository get _tickets => _ref.read(ticketsRepositoryProvider);
  void _refreshOpenBills() => unawaited(_ref.read(openTicketsProvider.notifier).refresh());
  // The drawer's expected cash and the shift's sales move with money taken or given back
  void _refreshShift() => unawaited(_ref.read(currentShiftProvider.notifier).refresh());
  void _refreshBill(int ticketId) => _ref.invalidate(ticketProvider(ticketId));

  /// The bill an order went onto, if the server has put it on one yet
  Future<int?> ticketForOrder(int orderId) => _tickets.getTicketByOrder(orderId);

  /// A page of settled bills, newest first; a receipt number narrows it to that receipt
  Future<List<SettledTicketSummary>> settled({int pageIndex = 0, int pageSize = 50, int? receiptNumber}) =>
      _tickets.getSettledTickets(pageIndex: pageIndex, pageSize: pageSize, receiptNumber: receiptNumber);

  Future<int> open(OpenTicketRequest request, {String? requestId}) async {
    final id = await _tickets.openTicket(request, requestId: requestId);
    _refreshOpenBills();
    return id;
  }

  Future<void> discard(int ticketId, {String? requestId}) async {
    await _tickets.discard(ticketId, requestId: requestId);
    _refreshOpenBills();
  }

  Future<void> voidTicket(int ticketId, String reason, {String? requestId, String? stockDisposition}) async {
    await _tickets.voidTicket(ticketId, reason, requestId: requestId, stockDisposition: stockDisposition);
    _refreshOpenBills();
    _refreshBill(ticketId);
  }

  Future<void> cancelLines(int ticketId, CancelLinesRequest request, {String? requestId}) async {
    await _tickets.cancelLines(ticketId, request, requestId: requestId);
    _refreshBill(ticketId);
    _refreshOpenBills();
  }

  Future<void> applyDiscount(int ticketId, {double? rate, double? amount, required String reason, String? requestId}) async {
    await _tickets.applyDiscount(ticketId, rate: rate, amount: amount, reason: reason, requestId: requestId);
    _refreshOpenBills();
    _refreshBill(ticketId);
  }

  Future<void> removeDiscount(int ticketId) async {
    await _tickets.removeDiscount(ticketId);
    _refreshOpenBills();
    _refreshBill(ticketId);
  }

  Future<RefundResult> refund(int ticketId, RefundRequest request, {String? requestId}) async {
    final result = await _tickets.refund(ticketId, request, requestId: requestId);
    _refreshBill(ticketId);
    _refreshOpenBills();
    _refreshShift();
    return result;
  }

  /// Money paid onto a customer's tab; their balance and the shift are read again
  Future<TabPaymentResult> recordTabPayment(TabPaymentRequest request, {String? requestId}) async {
    final result = await _tickets.recordTabPayment(request, requestId: requestId);
    invalidateCustomer(_ref, request.customerId);
    _refreshShift();
    return result;
  }

  Future<void> changePaymentTender(int ticketId, int paymentId, PaymentTender tender, {String? requestId}) async {
    await _tickets.changePaymentTender(ticketId, paymentId, tender, requestId: requestId);
    _refreshBill(ticketId);
    _refreshShift();
  }

  Future<PartPaymentResult> takePartPayment(
    int ticketId, {
    required PaymentTender tender,
    required double amount,
    String? payerName,
    List<int> lineIds = const [],
    String? requestId,
  }) async {
    final result = await _tickets.takePartPayment(
      ticketId,
      tender: tender,
      amount: amount,
      payerName: payerName,
      lineIds: lineIds,
      requestId: requestId,
    );
    _refreshBill(ticketId);
    _refreshOpenBills();
    _refreshShift();
    return result;
  }

  /// Sends an order's kitchen tickets to the printers again
  /// Whether the kitchen made an order; one Ordering cannot answer for counts as not made
  Future<bool> wasPrepared(int orderId) async {
    try {
      return (await _ref.read(orderRepositoryProvider).getOrderDetails(orderId)).wasPrepared;
    } catch (_) {
      return false;
    }
  }

  Future<void> reprintKitchen(int orderId) => _ref.read(orderRepositoryProvider).reprintTickets(orderId);

  Future<PartPaymentResult> returnPartPayment(int ticketId, int partPaymentId, {String? requestId}) async {
    final result = await _tickets.returnPartPayment(ticketId, partPaymentId, requestId: requestId);
    _refreshBill(ticketId);
    _refreshOpenBills();
    _refreshShift();
    return result;
  }
}

final ticketCommandsProvider = Provider<TicketCommands>(TicketCommands.new);
