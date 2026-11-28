import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../promotion.dart';

/// The promotion the business runs now
abstract interface class PromotionsRepository {
  /// The one live at [branchId] (the business's when null); null when there is none
  Future<Promotion?> live(int? branchId);
}

class ApiPromotionsRepository implements PromotionsRepository {
  ApiPromotionsRepository(this._api);

  final ApiClient _api;

  @override
  Future<Promotion?> live(int? branchId) async {
    final response = await _api.get<dynamic>('promotions/live', queryParameters: {'branchId': ?branchId});
    final data = response.data;
    return data is Map<String, dynamic> && data['id'] != null ? Promotion.fromJson(data) : null;
  }
}

final promotionsRepositoryProvider =
    Provider<PromotionsRepository>((ref) => ApiPromotionsRepository(ref.watch(catalogApiProvider)));
