import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/dining_table.dart';
export '../providers/tables_providers.dart';

abstract class TablesRepository {
  /// Every place of the branch with no clock, inactive ones included
  Future<List<DiningTable>> getTables();
}

class ApiTablesRepository implements TablesRepository {
  final ApiClient _apiClient;

  ApiTablesRepository(this._apiClient);

  @override
  Future<List<DiningTable>> getTables() async {
    final response = await _apiClient.get<List<dynamic>>('', queryParameters: {'timed': false});
    return (response.data ?? []).map((e) => DiningTable.fromJson(e as Map<String, dynamic>)).toList();
  }
}

final tablesRepositoryProvider = Provider<TablesRepository>((ref) {
  return ApiTablesRepository(ref.read(placesApiProvider));
});
