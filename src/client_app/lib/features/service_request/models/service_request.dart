import 'package:ninja_app_core/models/localized_text.dart';
import '../../places/models/place.dart';
import 'package:ninja_models/service_requests.dart';
// A service request is ninja_models', shared with the till
export 'package:ninja_models/service_requests.dart';

/// Request payload for creating a service request: from the customer's
/// running stay, or from a place they scanned. The server allows the
/// request by what the place can do.
class CreateServiceRequest {
  final int placeId;
  final PlaceKind placeKind;
  final LocalizedText placeName;

  /// The running stay, when the request comes from one
  final int? sessionId;

  /// The rate option wanted, for a changeOption request
  final String? optionCode;
  final ServiceRequestType requestType;

  CreateServiceRequest({
    required this.placeId,
    required this.placeKind,
    required this.placeName,
    this.sessionId,
    this.optionCode,
    required this.requestType,
  });

  Map<String, dynamic> toJson() {
    return {
      'requestType': requestType.value,
      // The place by its id alone: what it is called is the server's to say
      'placeId': placeId,
      if (sessionId != null) 'sessionId': sessionId,
      if (optionCode != null) 'optionCode': optionCode,
    };
  }
}

