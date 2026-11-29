import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/config/app_config.dart';
import '../../../core/network/api_client.dart';
import '../models/pay_view.dart';
import '../pay_math.dart';
import '../models/pay.dart';
export '../models/pay.dart';
export '../providers/pay_providers.dart';

class PayRepository {
  final ApiClient _api;

  PayRepository(this._api);

  Future<PayView> getBill(PaySource source) async {
    try {
      final response = source.ticketId != null
          ? await _api.get<Map<String, dynamic>>('tickets/${source.ticketId}')
          : await _api.get<Map<String, dynamic>>('places/${source.placeId}',
              queryParameters: {'branchId': source.branchId});
      return PayView.fromJson(response.data!);
    } on DioException catch (e) {
      if (e.response?.statusCode == 404) throw const NothingToPay();
      rethrow;
    }
  }

  Future<StartedPayment> start(
    int ticketId, {
    required SplitKind mode,
    List<int>? lineIds,
    int? parts,
    int? of,
    double? amount,
    String? payerName,
  }) async {
    try {
      final response = await _api.post<Map<String, dynamic>>('tickets/$ticketId', data: {
        'mode': mode.value,
        'lineIds': lineIds,
        'parts': parts,
        'of': of,
        'amount': amount,
        'payerName': payerName,
        'payerPhone': null,
      });
      return StartedPayment.fromJson(response.data!);
    } on DioException catch (e) {
      final data = e.response?.data;
      if (e.response?.statusCode == 400 && data is Map && data['detail'] is String) {
        throw PayException(data['detail'] as String);
      }
      rethrow;
    }
  }

  /// Lets a payment still in checkout go, so its share is free again.
  /// Throws [PayException] with the server's reason when it refuses.
  Future<void> cancel(String key) async {
    try {
      await _api.post<void>('$key/cancel');
    } on DioException catch (e) {
      final data = e.response?.data;
      if (e.response?.statusCode == 400 && data is Map && data['detail'] is String) {
        throw PayException(data['detail'] as String);
      }
      rethrow;
    }
  }

  Future<PaymentStatus> status(String key) async {
    final response = await _api.get<Map<String, dynamic>>(key);
    return PaymentStatus.fromJson(response.data!);
  }
}

final paymentsApiProvider = Provider<ApiClient>((ref) {
  final authService = ref.read(authServiceProvider.notifier);
  return appApiClient(authService, AppConfig.paymentsApiUrl);
});

final payRepositoryProvider = Provider<PayRepository>((ref) => PayRepository(ref.read(paymentsApiProvider)));
