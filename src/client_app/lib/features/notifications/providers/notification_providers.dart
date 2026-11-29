import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/notification_repository.dart';

/// Async provider for subscription status. Caches until invalidated.
/// Invalidated on: room_available FCM, SignalR RoomStatusChanged, manual subscribe/unsubscribe.
final roomAvailabilitySubscriptionProvider = FutureProvider<bool>((ref) async {
  final repo = ref.read(notificationRepositoryProvider);
  final status = await repo.getRoomAvailabilitySubscription();
  return status.isSubscribed;
});
