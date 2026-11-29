import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/auth/auth_service.dart';
import '../../../core/config/app_config.dart';
import '../../../core/network/api_client.dart';
import '../models/address_search.dart';
export '../models/address_search.dart';

double? _number(Object? v) => v is num ? v.toDouble() : double.tryParse('$v');

/// `GET /api/tenant/places/…`, leaning toward the business's first branch (the server's default)
class AddressSearchRepository {
  final ApiClient _api;

  AddressSearchRepository(this._api);

  Future<List<PlaceSuggestion>> suggest(String query, {required String session, required String language}) async {
    final q = searchableQuery(query);
    if (q == null) return const [];
    try {
      final response = await _api.get<List<dynamic>>('autocomplete', queryParameters: {'q': q, 'session': session, 'lang': language});
      return [
        for (final s in response.data ?? const [])
          if (s is Map && s['placeId'] is String && s['primaryText'] is String)
            PlaceSuggestion(placeId: s['placeId'] as String, primaryText: s['primaryText'] as String, secondaryText: s['secondaryText'] as String?),
      ];
    } on DioException catch (e) {
      debugPrint('Address search failed: ${e.response?.statusCode ?? e.message}');
      return const [];
    }
  }

  /// Where [suggestion] is; closes the search's session. Null when it cannot be read
  Future<PickedPlace?> pick(PlaceSuggestion suggestion, {required String session, required String language}) async {
    try {
      final response = await _api.get<Map<String, dynamic>>(Uri.encodeComponent(suggestion.placeId),
          queryParameters: {'session': session, 'lang': language});
      final data = response.data ?? const {};
      final lat = _number(data['lat']);
      final lng = _number(data['lng']);
      if (lat == null || lng == null) return null;
      return PickedPlace(lat, lng, data['address'] as String?);
    } on DioException catch (e) {
      debugPrint('Place details failed: ${e.response?.statusCode ?? e.message}');
      return null;
    }
  }
}

final addressSearchRepositoryProvider = Provider<AddressSearchRepository>((ref) {
  final auth = ref.read(authServiceProvider.notifier);
  return AddressSearchRepository(ApiClient(auth, baseUrl: '${AppConfig.tenantApiUrl}/places/'));
});
