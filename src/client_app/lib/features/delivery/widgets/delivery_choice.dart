import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/brand/brand_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/motion/motion.dart';
import '../../../core/providers/branch_provider.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../core/utils/money.dart';
import '../../../core/widgets/app_text.dart';
import '../../places/widgets/branch_switcher.dart';
import '../../../l10n/app_localizations.dart';
import '../models/delivery.dart';
import '../providers/delivery_providers.dart';
import 'address_sheet.dart';
import '../../places/providers/at_branch_provider.dart';
import '../../places/application/branch_switch.dart';

/// In the open order, where the business delivers and the customer is not at
/// a table: collect it or have it brought (client_web's delivery-choice.tsx).
/// Collected, from which branch, a tap from another. Brought, the address is
/// a tap away; it picks the branch (the order moves there by itself), and
/// under it what that branch says about it: the fee (with the named area the
/// address is in and about how long it takes there, when the branch says),
/// how much more the items must come to, that no branch goes that far, or
/// that it is not delivering to that area right now.
/// The lines under the address that say what stands in the way of the
/// delivery (short of the minimum, out of range, no address yet)
final deliveryNoteKey = GlobalKey(debugLabel: 'delivery-note');

/// Brings those lines into sight, however long the order is: called when the
/// order button is pressed while the order cannot be sent
void showDeliveryNote() {
  final note = deliveryNoteKey.currentContext;
  if (note == null) return;
  Scrollable.ensureVisible(note, alignment: 0.5, duration: Motion.base, curve: Motion.enter);
}

class DeliveryChoiceView extends ConsumerWidget {
  const DeliveryChoiceView({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final c = theme.colors;
    final l10n = AppLocalizations.of(context)!;
    final money = ref.watch(moneyProvider);
    final delivery = ref.watch(deliveryStateProvider);
    if (!delivery.offered) return const SizedBox.shrink();
    final cloudKitchen = ref.watch(brandProvider).isCloudKitchen;
    final ink = c.foreground;
    final soft = ink.withValues(alpha: 0.08);
    final note = context.localeText(theme.typography.caption.copyWith(color: ink.withValues(alpha: 0.75)));
    final warn = note.copyWith(color: NinjaColors.warning, fontWeight: FontWeight.w600);
    final address = delivery.address;
    final area = delivery.zoneName?.localized(context) ?? '';
    final off = delivery.problem == DeliveryProblem.areaOff;
    // The area and about how long it takes, whichever the branch said: "Maadi Degla · about 45 min"
    final areaLine = [
      if (area.isNotEmpty) area,
      if (delivery.etaMinutes != null) l10n.deliveryAboutMinutes(delivery.etaMinutes!),
    ].join(' · ');

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Collect it or have it brought: two halves of one pill, the chosen one lit
        Semantics(
          label: l10n.deliveryModeLabel,
          child: Container(
            height: 48,
            padding: const EdgeInsets.all(4),
            decoration: ShapeDecoration(color: soft, shape: const StadiumBorder()),
            child: Row(
              children: [
                for (final deliver in const [false, true])
                  Expanded(
                    child: Semantics(
                      selected: delivery.active == deliver,
                      button: true,
                      child: Pressable(
                        onTap: () => ref.read(deliveryChoiceProvider.notifier).setWanted(deliver),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 220),
                          curve: Curves.easeOutCubic,
                          alignment: Alignment.center,
                          decoration: ShapeDecoration(color: delivery.active == deliver ? c.background : Colors.transparent, shape: const StadiumBorder()),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                deliver ? LucideIcons.bike : (cloudKitchen ? LucideIcons.shoppingBag : LucideIcons.store),
                                size: 16,
                                color: delivery.active == deliver ? c.foreground : ink.withValues(alpha: 0.7),
                              ),
                              const SizedBox(width: 8),
                              AppText(
                                deliver ? l10n.deliveryDeliver : l10n.deliveryPickup,
                                style: context.localeText(theme.typography.note.copyWith(
                                  fontWeight: FontWeight.w600,
                                  color: delivery.active == deliver ? c.foreground : ink.withValues(alpha: 0.7),
                                )),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
        if (!delivery.active) ...[
          const SizedBox(height: 8),
          const PickupFrom(),
        ],
        if (delivery.active) ...[
          const SizedBox(height: 8),
          // Where it goes: a tap picks another or adds one
          Pressable(
            onTap: () => showAddressSheet(context),
            child: Container(
              constraints: const BoxConstraints(minHeight: 56),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(color: soft, borderRadius: BorderRadius.circular(theme.radius + 8)),
              child: Row(
                children: [
                  Icon(LucideIcons.mapPin, size: 20, color: ink),
                  const SizedBox(width: 12),
                  Expanded(
                    child: address == null
                        ? AppText(l10n.deliveryAddAddress, style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w600, color: ink)))
                        : Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              AppText(
                                addressRowOf(context, address).title,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w600, color: ink)),
                              ),
                              // Only when there is more to say than the line above already does
                              if (addressRowOf(context, address).line.isNotEmpty)
                                AppText(addressRowOf(context, address).line, maxLines: 1, overflow: TextOverflow.ellipsis, style: note),
                            ],
                          ),
                  ),
                  Icon(Directionality.of(context) == TextDirection.rtl ? LucideIcons.chevronLeft : LucideIcons.chevronRight, size: 16, color: ink.withValues(alpha: 0.6)),
                ],
              ),
            ),
          ),
          const SizedBox(height: 6),
          Padding(
            // What stands in the way of the delivery is said here; the held order button brings it into sight
            key: deliveryNoteKey,
            padding: const EdgeInsets.symmetric(horizontal: 4),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (delivery.problem == DeliveryProblem.checking)
                  Row(
                    children: [
                      SizedBox.square(dimension: 12, child: CircularProgressIndicator(strokeWidth: 1.5, color: ink.withValues(alpha: 0.7))),
                      const SizedBox(width: 8),
                      AppText(l10n.deliveryChecking, style: note),
                    ],
                  ),
                if (delivery.problem == DeliveryProblem.quoteFailed)
                  Row(
                    children: [
                      Flexible(child: AppText(l10n.deliveryQuoteFailed, style: warn)),
                      const SizedBox(width: 12),
                      Pressable(
                        onTap: () => ref.invalidate(deliveryQuoteProvider),
                        child: SizedBox(
                          height: 40,
                          child: Center(
                            child: AppText(l10n.deliveryRetry, style: warn.copyWith(decoration: TextDecoration.underline, color: ink)),
                          ),
                        ),
                      ),
                    ],
                  ),
                if (delivery.problem == DeliveryProblem.range) _OutOfRange(delivery: delivery),
                if (off) AppText(area.isNotEmpty ? l10n.deliveryAreaOff(area) : l10n.problemAreaOff, style: warn),
                if (delivery.quoted && delivery.inRange && !off) ...[
                  Row(
                    children: [
                      Expanded(child: AppText(l10n.deliveryFee, style: note)),
                      AppText(
                        delivery.fee > 0 ? money(delivery.fee) : l10n.deliveryFree,
                        style: note.copyWith(fontWeight: FontWeight.w600, fontFeatures: NinjaTypography.tabular),
                      ),
                    ],
                  ),
                  if (areaLine.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: AppText(areaLine, maxLines: 1, overflow: TextOverflow.ellipsis, style: note),
                    ),
                ],
                if (delivery.problem == DeliveryProblem.minimum) AppText(l10n.deliveryAddMore(money(delivery.short)), style: warn),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

/// The address is not this branch's. No branch goes that far: said so.
/// Another does, but the customer is at this one (a bill, a hold, a clock),
/// so the order did not move by itself: that branch, a tap away
class _OutOfRange extends ConsumerWidget {
  final DeliveryState delivery;

  const _OutOfRange({required this.delivery});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final state = ref.watch(branchProvider);
    final branch = state.selectedBranch;
    final warn = context.localeText(theme.typography.caption.copyWith(color: NinjaColors.warning, fontWeight: FontWeight.w600));
    if (!delivery.reached) return AppText(l10n.deliveryNoBranchReaches, style: warn);
    final other = delivery.servedBy;
    final otherBranch = other == null ? null : state.branches.where((b) => b.id == other.branchId).firstOrNull;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AppText(l10n.deliveryOutOfRange(branch?.name.localized(context) ?? ''), style: warn),
        if (other != null && otherBranch != null)
          Pressable(
            onTap: () => requestBranchSwitch(context, ref, other.branchId),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: AppText(
                l10n.deliveryTryBranch(otherBranch.name.localized(context), distanceText(context, other.meters)),
                style: warn.copyWith(color: theme.colors.foreground, decoration: TextDecoration.underline),
              ),
            ),
          ),
      ],
    );
  }
}

/// Collected: from which branch, said before the order goes, with how far
/// it is when the phone already gives the position (never asked for here)
/// and the branch a tap away to change, unless the customer is at this one.
/// In the delivery choice, and on its own in the order of a business that
/// does not deliver but has more than one branch to collect from
class PickupFrom extends ConsumerWidget {
  const PickupFrom({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final state = ref.watch(branchProvider);
    final branch = state.selectedBranch;
    if (branch == null) return const SizedBox.shrink();
    final ink = theme.colors.foreground;
    final here = ref.watch(locationProvider).here;
    final meters = here != null && branch.point != null ? distanceMeters(here, branch.point!) : null;
    final canChange = state.branches.length > 1 && !ref.watch(atBranchProvider);
    final cloudKitchen = ref.watch(brandProvider).isCloudKitchen;
    final address = branch.address?.localized(context);
    final under = [if (meters != null) distanceText(context, meters), if (address != null && address.isNotEmpty) address].join(' · ');

    final box = Container(
      constraints: const BoxConstraints(minHeight: 56),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(color: ink.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(theme.radius + 8)),
      child: Row(
        children: [
          Icon(cloudKitchen ? LucideIcons.shoppingBag : LucideIcons.store, size: 20, color: ink),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AppText(
                  l10n.pickupFrom(branch.name.localized(context)),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w600, color: ink)),
                ),
                if (under.isNotEmpty)
                  AppText(
                    under,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: context.localeText(theme.typography.caption.copyWith(color: ink.withValues(alpha: 0.75))),
                  ),
              ],
            ),
          ),
          if (canChange) Icon(Directionality.of(context) == TextDirection.rtl ? LucideIcons.chevronLeft : LucideIcons.chevronRight, size: 16, color: ink.withValues(alpha: 0.6)),
        ],
      ),
    );
    return canChange ? Pressable(onTap: () => showBranchSheet(context), child: box) : box;
  }
}
