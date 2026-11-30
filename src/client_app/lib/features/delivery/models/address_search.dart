import 'package:ninja_models/address_search.dart';
import '../../../core/services/location_service.dart';
// The address search's rules and answers are ninja_models', shared with the till
export 'package:ninja_models/address_search.dart';

/// "lat,lng" to five places (about a metre): where the suggestions lean
String? nearParam(LatLng? point) => point == null ? null : '${point.lat.toStringAsFixed(5)},${point.lng.toStringAsFixed(5)}';

/// The picked place as the app's own point
extension PickedPoint on PickedPlace {
  LatLng get point => (lat: lat, lng: lng);
}
