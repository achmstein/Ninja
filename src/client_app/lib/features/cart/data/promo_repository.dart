import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';

/// A promo code's worth on the cart as it stands
abstract interface class PromoRepository {
  /// What [code] takes off [subtotal], and why not when it takes nothing (`reason`)
  Future<({double discount, String? reason})> quote(String code, double subtotal);
}

class ApiPromoRepository implements PromoRepository {
  ApiPromoRepository(this._api);

  final ApiClient _api;

  @override
  Future<({double discount, String? reason})> quote(String code, double subtotal) async {
    final response = await _api.get<Map<String, dynamic>>('promos/quote', queryParameters: {'code': code, 'subtotal': subtotal});
    final data = response.data ?? const {};
    return (discount: ((data['discount'] ?? 0) as num).toDouble(), reason: data['reason'] as String?);
  }
}

final promoRepositoryProvider = Provider<PromoRepository>((ref) => ApiPromoRepository(ref.read(catalogApiProvider)));
