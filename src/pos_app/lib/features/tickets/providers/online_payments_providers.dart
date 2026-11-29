import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/config/app_config.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import '../models/online_payment.dart';
import 'tickets_provider.dart';
import '../data/online_payments_repository.dart';

/// The online payments on one bill, wherever the plan includes them, switched
/// on or not: what guests already paid stays on the bill after the owner
/// switches them off. Outside the plan none are asked for (the gateway
/// refuses the module's calls).
/// Re-read on the till's own ticket nudges (SignalR, and the open-bills
/// poll behind it), and every few seconds while one is still paying.
final onlinePaymentsProvider = FutureProvider.autoDispose.family<List<OnlinePaymentView>, int>((ref, ticketId) async {
  if (!ref.watch(brandProvider.select((b) => b.onlinePaymentsInPlan))) return const [];
  ref.watch(selectedBranchIdProvider);
  // A hub event about any bill refreshes the open bills; this one follows
  ref.listen(openTicketsProvider, (_, _) => ref.invalidateSelf());
  final list = await ref.read(onlinePaymentsRepositoryProvider).list(ticketId);
  final timer = Timer(list.anyPending ? onlinePendingPoll : AppConfig.ticketsPoll, ref.invalidateSelf);
  ref.onDispose(timer.cancel);
  return list;
});
