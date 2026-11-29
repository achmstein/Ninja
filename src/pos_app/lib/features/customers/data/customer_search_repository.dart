import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_client.dart';
import '../models/customer_search.dart';
export '../models/customer_search.dart';

/// Attach-a-customer search for loyalty accrual and on-account settling.
/// Admins are excluded server-side so staff accounts never end up as
/// "customers" on a sale.
class CustomerSearchRepository {
  final ApiClient _apiClient;

  CustomerSearchRepository(this._apiClient);

  /// The customers matching [term]; with nothing typed, everyone, up to [max]
  Future<List<IdentityUser>> search(String term, {int max = 20}) async {
    final response = await _apiClient.get<List<dynamic>>(
      'users',
      // A duplicate merged into another customer is not a person to show
      queryParameters: {
        if (term.isNotEmpty) 'search': term,
        'excludeRole': 'Admin,Owner,Cashier',
        'merged': false,
        'max': max,
      },
    );
    return (response.data ?? []).map((e) => IdentityUser.fromJson(e as Map<String, dynamic>)).toList();
  }
}

final customerSearchRepositoryProvider = Provider<CustomerSearchRepository>((ref) {
  return CustomerSearchRepository(ref.read(identityApiProvider));
});

/// Customers the till adds by name and phone, and the app link that hands
/// such an account to its customer
class CounterCustomerRepository {
  final ApiClient _apiClient;

  CounterCustomerRepository(this._apiClient);

  Future<CustomerLookup> lookup({String? phone, String? name}) async {
    final response = await _apiClient.get<Map<String, dynamic>>(
      'customers/lookup',
      queryParameters: {
        if (phone != null && phone.isNotEmpty) 'phone': phone,
        if (name != null && name.isNotEmpty) 'name': name,
      },
    );
    return CustomerLookup.fromJson(response.data ?? const {});
  }

  Future<NewCustomerResult> add({required String name, required String phone}) async {
    try {
      final response = await _apiClient.post<Map<String, dynamic>>('customers', data: {'name': name, 'phoneNumber': phone});
      return CustomerAdded(IdentityUser.fromJson(response.data!));
    } on DioException catch (e) {
      final body = e.response?.data;
      final json = body is Map<String, dynamic> ? body : const <String, dynamic>{};
      switch (e.response?.statusCode) {
        case 409 when json['existing'] is Map<String, dynamic>:
          return CustomerExists(IdentityUser.fromJson(json['existing'] as Map<String, dynamic>));
        case 400:
          return CustomerRefused(json['field'] as String?, json['placeholder'] as String?);
      }
      rethrow;
    }
  }

  Future<ClaimLink> claimLink(String userId) async {
    try {
      final response = await _apiClient.post<Map<String, dynamic>>('customers/$userId/claim-link');
      final json = response.data!;
      return ClaimLink(json['token'] as String, DateTime.parse(json['expiresAt'] as String).toLocal());
    } on DioException catch (e) {
      throw ClaimLinkException(switch (e.response?.statusCode) {
        409 => ClaimLinkRefusal.alreadyHasAccount,
        429 => ClaimLinkRefusal.tooMany,
        _ => ClaimLinkRefusal.failed,
      });
    }
  }
}

final counterCustomerRepositoryProvider = Provider<CounterCustomerRepository>((ref) {
  return CounterCustomerRepository(ref.read(identityApiProvider));
});
