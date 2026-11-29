import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../config.dart';
import '../network/api_client.dart';
import 'tenant_brand.dart';

abstract class TenantRepository {
  Future<TenantBrand> getBrand();
}

/// `GET /api/tenant` — anonymous; the client's bearer token, when there is
/// one, is simply ignored. [baseUrl] is where the brand's images are served
/// (the core's BFF by default); [unsaid] is what an app takes a module to be
/// when an older stack does not say (the staff apps: all of them)
class ApiTenantRepository implements TenantRepository {
  final ApiClient _apiClient;
  final String? _baseUrl;
  final TenantFeatures _unsaid;

  ApiTenantRepository(this._apiClient, {String? baseUrl, TenantFeatures unsaid = TenantFeatures.all})
      : _baseUrl = baseUrl,
        _unsaid = unsaid;

  @override
  Future<TenantBrand> getBrand() async {
    final response = await _apiClient.get<Map<String, dynamic>>('');
    return TenantBrand.fromApi(response.data ?? const {}, baseUrl: _baseUrl ?? CoreEndpoints.bffBaseUrl, unsaid: _unsaid);
  }
}

final tenantRepositoryProvider = Provider<TenantRepository>((ref) {
  return ApiTenantRepository(ref.read(tenantApiProvider));
});
