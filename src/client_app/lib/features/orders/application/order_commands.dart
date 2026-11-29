import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/order_repository.dart';

/// What the order screens change on the server
class OrderCommands {
  OrderCommands(this._ref);

  final Ref _ref;

  /// Rates one order; that order is read again
  Future<void> rate(int orderId, {required int rating, String? comment}) async {
    await _ref.read(orderRepositoryProvider).rateOrder(orderId: orderId, ratingValue: rating, comment: comment);
    _ref.invalidate(orderProvider(orderId));
  }
}

final orderCommandsProvider = Provider<OrderCommands>(OrderCommands.new);
