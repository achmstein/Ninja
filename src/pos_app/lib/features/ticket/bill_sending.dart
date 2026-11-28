import 'dart:async';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/sending/sending.dart';
import '../tickets/providers/tickets_provider.dart';

/// Lines charged onto a bill that the server has not confirmed yet
/// (core/sending), as the bill screen keeps them: shown faded under the
/// bill's own and in its total, holding the payment until they are in, and
/// brought into view as they arrive at its end ([sendingKey]) so the cashier
/// sees them breathe and land without scrolling. While an order the server
/// took is still to show its lines, the bill refreshes quickly.
mixin BillSending<T extends ConsumerStatefulWidget> on ConsumerState<T> {
  /// The bill whose sends these are
  int get billId;

  final sendingKey = GlobalKey();
  Timer? _landingPoll;
  int _shownSends = 0;

  /// Start following the sending queue; from initState
  void followSending() {
    ref.listenManual(sendingProvider, (_, _) {
      landArrived();
      _syncLandingPoll();
    }, fireImmediately: true);
  }

  @override
  void dispose() {
    _landingPoll?.cancel();
    super.dispose();
  }

  List<Sending> sendsFor(List<Sending> all) => all.where((s) => s.ticketId == billId).toList();

  /// New sends scroll the bill to its end once they are laid out
  void revealSends(int count) {
    if (count <= _shownSends) {
      _shownSends = count;
      return;
    }
    _shownSends = count;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final target = sendingKey.currentContext;
      if (target == null || !mounted) return;
      Scrollable.ensureVisible(target,
          alignment: 1, duration: const Duration(milliseconds: 350), curve: Curves.easeOutCubic);
    });
  }

  /// An order's lines are on the bill: its faded copy goes, the real ones tick
  void landArrived() {
    final ticket = ref.read(ticketProvider(billId)).value;
    if (ticket == null) return;
    final orderIds = {for (final line in ticket.lines) ?line.orderId};
    for (final send in sendsFor(ref.read(sendingProvider))) {
      final orderId = send.orderId;
      if (send.status == SendStatus.placed && orderId != null && orderIds.contains(orderId)) {
        unawaited(ref.read(sendingProvider.notifier).land(send.requestId, orderId));
      }
    }
  }

  void _syncLandingPoll() {
    final placed = sendsFor(ref.read(sendingProvider)).any((s) => s.status == SendStatus.placed);
    if (!placed) {
      _landingPoll?.cancel();
      _landingPoll = null;
    } else {
      _landingPoll ??= Timer.periodic(const Duration(milliseconds: 700), (_) {
        if (mounted) ref.invalidate(ticketProvider(billId));
      });
    }
  }
}
