import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';

/// The branch's kitchen stations, as far as the till needs them
abstract interface class KitchenStationsRepository {
  /// Whether any of them prints tickets
  Future<bool> anyPrints();
}

class ApiKitchenStationsRepository implements KitchenStationsRepository {
  ApiKitchenStationsRepository(this._api);

  final ApiClient _api;

  @override
  Future<bool> anyPrints() async {
    final response = await _api.get<List<dynamic>>('stations');
    return (response.data ?? const []).any((station) => station is Map && station['printsTickets'] == true);
  }
}

final kitchenStationsRepositoryProvider =
    Provider<KitchenStationsRepository>((ref) => ApiKitchenStationsRepository(ref.read(kitchenApiProvider)));
