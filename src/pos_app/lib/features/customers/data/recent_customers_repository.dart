import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';

/// Whoever the branch last rang something up for, read from its bills by Sales
abstract interface class RecentCustomersRepository {
  /// Their account ids, the latest first. Throws when the server cannot be asked
  Future<List<String>> branchRecentCustomerIds();
}

class ApiRecentCustomersRepository implements RecentCustomersRepository {
  ApiRecentCustomersRepository(this._api);

  final ApiClient _api;

  @override
  Future<List<String>> branchRecentCustomerIds() async {
    final response = await _api.get<List<dynamic>>('tickets/recent-customers');
    return [
      for (final entry in response.data ?? const <dynamic>[])
        if (entry is Map && entry['customerId'] is String && (entry['customerId'] as String).isNotEmpty)
          entry['customerId'] as String,
    ];
  }
}

final recentCustomersRepositoryProvider =
    Provider<RecentCustomersRepository>((ref) => ApiRecentCustomersRepository(ref.read(salesApiProvider)));
