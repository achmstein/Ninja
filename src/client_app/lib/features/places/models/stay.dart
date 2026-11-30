import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_models/stays.dart';
// A stay, its costs and its status are ninja_models', shared with the till
export 'package:ninja_models/stays.dart';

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
