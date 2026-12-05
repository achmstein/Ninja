import 'dart:math' as math;
import 'dart:async';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/motion/motion.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../l10n/app_localizations.dart';
import '../../orders/providers/order_providers.dart';
import '../application/checkout_flow.dart';
import '../../delivery/providers/delivery_providers.dart';
import '../../delivery/widgets/delivery_choice.dart';
import '../../pay/pay_ahead.dart';
import 'tray_motion.dart';

/// An item's photo filling its box, or a quiet fill where there is none
class ItemPhoto extends StatelessWidget {
  final String? url;

  const ItemPhoto({super.key, this.url});

  @override
  Widget build(BuildContext context) {
    final muted = context.theme.colors.foreground.withValues(alpha: 0.12);
    final blank = ColoredBox(
      color: muted,
      child: Icon(LucideIcons.utensils, size: 16, color: context.theme.colors.foreground.withValues(alpha: 0.5)),
    );
    if (url == null) return blank;
    return CachedNetworkImage(
      imageUrl: url!,
      fit: BoxFit.cover,
      placeholder: (_, _) => ColoredBox(color: muted),
      errorWidget: (_, _, _) => blank,
    );
  }
}

/// The dock's way to the order, where the thumb is. Shut, it opens the order
/// to look over; open, the same button places it, so nothing is sent unseen.
class OrderButton extends ConsumerWidget {
  final TrayMotion motion;

  const OrderButton({super.key, required this.motion});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final busy = ref.watch(checkoutProvider.select((s) => s.isLoading));
    // A delivery waits for its address, the branch's yes and the minimum: the open tray says which
    final held = ref.watch(deliveryStateProvider.select((d) => d.active && !d.ready));
    // Paid ahead: the button goes on to paying
    final online = ref.watch(payAheadProvider.select((p) => p.online));
    return ListenableBuilder(
      listenable: motion,
      builder: (context, _) {
        final open = motion.expanded;
        // Said once the order is open, in place of Place order; shut, the button only opens it
        final state = busy
            ? 'busy'
            : open
            ? 'place'
            : 'order';
        final ink = c.primaryForeground;
        final label = context.localeText(theme.typography.body.copyWith(color: ink, fontWeight: FontWeight.w700));
        return _Nudged(
          child: Pressable(
            // Held (a delivery short of its minimum, out of range, with no address): the button still takes a
            // press, and the press brings what is missing into sight, said once under the address
            onTap: busy
                ? null
                : open && held
                ? showDeliveryNote
                : open
                ? () async {
                    unawaited(HapticFeedback.mediumImpact());
                    final placed = await placeTrayOrder(context, ref);
                    if (placed) motion.setExpanded(false);
                  }
                : () => motion.setExpanded(true),
            child: AnimatedSize(
              duration: Motion.base,
              curve: Motion.enter,
              child: AnimatedOpacity(
                duration: Motion.base,
                opacity: open && held ? 0.45 : 1,
                child: Container(
                  height: 48,
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  alignment: Alignment.center,
                  decoration: ShapeDecoration(color: c.primary, shape: const StadiumBorder(), shadows: Ninja.ctaShadow),
                  child: BlurSwap(
                    alignment: Alignment.center,
                    child: Row(
                      key: ValueKey(state),
                      mainAxisSize: MainAxisSize.min,
                      children: switch (state) {
                        'busy' => [
                          SizedBox.square(dimension: 16, child: CircularProgressIndicator(strokeWidth: 2, color: ink)),
                          const SizedBox(width: 8),
                          Text(l10n.ninjaSending, style: label),
                        ],
                        'place' => [
                          Icon(online ? LucideIcons.creditCard : LucideIcons.check, size: 16, color: ink),
                          const SizedBox(width: 8),
                          Text(online ? l10n.payAheadPlace : l10n.placeOrder, style: label),
                        ],
                        _ => [Text(l10n.ninjaOrder, style: label)],
                      },
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

/// The order button shaken once when [orderNudge] asks, after the sheet that asked has gone, with a light
/// buzz; under reduce motion it only grows a little
class _Nudged extends StatefulWidget {
  final Widget child;

  const _Nudged({required this.child});

  @override
  State<_Nudged> createState() => _NudgedState();
}

class _NudgedState extends State<_Nudged> with SingleTickerProviderStateMixin {
  late final _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 600));
  Timer? _wait;

  @override
  void initState() {
    super.initState();
    orderNudge.addListener(_nudge);
  }

  @override
  void dispose() {
    orderNudge.removeListener(_nudge);
    _wait?.cancel();
    _shake.dispose();
    super.dispose();
  }

  void _nudge() {
    _wait?.cancel();
    _wait = Timer(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      unawaited(HapticFeedback.lightImpact());
      _shake.forward(from: 0);
    });
  }

  @override
  Widget build(BuildContext context) {
    final calm = MediaQuery.disableAnimationsOf(context);
    return AnimatedBuilder(
      animation: _shake,
      child: widget.child,
      builder: (context, child) {
        final t = _shake.value;
        if (t == 0 || t == 1) return child!;
        // A swell that settles, and side to side three times, dying away
        final swell = 1 + 0.06 * math.sin(t * math.pi);
        if (calm) return Transform.scale(scale: swell, child: child);
        final dx = 9 * math.sin(t * math.pi * 6) * (1 - t);
        return Transform.translate(
          offset: Offset(dx, 0),
          child: Transform.scale(scale: swell, child: child),
        );
      },
    );
  }
}
