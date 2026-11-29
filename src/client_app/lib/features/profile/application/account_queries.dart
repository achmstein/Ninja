import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/account_repository.dart';
import '../models/account_balance.dart';

/// The customer's account history, for the transactions screen
class AccountQueries {
  AccountQueries(this._ref);

  final Ref _ref;

  Future<List<AccountTransaction>> transactions({int? limit}) =>
      _ref.read(accountRepositoryProvider).getMyTransactions(limit: limit);
}

final accountQueriesProvider = Provider<AccountQueries>(AccountQueries.new);
