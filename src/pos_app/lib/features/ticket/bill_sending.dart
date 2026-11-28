import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/sending/sending.dart';
import 'application/bill_landing.dart';

/// Lines charged onto a bill that the server has not confirmed yet
/// (core/sending), as the bill screen keeps them: shown faded under the
/// bill's own and in its total, holding the payment until they are in, and
/// brought into view as they arrive at its end ([sendingKey]) so the cashier
/// sees them breathe and land without scrolling. Bringing them home is
/// [billLandingProvider]'s, kept alive while the screen is.
mixin BillSending<T extends ConsumerStatefulWidget> on ConsumerState<T> {
  /// The bill whose sends these are
  int get billId;

  final sendingKey = GlobalKey();
  int _shownSends = 0;

  /// Keep the bill's sends landing while this screen is up; from initState
  void followSending() => ref.listenManual(billLandingProvider(billId), (_, _) {});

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

}
