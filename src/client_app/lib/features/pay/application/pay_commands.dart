import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/pay_repository.dart';
import '../models/pay_view.dart';
import '../pay_math.dart';
import '../pay_ahead.dart';
import '../../orders/data/order_repository.dart';

/// What the pay sheets ask of the server: a bill or an order to pay, starting a payment, its status,
/// calling it off. Each throws as the repository does; the sheet decides what to show next.
class PayCommands {
  PayCommands(this._ref);

  final Ref _ref;

  PayRepository get _pay => _ref.read(payRepositoryProvider);

  Future<PayView> bill(PaySource source) => _pay.getBill(source);

  Future<StartedPayment> start(
    int ticketId, {
    required SplitKind mode,
    List<int>? lineIds,
    int? parts,
    int? of,
    double? amount,
    String? payerName,
  }) => _pay.start(ticketId, mode: mode, lineIds: lineIds, parts: parts, of: of, amount: amount, payerName: payerName);

  Future<PaymentStatus> status(String key) => _pay.status(key);

  /// Calls a started payment off; the bill's view is read again
  Future<void> cancel(String key) async {
    await _pay.cancel(key);
    _ref.invalidate(payViewProvider);
  }

  /// An order placed to be paid before it is made
  Future<OrderToPay?> orderToPay(int orderId) => _ref.read(payAheadRepositoryProvider).orderToPay(orderId);

  Future<StartedPayment> startOrder(int orderId, {String? payerName, String? payerPhone}) =>
      _ref.read(payAheadRepositoryProvider).startOrder(orderId, payerName: payerName, payerPhone: payerPhone);

  /// Drops an order nobody paid for; the orders list is read again
  Future<void> cancelUnpaidOrder(int orderId) async {
    await _ref.read(orderRepositoryProvider).cancelUnpaid(orderId);
    unawaited(_ref.read(ordersProvider.notifier).refresh());
  }
}

final payCommandsProvider = Provider<PayCommands>(PayCommands.new);
