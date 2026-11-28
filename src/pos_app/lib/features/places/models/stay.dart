import 'package:ninja_app_core/models/localized_text.dart';
import 'place.dart';

/// Session member model
class StayMember {
  final String customerId;
  final String? customerName;
  final DateTime joinedAt;
  final String role; // "Owner" or "Member"

  StayMember({
    required this.customerId,
    this.customerName,
    required this.joinedAt,
    required this.role,
  });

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

/// A stretch of a stay charged at one rate option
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

/// What one rate option of a stay cost, as the server settled it
class StayCost {
  final String optionCode;
  final LocalizedText optionName;
  final double hourlyRate;
  final double hours;
  final double cost;

  const StayCost({
    required this.optionCode,
    required this.optionName,
    required this.hourlyRate,
    required this.hours,
    required this.cost,
  });

  factory StayCost.fromJson(Map<String, dynamic> json) => StayCost(
        optionCode: json['optionCode'] as String? ?? '',
        optionName: LocalizedText.parse(json['optionName']),
        hourlyRate: (json['hourlyRate'] as num?)?.toDouble() ?? 0,
        hours: (json['hours'] as num?)?.toDouble() ?? 0,
        cost: (json['cost'] as num?)?.toDouble() ?? 0,
      );
}

/// A stay: one party's timed use of a place — the running clock, the
/// ended one on the bill. The reservation before it is its own thing.
class Stay {
  final int id;
  final int placeId;
  final PlaceKind placeKind;
  final LocalizedText placeName;
  final String? customerId;
  final String? userName;
  final DateTime createdAt;
  final DateTime? startedAt;
  final DateTime? endedAt;
  final double? totalCost;
  final StayStatus status;
  final List<RateOption> options;
  final int roundingMinutes;
  final String? currentOptionCode;
  final LocalizedText? currentOptionName;
  final List<StayCost> costs;
  final List<StayMember> members;
  final List<StaySegment> segments;

  Stay({
    required this.id,
    required this.placeId,
    this.placeKind = PlaceKind.room,
    required this.placeName,
    this.customerId,
    this.userName,
    required this.createdAt,
    this.startedAt,
    this.endedAt,
    this.totalCost,
    required this.status,
    this.options = const [],
    this.roundingMinutes = 15,
    this.currentOptionCode,
    this.currentOptionName,
    this.costs = const [],
    this.members = const [],
    this.segments = const [],
  });

  /// A choice of rates on this place (the option pill and toggle)
  bool get hasOptions => options.length > 1;

  RateOption? option(String? code) => options.where((o) => o.code == code).firstOrNull;

  /// The rate running right now, if the clock runs
  double get activeRate => option(currentOptionCode)?.hourlyRate ?? 0;

  /// Calculate duration if session has started
  Duration? get duration {
    if (startedAt == null) return null;
    final end = endedAt ?? DateTime.now();
    return end.difference(startedAt!);
  }

  /// Format duration as HH:MM:SS
  String get formattedDuration {
    final d = duration;
    if (d == null) return '--:--:--';
    final hours = d.inHours.toString().padLeft(2, '0');
    final minutes = (d.inMinutes % 60).toString().padLeft(2, '0');
    final seconds = (d.inSeconds % 60).toString().padLeft(2, '0');
    return '$hours:$minutes:$seconds';
  }

  factory Stay.fromJson(Map<String, dynamic> json) {
    final statusValue = json['status'];
    StayStatus status;
    if (statusValue is int) {
      status = StayStatus.fromValue(statusValue);
    } else if (statusValue is String) {
      status = StayStatus.values.firstWhere(
        (e) => e.name.toLowerCase() == statusValue.toLowerCase(),
        orElse: () => StayStatus.ended,
      );
    } else {
      status = StayStatus.ended;
    }

    final members = (json['members'] as List<dynamic>?)
            ?.map((e) => StayMember.fromJson(e as Map<String, dynamic>))
            .toList() ??
        [];
    final segments = (json['segments'] as List<dynamic>?)
            ?.map((e) => StaySegment.fromJson(e as Map<String, dynamic>))
            .toList() ??
        [];
    final costs = (json['costs'] as List<dynamic>?)
            ?.map((e) => StayCost.fromJson(e as Map<String, dynamic>))
            .toList() ??
        [];

    return Stay(
      id: json['id'] as int,
      placeId: json['placeId'] as int,
      placeKind: PlaceKind.fromValue(json['placeKind'] as int?),
      placeName: LocalizedText.parse(json['placeName'] ?? 'Place ${json['placeId']}'),
      customerId: json['customerId'] as String?,
      userName: json['customerName'] as String?,
      createdAt: DateTime.parse(json['createdAt'] as String),
      startedAt: json['startedAt'] != null ? DateTime.parse(json['startedAt'] as String) : null,
      endedAt: json['endedAt'] != null ? DateTime.parse(json['endedAt'] as String) : null,
      totalCost: (json['totalCost'] as num?)?.toDouble(),
      status: status,
      options: parseRateOptions(json['tariff']),
      roundingMinutes: parseRounding(json['tariff']),
      currentOptionCode: json['currentOptionCode'] as String?,
      currentOptionName:
          json['currentOptionName'] != null ? LocalizedText.parse(json['currentOptionName']) : null,
      costs: costs,
      members: members,
      segments: segments,
    );
  }
}
