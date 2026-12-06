import 'package:freezed_annotation/freezed_annotation.dart';
import 'localized_text.dart';
import 'places.dart';

part 'service_requests.freezed.dart';

/// What a customer asks the staff for, as Notification's ServiceRequestType (4 and 5 were the
/// two-option room switches, now a change of rate option)
enum ServiceRequestType {
  callWaiter(1, 'Call Waiter'),
  controllerChange(2, 'Controller Change'),
  receiptToPay(3, 'Receipt to Pay'),

  /// Switch the stay to another rate option; the option's code travels in optionCode
  changeOption(6, 'Change rate'),

  /// The customer is here: for an order to collect (orderId, no place) or at the place they held
  arrived(7, 'Arrived');

  final int value;
  final String label;

  const ServiceRequestType(this.value, this.label);

  static ServiceRequestType fromValue(int value) => ServiceRequestType.values.firstWhere(
        (e) => e.value == value,
        orElse: () => ServiceRequestType.callWaiter,
      );
}

/// Where a service request is
enum ServiceRequestStatus {
  pending(1, 'Pending'),
  acknowledged(2, 'Acknowledged'),
  completed(3, 'Completed'),

  /// Taken back by the customer before anyone picked it up
  cancelled(4, 'Cancelled');

  final int value;
  final String label;

  const ServiceRequestStatus(this.value, this.label);

  static ServiceRequestStatus fromValue(int value) => ServiceRequestStatus.values.firstWhere(
        (e) => e.value == value,
        orElse: () => ServiceRequestStatus.pending,
      );
}

/// A service request, as the till's strip and the customer's tiles read it
@Freezed(fromJson: false, toJson: false)
abstract class ServiceRequest with _$ServiceRequest {
  const ServiceRequest._();

  const factory ServiceRequest({
    required int id,
    required String userName,
    /// The place the request came from, as the server resolved it
    int? placeId,
    LocalizedText? placeName,
    PlaceKind? placeKind,
    /// The rate option a changeOption request asks for
    String? optionCode,
    /// The order an arrived request is for, collected from the counter
    int? orderId,
    required ServiceRequestType requestType,
    required ServiceRequestStatus status,
    required DateTime createdAt,
    /// Who picked it up, once someone has
    String? acknowledgedBy,
  }) = _ServiceRequest;

  /// Still with the staff: sent, or picked up and on the way
  bool get isOpen => status == ServiceRequestStatus.pending || status == ServiceRequestStatus.acknowledged;

  factory ServiceRequest.fromJson(Map<String, dynamic> json) => ServiceRequest(
        id: json['id'] as int,
        userName: json['userName'] as String? ?? '',
        placeId: json['placeId'] as int?,
        placeName: LocalizedText.parseNullable(json['placeName']),
        placeKind: PlaceKind.fromWireName(json['placeKind'] as String?),
        optionCode: json['optionCode'] as String?,
        orderId: json['orderId'] as int?,
        requestType: ServiceRequestType.fromValue(json['requestType'] as int),
        status: ServiceRequestStatus.fromValue(json['status'] as int),
        createdAt: DateTime.parse(json['createdAt'] as String),
        acknowledgedBy: json['acknowledgedBy'] as String?,
      );
}
