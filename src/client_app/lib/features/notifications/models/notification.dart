
/// Subscription status response from the backend
class SubscriptionStatus {
  final int? id;
  final bool isSubscribed;
  final DateTime? createdAt;

  SubscriptionStatus({
    this.id,
    required this.isSubscribed,
    this.createdAt,
  });

  factory SubscriptionStatus.fromJson(Map<String, dynamic> json) {
    return SubscriptionStatus(
      id: json['id'] as int?,
      isSubscribed: json['isSubscribed'] as bool? ?? false,
      createdAt: json['createdAt'] != null
          ? DateTime.parse(json['createdAt'] as String)
          : null,
    );
  }

  factory SubscriptionStatus.notSubscribed() {
    return SubscriptionStatus(isSubscribed: false);
  }
}
