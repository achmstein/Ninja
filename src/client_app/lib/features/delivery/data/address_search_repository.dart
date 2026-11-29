import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/config/app_config.dart';
import '../../../core/network/api_client.dart';
import '../../../core/services/location_service.dart';
import '../models/address_search.dart';
export '../models/address_search.dart';

double? _number(Object? v) => v is num ? v.toDouble() : double.tryParse('$v');

/// `GET /api/tenant/places/…`: anonymous, as guests check out too
class AddressSearchRepository {
  final ApiClient _api;

  AddressSearchRepository(this._api);

  /// Google's suggestions for [query]; none when it is too short, the business has no search, or the server fails
  Future<List<PlaceSuggestion>> suggest(String query, {required String session, required String language, LatLng? near}) async {
    final q = searchableQuery(query);
    if (q == null) return const [];
    try {
      final response = await _api.get<List<dynamic>>('autocomplete', queryParameters: {
        'q': q,
        'session': session,
        'lang': language,
        'near': ?nearParam(near),
      });
      return [
        for (final s in response.data ?? const [])
          if (s is Map<String, dynamic> && s['placeId'] is String && s['primaryText'] is String) PlaceSuggestion.fromJson(s),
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
      return PickedPlace((lat: lat, lng: lng), data['address'] as String?);
    } on DioException catch (e) {
      debugPrint('Place details failed: ${e.response?.statusCode ?? e.message}');
      return null;
    }
  }
}

final addressSearchRepositoryProvider = Provider<AddressSearchRepository>((ref) {
  final auth = ref.read(authServiceProvider.notifier);
  return AddressSearchRepository(appApiClient(auth, '${AppConfig.tenantApiUrl}/places/'));
});
