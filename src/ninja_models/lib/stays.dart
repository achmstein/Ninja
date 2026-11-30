import 'package:freezed_annotation/freezed_annotation.dart';
import 'localized_text.dart';
import 'places.dart';
import 'rate_option.dart';

part 'stays.freezed.dart';

/// Someone on a stay (a room's running clock): its owner, who started it, or a member who joined
@Freezed(fromJson: false, toJson: false)
abstract class StayMember with _$StayMember {
  const StayMember._();

  const factory StayMember({
    required String customerId,
    String? customerName,
    required DateTime joinedAt,
    /// "Owner" or "Member"
    required String role,
  }) = _StayMember;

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
@Freezed(fromJson: false, toJson: false)
abstract class StaySegment with _$StaySegment {
  const StaySegment._();

  const factory StaySegment({
    required String optionCode,
    required LocalizedText optionName,
    required double hourlyRate,
    required DateTime startTime,
    DateTime? endTime,
  }) = _StaySegment;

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

/// Stay status (1 was Held, before the reservation became its own thing)
enum StayStatus {
  running(2, 'Running'),
  ended(3, 'Ended'),
  cancelled(4, 'Cancelled');

  final int value;
  final String label;

  const StayStatus(this.value, this.label);

  static StayStatus fromValue(int value) => StayStatus.values.firstWhere(
        (e) => e.value == value,
        orElse: () => StayStatus.ended,
      );

  /// As the server sends it: its number, or its name in events
  static StayStatus parse(Object? value) => switch (value) {
        int v => fromValue(v),
        String name => StayStatus.values.firstWhere(
            (e) => e.name.toLowerCase() == name.toLowerCase(),
            orElse: () => StayStatus.ended,
          ),
        _ => StayStatus.ended,
      };
}

/// What one rate option of a stay cost, as the server settled it
@Freezed(fromJson: false, toJson: false)
abstract class StayCost with _$StayCost {
  const StayCost._();

  const factory StayCost({
    required String optionCode,
    required LocalizedText optionName,
    required double hourlyRate,
    required double hours,
    required double cost,
  }) = _StayCost;

  factory StayCost.fromJson(Map<String, dynamic> json) => StayCost(
        optionCode: json['optionCode'] as String? ?? '',
        optionName: LocalizedText.parse(json['optionName']),
        hourlyRate: (json['hourlyRate'] as num?)?.toDouble() ?? 0,
        hours: (json['hours'] as num?)?.toDouble() ?? 0,
        cost: (json['cost'] as num?)?.toDouble() ?? 0,
      );
}

/// A stay: one party's timed use of a place: the running clock, the ended one on the bill. The
/// reservation before it is its own thing.
@Freezed(fromJson: false, toJson: false)
abstract class Stay with _$Stay {
  const Stay._();

  const factory Stay({
    required int id,
    required int placeId,
    @Default(PlaceKind.room) PlaceKind placeKind,
    required LocalizedText placeName,
    String? customerId,
    String? customerName,
    required DateTime createdAt,
    DateTime? startedAt,
    DateTime? endedAt,
    double? totalCost,
    required StayStatus status,
    String? notes,
    @Default([]) List<RateOption> options,
    /// The tariff's step: the clock is billed in these minutes (15 = quarter hours)
    @Default(15) int roundingMinutes,
    String? currentOptionCode,
    LocalizedText? currentOptionName,
    @Default([]) List<StayCost> costs,
    @Default([]) List<StayMember> members,
    @Default([]) List<StaySegment> segments,
    /// The till's receipt, projected by Spaces: null while the bill is open
    int? receiptNumber,
    DateTime? paidAt,
    /// "Cash", "Card", "InstaPay", "Account" (the customer's tab) or "Mixed"
    String? paidWith,
    /// The Sales ticket the time was billed on: what the receipt opens
    int? ticketId,
  }) = _Stay;

  /// A choice of rates on this place (the option pill and switch buttons)
  bool get hasOptions => options.length > 1;

  RateOption? option(String? code) => options.where((o) => o.code == code).firstOrNull;

  /// The rate running right now, if the clock runs
  double? get currentHourlyRate => option(currentOptionCode)?.hourlyRate;

  /// The rate running right now, 0 when none is
  double get activeRate => currentHourlyRate ?? 0;

  /// The place takes a controller request: a console room
  bool get takesControllerRequests => placeKind == PlaceKind.room;

  /// The colour slot of an option: the first is the base rate, any other the upgrade
  int optionIndex(String code) => options.indexWhere((o) => o.code == code);

  /// When the hold was made
  DateTime get reservationTime => createdAt;

  /// How long the clock has run, once it started
  Duration? get duration {
    if (startedAt == null) return null;
    final end = endedAt ?? DateTime.now();
    return end.difference(startedAt!);
  }

  /// The duration as HH:MM:SS
  String get formattedDuration {
    final d = duration;
    if (d == null) return '--:--:--';
    final hours = d.inHours.toString().padLeft(2, '0');
    final minutes = (d.inMinutes % 60).toString().padLeft(2, '0');
    final seconds = (d.inSeconds % 60).toString().padLeft(2, '0');
    return '$hours:$minutes:$seconds';
  }

  factory Stay.fromJson(Map<String, dynamic> json) {
    List<T> list<T>(String key, T Function(Map<String, dynamic>) read) =>
        (json[key] as List<dynamic>?)?.map((e) => read(e as Map<String, dynamic>)).toList() ?? <T>[];
    return Stay(
      id: json['id'] as int,
      placeId: json['placeId'] as int,
      placeKind: PlaceKind.fromValue(json['placeKind'] as int?),
      placeName: LocalizedText.parse(json['placeName'] ?? 'Place ${json['placeId']}'),
      customerId: json['customerId'] as String?,
      customerName: json['customerName'] as String?,
      createdAt: DateTime.parse(json['createdAt'] as String),
      startedAt: json['startedAt'] != null ? DateTime.parse(json['startedAt'] as String) : null,
      endedAt: json['endedAt'] != null ? DateTime.parse(json['endedAt'] as String) : null,
      totalCost: (json['totalCost'] as num?)?.toDouble(),
      status: StayStatus.parse(json['status']),
      notes: json['notes'] as String?,
      options: parseRateOptions(json['tariff']),
      roundingMinutes: parseRounding(json['tariff']),
      currentOptionCode: json['currentOptionCode'] as String?,
      currentOptionName: LocalizedText.parseNullable(json['currentOptionName']),
      costs: list('costs', StayCost.fromJson),
      members: list('members', StayMember.fromJson),
      segments: list('segments', StaySegment.fromJson),
      receiptNumber: (json['receiptNumber'] as num?)?.toInt(),
      paidAt: json['paidAt'] != null ? DateTime.parse(json['paidAt'] as String) : null,
      paidWith: json['paidWith'] as String?,
      ticketId: (json['ticketId'] as num?)?.toInt(),
    );
  }
}
