import 'package:ninja_app_core/models/localized_text.dart';
import 'place.dart';

/// Session member model
class StayMember {
  final String customerId;
  final String? customerName;
  final DateTime joinedAt;
  final String role;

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

/// A stretch of the stay charged at one rate option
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

/// A stay: one party's timed use of a place — the running clock, the
/// ended one on the bill. The reservation before it is its own thing.
class Stay {
  final int id;
  final int placeId;
  final PlaceKind placeKind;
  final LocalizedText placeName;
  final List<RateOption> options;

  /// The tariff's step: the clock is billed in these minutes (15 = quarter hours)
  final int roundingMinutes;
  final DateTime createdAt;
  final DateTime? startedAt;
  final DateTime? endTime;
  final double? totalCost;
  final StayStatus status;
  final String? notes;
  final String? currentOptionCode;
  final LocalizedText? currentOptionName;
  final String? customerId;
  final List<StayMember> members;
  final List<StaySegment> segments;

  /// The till's receipt, projected by Spaces: null while the bill is open
  final int? receiptNumber;
  final DateTime? paidAt;

  /// "Cash", "Card", "InstaPay", "Account" (the customer's tab) or "Mixed"
  final String? paidWith;

  /// The Sales ticket the time was billed on — what the receipt opens
  final int? ticketId;

  Stay({
    required this.id,
    required this.placeId,
    this.placeKind = PlaceKind.room,
    required this.placeName,
    this.options = const [],
    this.roundingMinutes = 15,
    required this.createdAt,
    this.startedAt,
    this.endTime,
    this.totalCost,
    required this.status,
    this.notes,
    this.currentOptionCode,
    this.currentOptionName,
    this.customerId,
    this.members = const [],
    this.segments = const [],
    this.receiptNumber,
    this.paidAt,
    this.paidWith,
    this.ticketId,
  });

  /// A choice of rates on this place (the option pill and switch buttons)
  bool get hasOptions => options.length > 1;

  /// The rate running right now, if the clock runs
  double? get currentHourlyRate =>
      options.where((o) => o.code == currentOptionCode).map((o) => o.hourlyRate).firstOrNull;

  /// The place takes a controller request: a console room
  bool get takesControllerRequests => placeKind == PlaceKind.room;

  /// The colour slot of an option: the first is the base rate, any other the upgrade
  int optionIndex(String code) => options.indexWhere((o) => o.code == code);

  /// When the hold was made
  DateTime get reservationTime => createdAt;

  /// Calculate duration if session is active or completed
  Duration? get duration {
    if (startedAt == null) return null;
    final end = endTime ?? DateTime.now();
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
    return Stay(
      id: json['id'] as int,
      placeId: json['placeId'] as int,
      placeKind: PlaceKind.fromValue(json['placeKind'] as int?),
      placeName: LocalizedText.parse(json['placeName'] ?? 'Place ${json['placeId']}'),
      options: parseRateOptions(json['tariff']),
      roundingMinutes:
          (json['tariff'] is Map ? ((json['tariff'] as Map)['roundingMinutes'] as num?)?.toInt() : null) ?? 15,
      receiptNumber: (json['receiptNumber'] as num?)?.toInt(),
      paidAt: json['paidAt'] != null ? DateTime.parse(json['paidAt'] as String) : null,
      paidWith: json['paidWith'] as String?,
      ticketId: (json['ticketId'] as num?)?.toInt(),
      createdAt: DateTime.parse(json['createdAt'] as String),
      startedAt: json['startedAt'] != null ? DateTime.parse(json['startedAt'] as String) : null,
      endTime: json['endedAt'] != null ? DateTime.parse(json['endedAt'] as String) : null,
      totalCost: (json['totalCost'] as num?)?.toDouble(),
      status: StayStatus.fromValue(json['status'] as int),
      notes: json['notes'] as String?,
      currentOptionCode: json['currentOptionCode'] as String?,
      currentOptionName:
          json['currentOptionName'] != null ? LocalizedText.parse(json['currentOptionName']) : null,
      customerId: json['customerId'] as String?,
      members: (json['members'] as List<dynamic>?)
              ?.map((e) => StayMember.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      segments: (json['segments'] as List<dynamic>?)
              ?.map((e) => StaySegment.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
    );
  }
}

/// The stay on a place, as the scan shows it before joining
class StayPreview {
  final int sessionId;
  final int placeId;
  final LocalizedText placeName;
  final StayStatus status;
  final DateTime startTime;
  final int memberCount;

  StayPreview({
    required this.sessionId,
    required this.placeId,
    required this.placeName,
    required this.status,
    required this.startTime,
    required this.memberCount,
  });

  factory StayPreview.fromJson(Map<String, dynamic> json) {
    return StayPreview(
      sessionId: json['stayId'] as int,
      placeId: json['placeId'] as int,
      placeName: LocalizedText.parse(json['placeName']),
      status: StayStatus.fromValue(json['status'] as int? ?? 2),
      startTime: DateTime.parse(json['startTime'] as String),
      memberCount: json['memberCount'] as int? ?? 0,
    );
  }
}
