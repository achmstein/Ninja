import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/online_payment.dart';
import 'tickets_repository.dart';
export '../models/online_payments.dart';
export '../providers/online_payments_providers.dart';

/// Online payments, the till's side: the payments guests made on a bill from
/// their phones, giving one back while the bill is open, and letting one
/// still in checkout go.
abstract class OnlinePaymentsRepository {
  Future<List<OnlinePaymentView>> list(int ticketId);

  /// True once given back; false when the provider has not answered yet and it is given back as soon
  /// as it does. Throws [SalesException] with the server's reason when it refuses
  Future<bool> refund(String key);

  /// Lets a payment still in checkout go, so its share is free to pay
  /// again. Throws [SalesException] with the server's reason when it refuses.
  Future<void> cancel(String key);
}

class ApiOnlinePaymentsRepository implements OnlinePaymentsRepository {
  final ApiClient _api;

  ApiOnlinePaymentsRepository(this._api);

  @override
  Future<List<OnlinePaymentView>> list(int ticketId) async {
    final response = await _api.get<List<dynamic>>('sales/payments/tickets/$ticketId/online');
    return (response.data ?? const [])
        .map((e) => OnlinePaymentView.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  @override
  Future<bool> refund(String key) async {
    try {
      final response = await _api.post<dynamic>('sales/payments/$key/refund');
      return response.statusCode != 202;
    } on DioException catch (e) {
      // A ProblemDetails whose detail is the reason (closed bill, provider said no)
      final data = e.response?.data;
      if (e.response?.statusCode == 400 && data is Map && data['detail'] is String) {
        throw SalesException(data['detail'] as String);
      }
      throw asSalesException(e);
    }
  }

  @override
  Future<void> cancel(String key) async {
    try {
      await _api.post<dynamic>('sales/payments/$key/cancel');
    } on DioException catch (e) {
      // A ProblemDetails whose detail is the reason (no longer in checkout)
      final data = e.response?.data;
      if (e.response?.statusCode == 400 && data is Map && data['detail'] is String) {
        throw SalesException(data['detail'] as String);
      }
      throw asSalesException(e);
    }
  }
}

final onlinePaymentsRepositoryProvider = Provider<OnlinePaymentsRepository>((ref) {
  return ApiOnlinePaymentsRepository(ref.read(salesApiProvider));
});
