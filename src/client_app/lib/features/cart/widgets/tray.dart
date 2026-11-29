import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/motion/motion.dart';
import '../../../core/providers/branch_provider.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../core/utils/money.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/shell/dock_bill.dart' show orderStageWord;
import '../services/cart_service.dart';
import '../services/checkout_flow.dart';
import '../services/promo_service.dart';
import '../../delivery/providers/delivery_providers.dart';
import '../../pay/pay_ahead.dart';
import 'tray_flights.dart';
import 'tray_hint.dart';
import 'tray_model.dart';
import 'tray_seats.dart';
import 'tray_motion.dart';
import 'tray_parts.dart';

export 'tray_motion.dart';
export 'tray_parts.dart';
export 'tray_sheet.dart';

/// The tray's row of the dock: the items' photos, how many, the total that
/// rolls, and the way to the order where the thumb is. Dragged up or tapped
/// it opens the order; the button beside it opens it too, and in the open
/// order the same button places it. The first item to land lets the order
/// peek out once, with a word on dragging it up ([trayHint]).
class TrayRow extends ConsumerStatefulWidget {
  final TrayMotion motion;
  final double height;

  const TrayRow({super.key, required this.motion, required this.height});

  @override
  ConsumerState<TrayRow> createState() => _TrayRowState();
}

class _TrayRowState extends ConsumerState<TrayRow> {
  TrayMotion get motion => widget.motion;

  @override
  void initState() {
    super.initState();
    trayHint.addListener(_hinted);
    motion.addListener(_moved);
  }

  @override
  void didUpdateWidget(TrayRow old) {
    super.didUpdateWidget(old);
    if (old.motion == motion) return;
    old.motion.removeListener(_moved);
    motion.addListener(_moved);
  }

  @override
  void dispose() {
    trayHint.removeListener(_hinted);
    motion.removeListener(_moved);
    super.dispose();
  }

  /// The cue came up: the order peeks out of the dock with it, unless it is open, empty, or motion is unwelcome
  void _hinted() {
    if (!trayHint.showing || !mounted) return;
    if (reduceMotion(context) || motion.expanded || ref.read(cartProvider).isEmpty) return;
    motion.peek();
  }

  /// Opening the order, shown the cue or not, is the end of it
  void _moved() {
    if (motion.expanded && trayHint.pending) trayHint.done();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final money = ref.watch(moneyProvider);
    final cart = ref.watch(cartProvider);
    final summary = traySummary(cart.items);
    final saved = savedOnTray(ref);
    // What the customer pays, the delivery fee on top once the branch has quoted it
    final beforeFee = (summary.total - saved).clamp(0.0, double.infinity) + ref.watch(deliveryStateProvider.select((d) => d.fee));
    // Paid ahead online, the fee the customer carries on top
    final total = beforeFee + ref.watch(payAheadProvider).feeFor(beforeFee);
    final canOrder = ref.watch(branchProvider).selectedBranch?.isOrderingEnabled ?? true;
    final reduced = reduceMotion(context);
    // The photos fly to their rows as the order opens: they leave the dock at once, and come back as it shuts
    final seats = !reduced && traySeats.flies;
    final height = widget.height;

    return SizedBox(
      key: trayHint.anchor,
      height: height,
      child: Padding(
        padding: const EdgeInsetsDirectional.only(start: 24, end: 12),
        child: Row(
          children: [
            Expanded(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: motion.toggle,
                onVerticalDragStart: (_) => motion.dragStart(),
                onVerticalDragUpdate: (d) => motion.dragUpdate(d.delta.dy),
                onVerticalDragEnd: (d) => motion.dragEnd(d.primaryVelocity ?? 0, reduced: reduced),
                child: Semantics(
                  button: true,
                  label: l10n.ninjaYourOrder,
                  child: AnimatedBuilder(
                    animation: motion,
                    builder: (context, _) {
                      final open = reduced ? (motion.expanded ? 1.0 : 0.0) : motion.value;
                      return Row(
                        children: [
                          // Open, the dock is just the total: the photos' place closes up
                          ClipRect(
                            child: Align(
                              alignment: AlignmentDirectional.centerStart,
                              widthFactor: 1 - open,
                              child: Opacity(
                                opacity: seats ? (open <= 0.001 ? 1 : 0) : (1 - open * 2).clamp(0.0, 1.0),
                                child: Padding(
                                  padding: const EdgeInsetsDirectional.only(end: 12),
                                  // Where an item's photo lands, nudged as each does; a first item lands on its empty place
                                  child: KeyedSubtree(
                                    key: trayFlights.target,
                                    child: TrayBump(child: summary.thumbs.isEmpty ? const SizedBox.square(dimension: 44) : _Thumbs(summary: summary)),
                                  ),
                                ),
                              ),
                            ),
                          ),
                          Expanded(
                            // A first item still on its way: the empty order says what it is for
                            child: summary.count == 0
                                ? Text(
                                    l10n.ninjaEmptyTray,
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                    style: context.localeText(theme.typography.caption.copyWith(color: c.foreground.withValues(alpha: 0.7))),
                                  )
                                : Column(
                                    mainAxisSize: MainAxisSize.min,
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      ClipRect(
                                        child: Align(
                                          alignment: AlignmentDirectional.topStart,
                                          heightFactor: 1 - open,
                                          child: Opacity(
                                            opacity: (1 - open * 2.5).clamp(0.0, 1.0),
                                            // The order already sent is said here while the tray holds another not yet
                                            // sent: this row covers the dock's, so it went out of sight (client_web's
                                            // OrderOnItsWay)
                                            child: Consumer(
                                              builder: (context, ref, _) {
                                                final sent = ref.watch(liveOrderProvider);
                                                final word = sent == null || sent.stage == OrderStage.awaitingPayment
                                                    ? null
                                                    : orderStageWord(l10n, sent.stage);
                                                return Text(
                                              [
                                                l10n.trayItemCount(summary.count),
                                                if (word != null) sent?.orderId == null ? word : '$word #\u200f${sent!.orderId}',
                                              ].join(' · '),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: context.localeText(theme.typography.caption.copyWith(color: c.foreground.withValues(alpha: 0.7))),
                                                );
                                              },
                                            ),
                                          ),
                                        ),
                                      ),
                                      Transform.scale(
                                        scale: 1 + 0.3 * open,
                                        alignment: Directionality.of(context) == TextDirection.rtl ? Alignment.centerRight : Alignment.centerLeft,
                                        child: RollingNumber(
                                          money(total),
                                          value: total,
                                          style: context.localeText(theme.typography.name.copyWith(fontWeight: FontWeight.w700, color: c.foreground)),
                                        ),
                                      ),
                                      // What the code and the points take off, under the total they took it from
                                      AnimatedSize(
                                        duration: Motion.base,
                                        curve: Motion.enter,
                                        child: saved > 0
                                            ? Text(
                                                '−${money(saved)}',
                                                style: context.localeText(
                                                  theme.typography.micro.copyWith(
                                                    color: NinjaColors.success,
                                                    fontWeight: FontWeight.w600,
                                                    fontFeatures: NinjaTypography.tabular,
                                                  ),
                                                ),
                                              )
                                            : const SizedBox(width: double.infinity),
                                      ),
                                    ],
                                  ),
                          ),
                        ],
                      );
                    },
                  ),
                ),
              ),
            ),
            if (canOrder && summary.count > 0) OrderButton(motion: motion),
          ],
        ),
      ),
    );
  }
}

/// What the code and the points take off the order
double savedOnTray(WidgetRef ref) {
  final promo = ref.watch(promoProvider);
  final points = ref.watch(loyaltyRedemptionProvider).serverDiscount ?? 0;
  return (promo.applied ? promo.discount : 0) + points;
}

class _Thumbs extends StatelessWidget {
  final TraySummary summary;

  const _Thumbs({required this.summary});

  @override
  Widget build(BuildContext context) {
    final c = context.theme.colors;
    // The newest at the front: drawn last, at the start
    final thumbs = summary.thumbs;
    const size = 44.0, overlap = 12.0;
    final width = size + (thumbs.length - 1) * (size - overlap);
    return SizedBox(
      width: width + (summary.more > 0 ? 6 : 0),
      height: size,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          for (var i = thumbs.length - 1; i >= 0; i--)
            PositionedDirectional(
              start: i * (size - overlap),
              // The ring, then the photo clipped to the circle inside it: clipped to the
              // outer circle, the photo's square corners would cover the ring
              child: TraySeat(
                kind: SeatKind.dock,
                item: thumbs[i],
                index: i,
                child: Container(
                  width: size,
                  height: size,
                  padding: const EdgeInsets.all(2),
                  decoration: BoxDecoration(shape: BoxShape.circle, color: c.background),
                  child: ClipOval(
                    child: ColoredBox(
                      color: c.foreground.withValues(alpha: 0.15),
                      child: SizedBox.expand(child: ItemPhoto(url: thumbs[i].pictureUri)),
                    ),
                  ),
                ),
              ),
            ),
          if (summary.more > 0)
            PositionedDirectional(
              end: -2,
              bottom: -4,
              child: Container(
                constraints: const BoxConstraints(minWidth: 20),
                height: 20,
                padding: const EdgeInsets.symmetric(horizontal: 4),
                alignment: Alignment.center,
                decoration: ShapeDecoration(
                  color: context.theme.colors.primary,
                  shape: StadiumBorder(side: BorderSide(color: c.background, width: 2)),
                ),
                child: Text(
                  '+${summary.more}',
                  style: context.theme.typography.micro.copyWith(color: context.theme.colors.primaryForeground, fontWeight: FontWeight.w700),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
