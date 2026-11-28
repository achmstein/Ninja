import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../services/push_service.dart' show notificationsApiProvider;
import 'package:ninja_app_core/network/api_client.dart';

/// This phone's subscription to the rider's delivery pushes
abstract interface class PushSubscriptionRepository {
  /// Ring this phone (its [fcmToken]) for the rider's deliveries at [branchId], in [language]
  Future<void> subscribe({required String fcmToken, required String language, int? branchId});

  /// Stop ringing this phone for this rider
  Future<void> unsubscribe();
}

class ApiPushSubscriptionRepository implements PushSubscriptionRepository {
  ApiPushSubscriptionRepository(this._api);

  final ApiClient _api;

  @override
  Future<void> subscribe({required String fcmToken, required String language, int? branchId}) =>
      _api.post<void>('subscriptions/rider-deliveries', data: {
        'fcmToken': fcmToken,
        'preferredLanguage': language,
        'branchId': branchId,
      });

  @override
  Future<void> unsubscribe() => _api.delete<void>('subscriptions/rider-deliveries');
}

final pushSubscriptionRepositoryProvider =
    Provider<PushSubscriptionRepository>((ref) => ApiPushSubscriptionRepository(ref.read(notificationsApiProvider)));
