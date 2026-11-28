import '../../../l10n/app_localizations.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'place.dart';

/// What a scanned place QR resolves to for this customer
class PlaceScanResult {
  final int branchId;
  final int placeId;
  final PlaceKind kind;
  final LocalizedText placeName;
  final List<RateOption> options;
  final PlaceStatus displayStatus;
  final bool isActive;
  final bool isTimed;
  final bool canReserve;
  final bool takesControllerRequests;
  final bool hasActiveSession;
  final StayPreview? sessionPreview;
  final bool isAlreadyMember;

  PlaceScanResult({
    required this.branchId,
    required this.placeId,
    required this.kind,
    required this.placeName,
    required this.options,
    required this.displayStatus,
    required this.isActive,
    required this.isTimed,
    required this.canReserve,
    required this.takesControllerRequests,
    required this.hasActiveSession,
    this.sessionPreview,
    required this.isAlreadyMember,
  });

  bool get hasOptions => options.length > 1;

  /// The place as the hold sheet takes it
  Place toPlace() => Place(
        id: placeId,
        kind: kind,
        name: placeName,
        displayStatus: displayStatus,
        isActive: isActive,
        options: options,
        canReserve: canReserve,
        takesControllerRequests: takesControllerRequests,
      );

  factory PlaceScanResult.fromJson(Map<String, dynamic> json) {
    return PlaceScanResult(
      branchId: json['branchId'] as int,
      placeId: json['placeId'] as int,
      kind: PlaceKind.fromValue(json['kind'] as int?),
      placeName: LocalizedText.parse(json['placeName']),
      options: parseRateOptions(json['tariff']),
      displayStatus: PlaceStatus.fromValue(json['status'] as int? ?? 1),
      isActive: json['isActive'] as bool? ?? true,
      isTimed: json['isTimed'] as bool? ?? false,
      canReserve: json['canReserve'] as bool? ?? false,
      takesControllerRequests: json['takesControllerRequests'] as bool? ?? false,
      hasActiveSession: json['hasRunningStay'] as bool? ?? false,
      sessionPreview:
          json['stay'] != null ? StayPreview.fromJson(json['stay'] as Map<String, dynamic>) : null,
      isAlreadyMember: json['isAlreadyMember'] as bool? ?? false,
    );
  }
}

/// Result of joining a stay
class JoinStayResult {
  final int reservationId;
  final int placeId;
  final LocalizedText placeName;
  final bool isOwner;
  final DateTime startTime;

  JoinStayResult({
    required this.reservationId,
    required this.placeId,
    required this.placeName,
    required this.isOwner,
    required this.startTime,
  });

  factory JoinStayResult.fromJson(Map<String, dynamic> json) {
    return JoinStayResult(
      reservationId: json['stayId'] as int,
      placeId: json['placeId'] as int,
      placeName: LocalizedText.parse(json['placeName']),
      isOwner: json['isOwner'] as bool,
      startTime: DateTime.parse(json['startTime'] as String),
    );
  }
}

/// What the places tab is called right now: "Book" until a clock runs for
/// the customer, then the place they are at — their room, their table.
String placesTabLabel(AppLocalizations l10n, List<Stay> stays) {
  final running = stays.where((s) => s.status == StayStatus.active).firstOrNull;
  if (running == null) return l10n.rooms;
  return switch (running.placeKind) {
    PlaceKind.table => l10n.yourTable,
    PlaceKind.station => l10n.yourStation,
    PlaceKind.room => l10n.yourRoom,
  };
}
