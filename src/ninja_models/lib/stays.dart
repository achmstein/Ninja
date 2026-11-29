import 'localized_text.dart';

/// Someone on a stay (a room's running clock): its owner, who started it, or a member who joined
class StayMember {
  final String customerId;
  final String? customerName;
  final DateTime joinedAt;

  /// "Owner" or "Member"
  final String role;

  StayMember({required this.customerId, this.customerName, required this.joinedAt, required this.role});

  bool get isOwner => role == 'Owner';

  factory StayMember.fromJson(Map<String, dynamic> json) {
    return StayMember(
      customerId: json['customerId'] as String,
      customerName: json['customerName'] as String?,
      joinedAt: DateTime.parse(json['joinedAt'] as String),
      role: json['role'] as String? ?? 'Member',
    );
  }
}

/// A stretch of a stay at one rate: the rate's code and name, its price an hour, and when it ran
class StaySegment {
  final String optionCode;
  final LocalizedText optionName;
  final double hourlyRate;
  final DateTime startTime;
  final DateTime? endTime;

  StaySegment({
    required this.optionCode,
    required this.optionName,
    required this.hourlyRate,
    required this.startTime,
    this.endTime,
  });

  factory StaySegment.fromJson(Map<String, dynamic> json) {
    return StaySegment(
      optionCode: json['optionCode'] as String? ?? '',
      optionName: LocalizedText.parse(json['optionName']),
      hourlyRate: (json['hourlyRate'] as num?)?.toDouble() ?? 0,
      startTime: DateTime.parse(json['startTime'] as String),
      endTime: json['endTime'] != null ? DateTime.parse(json['endTime'] as String) : null,
    );
  }
}
