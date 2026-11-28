import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/sending/sending.dart';
import '../../tickets/providers/tickets_provider.dart';

/// Lines charged onto a bill that the server has not confirmed yet
/// (core/sending), brought home: once an order's lines are on the bill its
/// faded copy goes and the real ones tick, and while an order the server took
/// is still to show its lines the bill is re-read quickly. Watched by every
/// screen showing the bill (its page, the order screen over it); the timer
/// stops with the last of them.
final billLandingProvider = NotifierProvider.autoDispose.family<BillLanding, void, int>(BillLanding.new);

class BillLanding extends Notifier<void> {
  BillLanding(this.ticketId);

  final int ticketId;
  Timer? _poll;

  @override
  void build() {
    ref.onDispose(() => _poll?.cancel());
    ref.listen(ticketProvider(ticketId), (_, _) => _land());
    ref.listen(sendingProvider, (_, _) {
      _land();
      _syncPoll();
    }, fireImmediately: true);
  }

  List<Sending> _sends() => ref.read(sendingProvider).where((s) => s.ticketId == ticketId).toList();

  void _land() {
    final ticket = ref.read(ticketProvider(ticketId)).value;
    if (ticket == null) return;
    final orderIds = {for (final line in ticket.lines) ?line.orderId};
    for (final send in _sends()) {
      final orderId = send.orderId;
      if (send.status == SendStatus.placed && orderId != null && orderIds.contains(orderId)) {
        unawaited(ref.read(sendingProvider.notifier).land(send.requestId, orderId));
      }
    }
  }

  void _syncPoll() {
    if (!_sends().any((s) => s.status == SendStatus.placed)) {
      _poll?.cancel();
      _poll = null;
    } else {
      _poll ??= Timer.periodic(const Duration(milliseconds: 700), (_) => ref.invalidate(ticketProvider(ticketId)));
    }
  }
}
