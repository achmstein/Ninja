import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';

/// Who may use the till: the staff accounts the sign-in screen offers by name
abstract interface class CashierRosterRepository {
  /// The enabled accounts in [roles], as Identity lists them
  Future<List<dynamic>> tillUsers(String roles);
}

class ApiCashierRosterRepository implements CashierRosterRepository {
  ApiCashierRosterRepository(this._api);

  final ApiClient _api;

  @override
  Future<List<dynamic>> tillUsers(String roles) async {
    final response = await _api.get<List<dynamic>>('users', queryParameters: {'role': roles, 'enabled': true, 'max': 200});
    return response.data ?? const [];
  }
}

final cashierRosterRepositoryProvider =
    Provider<CashierRosterRepository>((ref) => ApiCashierRosterRepository(ref.read(identityApiProvider)));
