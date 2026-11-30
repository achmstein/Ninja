import 'tray.dart' show savedOnTray;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/brand/brand_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/providers/branch_provider.dart';
import '../../places/providers/current_place_provider.dart';
import '../../../core/providers/locale_provider.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../core/utils/money.dart';
import '../../../l10n/app_localizations.dart';
import '../models/cart_item.dart';
import '../application/cart_service.dart';
import '../application/promo_service.dart';
import '../../delivery/providers/delivery_providers.dart';
import '../../delivery/widgets/delivery_choice.dart';
import 'cart_nudge.dart';
import '../../pay/widgets/pay_choice.dart';
import 'tray_extras.dart';
import 'tray_model.dart';
import 'tray_seats.dart';
import 'tray_motion.dart';
import 'tray_parts.dart';
import '../../places/models/place.dart' show PlaceKindIcon;

/// The order, open: its lines, the one suggestion, the note, the code and
/// the points, and where it goes. Set in the slab's inks.
class TraySheet extends ConsumerWidget {
  const TraySheet({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final cart = ref.watch(cartProvider);
    final canOrder = ref.watch(branchProvider).selectedBranch?.isOrderingEnabled ?? true;
    final destination = ref.watch(orderDestinationProvider);

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(padding: const EdgeInsets.fromLTRB(20, 0, 20, 8), child: BrandHeadingText(l10n.ninjaYourOrder)),
        Flexible(
          child: SingleChildScrollView(
            // Its edges say which rows the open order shows, and so which circles fly to them
            key: traySeats.list,
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (final (i, item) in cart.items.indexed) _SwipeLine(key: ObjectKey(item), item: item, index: i),
                // What goes well with what is in it: one suggestion, waved away or added in a tap
                if (canOrder) const CartNudge(),
                const SizedBox(height: 12),
                const Padding(padding: EdgeInsets.symmetric(horizontal: 8), child: TrayExtras()),
                // Where the order goes, or why it cannot go now
                if (!canOrder)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(8, 12, 8, 0),
                    child: Row(
                      children: [
                        Icon(LucideIcons.circlePause, size: 16, color: NinjaColors.warning),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            l10n.orderingUnavailable,
                            style: context.localeText(theme.typography.note.copyWith(color: c.foreground.withValues(alpha: 0.8))),
                          ),
                        ),
                      ],
                    ),
                  )
                // Not at a table: collect it or have it brought, where the branch delivers
                else if (destination == null && ref.watch(deliveryStateProvider.select((d) => d.offered)))
                  const Padding(padding: EdgeInsets.fromLTRB(8, 12, 8, 0), child: DeliveryChoiceView())
                // Not at a table, no delivery: collected at the counter, and with more than one branch,
                // which one it is collected from, a tap from choosing another, as booking says which branch its places are at
                else if (destination == null) ...[
                  if (ref.watch(branchProvider.select((b) => b.branches.length)) > 1)
                    const Padding(padding: EdgeInsets.fromLTRB(8, 12, 8, 0), child: PickupFrom()),
                  const Padding(padding: EdgeInsets.fromLTRB(8, 12, 8, 0), child: _CollectAtCounter()),
                ]
                else
                  Padding(
                    padding: const EdgeInsets.fromLTRB(8, 12, 8, 0),
                    child: Row(
                      children: [
                        Icon(destination.placeKind.icon, size: 16, color: c.foreground.withValues(alpha: 0.7)),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            destination.name.localized(context),
                            style: context.localeText(theme.typography.note.copyWith(color: c.foreground.withValues(alpha: 0.7))),
                          ),
                        ),
                      ],
                    ),
                  ),
                // Not at a table: pay online now, or in cash, where the business takes payment ahead
                if (canOrder && destination == null)
                  Padding(padding: const EdgeInsets.fromLTRB(8, 12, 8, 0), child: PayChoiceView(total: _orderTotal(ref))),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

/// No table and nothing brought: the order is collected at the counter. A cloud
/// kitchen has no tables to speak of, so it only says where to collect it.
class _CollectAtCounter extends ConsumerWidget {
  const _CollectAtCounter();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final ink = theme.colors.foreground.withValues(alpha: 0.7);
    final cloudKitchen = ref.watch(brandProvider.select((b) => b.isCloudKitchen));
    return Row(
      children: [
        Icon(LucideIcons.shoppingBag, size: 16, color: ink),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            cloudKitchen ? l10n.orderToCollect : l10n.guestOrderToCollect,
            style: context.localeText(theme.typography.note.copyWith(color: ink)),
          ),
        ),
      ],
    );
  }
}

/// What the order comes to before any online fee: the items less what the code and points take off, the delivery fee on
double _orderTotal(WidgetRef ref) =>
    (traySummary(ref.watch(cartProvider).items).total - savedOnTray(ref)).clamp(0.0, double.infinity) + ref.watch(deliveryStateProvider.select((d) => d.fee));

/// A heading set as the style sets headings, the size of a sheet's title
class BrandHeadingText extends StatelessWidget {
  final String text;

  const BrandHeadingText(this.text, {super.key});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final size = theme.typography.headline.fontSize ?? 20;
    return Text(
      text,
      style: context.localeText(theme.typography.headline.copyWith(fontWeight: FontWeight.w800, letterSpacing: -0.02 * size, color: theme.colors.foreground)),
    );
  }
}

/// One line of the order: swipe it either way to take it off, or step it up
/// and down. Gone with a flick is easy to regret: the island puts it back.
class _SwipeLine extends ConsumerWidget {
  final CartItem item;
  final int index;

  const _SwipeLine({super.key, required this.item, required this.index});

  void _removed(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final name = item.productName.getText(ref.read(localeProvider));
    // The cart itself, held now: by the time Undo is tapped this line is gone and its ref with it
    final cart = ref.read(cartProvider.notifier);
    cart.removeItem(index);
    showIsland(
      title: Text(l10n.ninjaRemoved(name)),
      icon: const Icon(LucideIcons.trash2),
      actionLabel: l10n.ninjaUndo,
      onAction: () => cart.addItem(item),
      duration: const Duration(seconds: 5),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final locale = ref.watch(localeProvider);
    final money = ref.watch(moneyProvider);
    final options = item.selectedCustomizations.map((s) => s.optionName.getText(locale)).join('، ');
    final bin = Icon(LucideIcons.trash2, size: 20, color: c.destructiveForeground);

    return Padding(
      padding: const EdgeInsets.only(bottom: 2),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: Dismissible(
          key: ObjectKey(item),
          dismissThresholds: const {DismissDirection.horizontal: swipeRemoveShare},
          resizeDuration: const Duration(milliseconds: 240),
          background: Container(
            color: c.destructive,
            padding: const EdgeInsets.symmetric(horizontal: 20),
            alignment: AlignmentDirectional.centerStart,
            child: bin,
          ),
          secondaryBackground: Container(
            color: c.destructive,
            padding: const EdgeInsets.symmetric(horizontal: 20),
            alignment: AlignmentDirectional.centerEnd,
            child: bin,
          ),
          onDismissed: (_) => _removed(context, ref),
          child: ColoredBox(
            color: c.background,
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
              child: Row(
                children: [
                  // Where its circle from the dock lands as the order opens
                  TraySeat(
                    kind: SeatKind.row,
                    item: item,
                    index: index,
                    child: ClipOval(
                      child: Container(
                        width: 48,
                        height: 48,
                        color: c.foreground.withValues(alpha: 0.10),
                        child: ItemPhoto(url: item.pictureUri),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.productName.getText(locale),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w600, color: c.foreground)),
                        ),
                        if (options.isNotEmpty)
                          Text(
                            options,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: context.localeText(theme.typography.caption.copyWith(color: c.foreground.withValues(alpha: 0.6))),
                          ),
                        if (item.specialInstructions != null)
                          Text(
                            '"${item.specialInstructions}"',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: context.localeText(
                              theme.typography.caption.copyWith(fontStyle: FontStyle.italic, color: c.foreground.withValues(alpha: 0.6)),
                            ),
                          ),
                        Text(
                          money(item.totalPrice),
                          style: context.localeText(
                            theme.typography.note.copyWith(fontWeight: FontWeight.w700, color: c.foreground, fontFeatures: NinjaTypography.tabular),
                          ),
                        ),
                      ],
                    ),
                  ),
                  _Step(
                    icon: item.quantity == 1 ? LucideIcons.trash2 : LucideIcons.minus,
                    label: item.quantity == 1 ? l10n.ninjaRemove : l10n.ninjaLess,
                    onTap: () => item.quantity == 1 ? _removed(context, ref) : ref.read(cartProvider.notifier).updateQuantity(index, item.quantity - 1),
                  ),
                  SizedBox(
                    width: 24,
                    child: Text(
                      '${item.quantity}',
                      textAlign: TextAlign.center,
                      style: theme.typography.note.copyWith(fontWeight: FontWeight.w700, color: c.foreground, fontFeatures: NinjaTypography.tabular),
                    ),
                  ),
                  _Step(icon: LucideIcons.plus, label: l10n.ninjaMore, onTap: () => ref.read(cartProvider.notifier).updateQuantity(index, item.quantity + 1)),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Step extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  const _Step({required this.icon, required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final ink = context.theme.colors.foreground;
    return Pressable(
      onTap: onTap,
      scale: 0.9,
      semanticLabel: label,
      child: Container(
        width: 32,
        height: 32,
        decoration: BoxDecoration(color: ink.withValues(alpha: 0.10), shape: BoxShape.circle),
        child: Icon(icon, size: 14, color: ink),
      ),
    );
  }
}

/// Watches the order's lines while the tray is open: an order emptied
/// closes it, and a fresh order puts the old code and points away
void trayKeepsOrder(WidgetRef ref, TrayMotion motion) {
  ref.listen<double>(cartTotalProvider, (_, total) => ref.read(promoProvider.notifier).requote(total));
  ref.listen(cartProvider, (before, cart) {
    if (cart.isEmpty && motion.expanded) motion.setExpanded(false);
  });
}
