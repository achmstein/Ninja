import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../features/bills/data/bills_repository.dart';
import '../../l10n/app_localizations.dart';
import '../../core/theme/theme_provider.dart';
import '../../core/ui/ui.dart';
import '../../features/bills/widgets/open_bills.dart';
import '../../features/cart/widgets/tray_model.dart' show trayOpensAfterDrag;
import '../../features/bills/providers/forming_orders_provider.dart';

/// Rebuilds what it holds once a second: the room's clock in the row
/// The row's pan and tap: a pull up past the tray's distance, or flicked up, opens what the row stands for
class PullUp extends StatefulWidget {
  final VoidCallback onOpen;
  final Widget child;

  const PullUp({super.key, required this.onOpen, required this.child});

  @override
  State<PullUp> createState() => _PullUpState();
}

class _PullUpState extends State<PullUp> {
  double _dragged = 0;

  @override
  Widget build(BuildContext context) => GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: widget.onOpen,
        onVerticalDragStart: (_) => _dragged = 0,
        onVerticalDragUpdate: (d) => _dragged += d.delta.dy,
        onVerticalDragEnd: (d) {
          if (trayOpensAfterDrag(false, _dragged, d.primaryVelocity ?? 0)) widget.onOpen();
        },
        child: widget.child,
      );
}

class EverySecond extends StatefulWidget {
  final WidgetBuilder builder;

  const EverySecond({super.key, required this.builder});

  @override
  State<EverySecond> createState() => _EverySecondState();
}

class _EverySecondState extends State<EverySecond> {
  late final Timer _tick;

  @override
  void initState() {
    super.initState();
    _tick = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _tick.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => widget.builder(context);
}

/// The bills running now on the slab sheet, out of the dock's row
/// (client_web's dock-bill.tsx): titled "Your bill", the bill forming and the
/// open ones, swiped between
Future<void> showDockBills(BuildContext context) => showNinjaSheet<void>(
      context: context,
      builder: (context) {
        final theme = context.theme;
        return Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: Text(
                AppLocalizations.of(context)!.ninjaBillOpen,
                style: context.localeText(theme.typography.headline.copyWith(fontWeight: FontWeight.w800, color: theme.colors.foreground)),
              ),
            ),
            const OpenBills(),
            // Settled at the till while it was open: nothing left to show, so the sheet goes too
            const ClosesWhenNoBill(),
          ],
        );
      },
    );

/// Closes the bills sheet once there is no bill left on it: the till settled
/// the last open one (or it was voided) and no order is forming, so the
/// sheet would stand there with its title alone
class ClosesWhenNoBill extends ConsumerWidget {
  const ClosesWhenNoBill({super.key});

  static bool _anyBill(WidgetRef ref) =>
      (ref.read(myBillsProvider).value?.any((b) => b.isOpen) ?? false) || ref.read(formingOrdersProvider).isNotEmpty;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    void check() {
      if (_anyBill(ref)) return;
      final route = ModalRoute.of(context);
      // Only this sheet, and only while it is the one on top
      if (route != null && route.isCurrent) Navigator.of(context).pop();
    }

    ref.listen(myBillsProvider, (_, _) => WidgetsBinding.instance.addPostFrameCallback((_) {
          if (context.mounted) check();
        }));
    ref.listen(formingOrdersProvider, (_, _) => WidgetsBinding.instance.addPostFrameCallback((_) {
          if (context.mounted) check();
        }));
    return const SizedBox.shrink();
  }
}
