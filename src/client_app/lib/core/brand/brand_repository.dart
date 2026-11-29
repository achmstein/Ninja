import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/brand/brand_repository.dart' show ApiTenantRepository, TenantRepository;
import '../config/app_config.dart';
import '../network/api_client.dart';
import 'tenant_brand.dart';

export 'package:ninja_app_core/brand/brand_repository.dart' show ApiTenantRepository, TenantRepository;

/// The core's `GET /api/tenant`, through this app's client: the images under this app's BFF, and a
/// module an older stack does not mention taken as the customer app takes it (not there)
final tenantRepositoryProvider = Provider<TenantRepository>((ref) {
  return ApiTenantRepository(ref.read(tenantApiProvider), baseUrl: AppConfig.bffBaseUrl, unsaid: TenantFeatures.customerUnsaid);
});
