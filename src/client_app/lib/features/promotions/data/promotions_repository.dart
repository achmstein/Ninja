import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../promotion.dart';

/// The promotions the business runs now
abstract interface class PromotionsRepository {
  /// Every one live at [branchId] (the business's when null), newest first; empty when there is none
  Future<List<Promotion>> live(int? branchId);
}

class ApiPromotionsRepository implements PromotionsRepository {
  ApiPromotionsRepository(this._api);

  final ApiClient _api;

  @override
  Future<List<Promotion>> live(int? branchId) async {
    final query = {'branchId': ?branchId};
    try {
      final response = await _api.get<dynamic>('promotions/live/all', queryParameters: query);
      final data = response.data;
      if (data is! List) return const [];
      return [
        for (final json in data)
          if (json is Map<String, dynamic> && json['id'] != null) Promotion.fromJson(json),
      ];
    } on DioException catch (e) {
      // An older server has only the one running now
      if (e.response?.statusCode != 404) rethrow;
      final response = await _api.get<dynamic>('promotions/live', queryParameters: query);
      final data = response.data;
      return data is Map<String, dynamic> && data['id'] != null ? [Promotion.fromJson(data)] : const [];
    }
  }
}

final promotionsRepositoryProvider = Provider<PromotionsRepository>((ref) => ApiPromotionsRepository(ref.watch(catalogApiProvider)));
