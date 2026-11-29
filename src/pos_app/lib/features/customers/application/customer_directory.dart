import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../catalog/data/catalog_repository.dart';
import '../data/customer_search_repository.dart';

/// The till's questions about customers, for its screens: finding one, adding one at the counter,
/// the link that gives them the app, and how they usually have an item. Each throws as the
/// repository does.
class CustomerDirectory {
  CustomerDirectory(this._ref);

  final Ref _ref;

  Future<List<IdentityUser>> search(String term, {int max = 20}) =>
      _ref.read(customerSearchRepositoryProvider).search(term, max: max);

  /// Whether a phone or name already belongs to a customer, before adding one
  Future<CustomerLookup> lookup({String? phone, String? name}) =>
      _ref.read(counterCustomerRepositoryProvider).lookup(phone: phone, name: name);

  Future<NewCustomerResult> add({required String name, required String phone}) =>
      _ref.read(counterCustomerRepositoryProvider).add(name: name, phone: phone);

  /// The one-time link that lets a counter customer claim their account in the app
  Future<ClaimLink> claimLink(String userId) => _ref.read(counterCustomerRepositoryProvider).claimLink(userId);

  /// The options this customer picked last time for an item, by customization group
  Future<Map<int, List<int>>> itemPreference(String userId, int itemId) =>
      _ref.read(catalogRepositoryProvider).getCustomerItemPreference(userId, itemId);
}

final customerDirectoryProvider = Provider<CustomerDirectory>(CustomerDirectory.new);
