import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/service_request_repository.dart';

/// Calling a waiter, a bill or the like back: the request is taken off the customer's list once
/// the server has cancelled it
class ServiceRequestCommands {
  ServiceRequestCommands(this._ref);

  final Ref _ref;

  Future<void> cancel(int id) async {
    await _ref.read(serviceRequestRepositoryProvider).cancel(id);
    _ref.read(myRequestsProvider.notifier).remove(id);
  }
}

final serviceRequestCommandsProvider = Provider<ServiceRequestCommands>(ServiceRequestCommands.new);
