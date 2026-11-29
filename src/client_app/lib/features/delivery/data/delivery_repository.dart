import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/delivery_address.dart';
import 'delivery_quote.dart';
export 'delivery_quote.dart';
export '../models/delivery.dart';
export '../providers/delivery_providers.dart';

/// The customer's own side of delivery, all on Ordering: what a delivery here
/// would cost, and their saved addresses
class DeliveryRepository {
  final ApiClient _orders;

  DeliveryRepository(this._orders);

  Future<DeliveryQuote> quote(double latitude, double longitude) async {
    final response = await _orders.get<Map<String, dynamic>>('delivery/quote', queryParameters: {'latitude': latitude, 'longitude': longitude});
    return DeliveryQuote.fromJson(response.data ?? const {});
  }

  /// Which branches reach a point, asked of no branch in particular
  Future<DeliveryResolution> resolve(double latitude, double longitude) async {
    final response = await _orders.get<Map<String, dynamic>>('delivery/resolve', queryParameters: {'latitude': latitude, 'longitude': longitude});
    return DeliveryResolution.fromJson(response.data ?? const {});
  }

  /// The signed-in customer's saved addresses, latest first
  Future<List<DeliveryAddress>> addresses() async {
    final response = await _orders.get<List<dynamic>>('addresses');
    return [for (final e in response.data ?? const []) DeliveryAddress.fromJson((e as Map).cast<String, dynamic>())];
  }

  Future<DeliveryAddress> add(DeliveryAddress address) async {
    final response = await _orders.post<Map<String, dynamic>>('addresses', data: {...address.body(), 'label': address.label});
    return DeliveryAddress.fromJson(response.data ?? address.toJson());
  }

  Future<DeliveryAddress> update(DeliveryAddress address) async {
    final response = await _orders.put<Map<String, dynamic>>('addresses/${address.id}', data: {...address.body(), 'label': address.label});
    return DeliveryAddress.fromJson(response.data ?? address.toJson());
  }

  Future<void> remove(int id) => _orders.delete<void>('addresses/$id');
}

final deliveryRepositoryProvider = Provider<DeliveryRepository>((ref) => DeliveryRepository(ref.watch(ordersApiProvider)));
