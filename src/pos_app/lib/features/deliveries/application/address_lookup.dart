import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/address_search_repository.dart';

/// Typing an address on a phone order: suggestions as the cashier types, then the place picked.
/// One session spans the typing and the pick, as the maps provider bills them.
class AddressLookup {
  AddressLookup(this._ref);

  final Ref _ref;

  Future<List<PlaceSuggestion>> suggest(String query, {required String session, required String language}) =>
      _ref.read(addressSearchRepositoryProvider).suggest(query, session: session, language: language);

  Future<PickedPlace?> pick(PlaceSuggestion suggestion, {required String session, required String language}) =>
      _ref.read(addressSearchRepositoryProvider).pick(suggestion, session: session, language: language);
}

final addressLookupProvider = Provider<AddressLookup>(AddressLookup.new);
