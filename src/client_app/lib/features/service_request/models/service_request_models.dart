import 'service_request.dart';

/// State for tracking request submission
class ServiceRequestState {
  final bool isLoading;
  final String? error;
  final ServiceRequestResponse? lastRequest;

  const ServiceRequestState({
    this.isLoading = false,
    this.error,
    this.lastRequest,
  });

  ServiceRequestState copyWith({
    bool? isLoading,
    String? error,
    ServiceRequestResponse? lastRequest,
  }) {
    return ServiceRequestState(
      isLoading: isLoading ?? this.isLoading,
      error: error,
      lastRequest: lastRequest ?? this.lastRequest,
    );
  }
}
