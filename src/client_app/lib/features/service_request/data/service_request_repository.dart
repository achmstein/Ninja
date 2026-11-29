import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/service_request.dart';
export '../models/service_request_models.dart';
export '../providers/service_request_providers.dart';

/// Abstract interface for service request operations
abstract class ServiceRequestRepository {
  Future<ServiceRequestResponse> createRequest(CreateServiceRequest request);

  /// The customer's own requests, with where the staff have put them
  Future<List<ServiceRequestResponse>> getMine();

  /// Takes a request back while it is only sent; a 409 means someone already picked it up
  Future<void> cancel(int id);
}

/// Service request repository implementation using API client
class ApiServiceRequestRepository implements ServiceRequestRepository {
  final ApiClient _apiClient;

  ApiServiceRequestRepository(this._apiClient);

  /// Create a new service request
  @override
  Future<ServiceRequestResponse> createRequest(CreateServiceRequest request) async {
    final response = await _apiClient.post<Map<String, dynamic>>(
      'service-requests',
      data: request.toJson(),
    );

    return ServiceRequestResponse.fromJson(response.data!);
  }

  @override
  Future<List<ServiceRequestResponse>> getMine() async {
    final response = await _apiClient.get<List<dynamic>>('service-requests/mine');
    return [for (final json in response.data ?? const []) ServiceRequestResponse.fromJson(json as Map<String, dynamic>)];
  }

  @override
  Future<void> cancel(int id) => _apiClient.delete<dynamic>('service-requests/$id');
}

/// Provider for service request repository
final serviceRequestRepositoryProvider = Provider<ServiceRequestRepository>((ref) {
  final apiClient = ref.watch(notificationsApiProvider);
  return ApiServiceRequestRepository(apiClient);
});
