import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/address_search_repository.dart';
import '../../../core/services/location_service.dart';
import '../data/delivery_repository.dart';
import '../models/delivery_address.dart';

/// The customer's delivery addresses: suggestions as they type one, the place picked, and removing
/// a saved one (the delivery choice lets go of it first when it was the one picked).
class DeliveryAddresses {
  DeliveryAddresses(this._ref);

  final Ref _ref;

  Future<List<PlaceSuggestion>> suggest(
    String query, {
    required String session,
    required String language,
    LatLng? near,
  }) => _ref.read(addressSearchRepositoryProvider).suggest(query, session: session, language: language, near: near);

  Future<PickedPlace?> pick(PlaceSuggestion suggestion, {required String session, required String language}) =>
      _ref.read(addressSearchRepositoryProvider).pick(suggestion, session: session, language: language);

  /// Adds a new address or updates a saved one; the saved list is read again
  Future<DeliveryAddress> save(DeliveryAddress address) async {
    final repository = _ref.read(deliveryRepositoryProvider);
    final saved = address.id != null ? await repository.update(address) : await repository.add(address);
    await _ref.read(myAddressesProvider.notifier).refresh();
    return saved;
  }

  Future<void> remove(int id) async {
    await _ref.read(deliveryRepositoryProvider).remove(id);
    final choice = _ref.read(deliveryChoiceProvider);
    if (choice.address?.id == id) _ref.read(deliveryChoiceProvider.notifier).setAddress(null);
    await _ref.read(myAddressesProvider.notifier).refresh();
  }
}

final deliveryAddressesProvider = Provider<DeliveryAddresses>(DeliveryAddresses.new);
