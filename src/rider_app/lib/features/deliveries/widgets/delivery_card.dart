import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import '../../../core/network/api_errors.dart';
import '../../../core/services/launcher.dart';
import 'package:ninja_app_core/brand/brand_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:ninja_app_core/theme/text_styles.dart';
import '../../../core/widgets/rider_sheet.dart';
import '../../../core/widgets/rider_toast.dart';
import '../../../l10n/app_localizations.dart';
import '../models/delivery_order.dart';
import '../providers/deliveries_provider.dart';
import 'fail_reason_dialog.dart';
import 'parts.dart';
import 'pin_quality.dart';

/// One delivery still to do, read top to bottom as the rider needs it:
/// where it stands, the branch to collect it from (for a rider shared by
/// branches), and whose it is; where it goes (the branch's named area
/// when it is in one, the street, the door, the note that finds it); what is in the bag; the cash to collect; then the way
/// there and the phone a tap away, and the one next step in a button a thumb
/// cannot miss: on the way, then delivered. On the way, it can also not be
/// handed over; then the bag goes back to the branch.
class DeliveryCard extends ConsumerStatefulWidget {
  final DeliveryOrder order;
  final String Function(double) money;

  const DeliveryCard({super.key, required this.order, required this.money});

  @override
  ConsumerState<DeliveryCard> createState() => _DeliveryCardState();
}

class _DeliveryCardState extends ConsumerState<DeliveryCard> {
  bool _busy = false;

  Future<void> _open(Uri uri, String Function(AppLocalizations) failed) async {
    final opened = await openExternal(uri);
    if (!opened && mounted) {
      showRiderToast(context, RiderToastType.error, failed(AppLocalizations.of(context)!));
    }
  }

  /// One move, with the button showing it is under way and the reason told if it does not go through
  Future<void> _run(Future<void> Function() move) async {
    final l10n = AppLocalizations.of(context)!;
    setState(() => _busy = true);
    try {
      await move();
    } catch (e) {
      if (mounted) showRiderToast(context, RiderToastType.error, l10n.failedToUpdate, description: describeError(e, l10n));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _next() async {
    final order = widget.order;
    final l10n = AppLocalizations.of(context)!;
    final notifier = ref.read(deliveriesProvider.notifier);

    if (order.isOut) {
      // Handing it over is the step that cannot be taken back: the cash with it
      final yes = await showRiderConfirm(
        context,
        title: l10n.deliveredConfirm(order.customerName ?? l10n.guest, widget.money(order.total)),
        actionLabel: l10n.deliveredConfirmAction,
        cancelLabel: l10n.notYet,
      );
      if (!yes || !mounted) return;
      await _run(() => notifier.markDelivered(order.orderNumber));
    } else {
      await _run(() => notifier.markOut(order.orderNumber));
    }
  }

  Future<void> _couldNotDeliver() async {
    final reason = await showFailReasonDialog(context);
    if (reason == null || !mounted) return;
    await _run(() => ref.read(deliveriesProvider.notifier).markFailed(widget.order.orderNumber, reason.code));
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final order = widget.order;
    final muted = theme.colors.mutedForeground;
    final locale = Localizations.localeOf(context);
    final ready = order.readyAt != null;
    final amber = AppColors.amber(theme.colors.brightness);
    final green = AppColors.emerald(theme.colors.brightness);
    final sky = theme.colors.brightness == Brightness.dark ? const Color(0xFF38BDF8) : const Color(0xFF0284C7);

    // "Still being made" is only said where a kitchen screen will later say "ready": an order that
    // went to kitchen printers, or a business with no screens, is never marked, and would read as
    // being made for ever
    final hasScreens = ref.watch(featuresProvider.select((f) => f.kds));
    final bool kitchenSays = order.kitchenMarksReady ?? hasScreens;
    final (statusText, statusColor) = switch (order.stage) {
      // The customer said so from their phone: no stairs to climb
      DeliveryStage.onTheWay when order.delivery.customerComing => (l10n.customerComingDown, green),
      DeliveryStage.onTheWay => (l10n.onTheWay, sky),
      DeliveryStage.failed => (l10n.bringItBack, amber),
      _ => ready
          ? (l10n.readyToGo, green)
          : kitchenSays
              ? (l10n.stillCooking, amber)
              : (l10n.collectAtBranch, muted),
    };
    final area = order.delivery.zoneName?.getText(locale);
    // A rider given one branch knows where the bag is; one shared by branches is told
    final branches = ref.watch(branchProvider.select((s) => s.branches));
    final pickup = branches.length > 1 ? branches.where((b) => b.id == order.branchId).firstOrNull?.name.localized(context) : null;
    // Nothing on the map to go by: calling the customer comes first, as the button that stands out
    final callFirst = order.delivery.pinQuality == PinSource.none && order.delivery.phone.isNotEmpty;
    final details = order.delivery.addressDetails(
      building: l10n.building,
      floor: l10n.floor,
      apartment: l10n.apartment,
      separator: l10n.listSeparator,
    );

    final navigate = SizedBox(
      height: Sizes.control,
      child: FButton(
        variant: FButtonVariant.outline,
        onPress: () => _open(order.delivery.directionsUri, (l10n) => l10n.couldNotOpenMaps),
        prefix: const Icon(FIcons.navigation, size: Sizes.icon),
        child: Text(l10n.navigate, style: theme.typography.base.copyWith(fontWeight: FontWeight.w600).forButton),
      ),
    );
    final call = SizedBox(
      height: Sizes.control,
      child: FButton(
        // With no pin the call is the way to the door: it stands out, and comes first
        variant: callFirst ? null : FButtonVariant.outline,
        onPress: order.delivery.phone.isEmpty ? null : () => _open(order.delivery.phoneUri, (l10n) => l10n.couldNotOpenDialer),
        prefix: const Icon(FIcons.phone, size: Sizes.icon),
        child: Text(l10n.call, style: theme.typography.base.copyWith(fontWeight: FontWeight.w600).forButton),
      ),
    );

    return Container(
      decoration: BoxDecoration(
        color: theme.colors.card,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: order.isOut ? sky : order.isFailed ? amber : theme.colors.border,
          width: order.isOut || order.isFailed ? 1.5 : 1,
        ),
        boxShadow: [
          BoxShadow(color: Colors.black.withValues(alpha: theme.colors.brightness == Brightness.dark ? 0.3 : 0.05), blurRadius: 12, offset: const Offset(0, 4)),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Where it stands (being made, ready, on the way, to bring back), and its number
                Row(
                  children: [
                    StatusChip(text: statusText, color: statusColor),
                    const Spacer(),
                    Text(
                      l10n.orderNumber(order.orderNumber),
                      style: theme.typography.sm.copyWith(color: muted, fontWeight: FontWeight.w500, fontFeatures: tabular),
                    ),
                  ],
                ),
                if (pickup != null && pickup.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Icon(FIcons.store, size: Sizes.iconSmall, color: muted),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          pickup,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: theme.typography.sm.copyWith(color: muted, fontWeight: FontWeight.w600),
                        ),
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 12),
                Text(
                  order.customerName == null ? l10n.guest : typed(order.customerName!),
                  style: theme.typography.xl.copyWith(fontWeight: FontWeight.w700, height: 1.25),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 12),
                // Where: the area as the branch names it, the street, the door under it, the note that finds it
                _Inset(
                  icon: FIcons.mapPin,
                  children: [
                    if (area != null && area.isNotEmpty) Text(area, style: theme.typography.sm.copyWith(color: muted)),
                    Text(typed(order.delivery.address), style: theme.typography.base.copyWith(fontWeight: FontWeight.w600)),
                    if (details != null) Text(details, style: theme.typography.sm.copyWith(color: theme.colors.foreground)),
                    if (order.delivery.directions != null) ...[
                      const SizedBox(height: 4),
                      Text(typed('"${order.delivery.directions}"'), style: theme.typography.sm.copyWith(color: muted, fontStyle: FontStyle.italic)),
                    ],
                    // How good the pin is: the door itself, near it (Maps searched at the till), or none
                    const SizedBox(height: 6),
                    PinQualityLabel(quality: order.delivery.pinQuality),
                  ],
                ),
                if (order.customerNote != null) ...[
                  const SizedBox(height: 8),
                  _Inset(
                    icon: FIcons.messageSquare,
                    children: [Text(typed(order.customerNote!), style: theme.typography.sm)],
                  ),
                ],
                const SizedBox(height: 14),
                // The bag, to check against before leaving: the count kept apart
                // from the item's name, so a Latin name in Arabic still reads count first
                Text(l10n.inTheBag, style: theme.typography.xs.copyWith(color: muted, fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                for (final line in order.items)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 6),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          constraints: const BoxConstraints(minWidth: 30),
                          height: 24,
                          padding: const EdgeInsets.symmetric(horizontal: 6),
                          alignment: Alignment.center,
                          decoration: BoxDecoration(color: theme.colors.secondary, borderRadius: BorderRadius.circular(6)),
                          child: Text(
                            '${line.units}×',
                            style: theme.typography.sm.copyWith(fontWeight: FontWeight.w700, fontFeatures: tabular, height: 1),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.only(top: 2),
                            child: Text(
                              line.options == null || line.options!.isEmpty
                                  ? line.name.getText(locale)
                                  : '${line.name.getText(locale)} · ${line.options!.getText(locale)}',
                              style: theme.typography.sm,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          // The money, on a band of its own: what to collect at the door, or that the bag goes back
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 16),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              color: order.isFailed ? amber.withValues(alpha: 0.1) : theme.colors.muted,
              borderRadius: BorderRadius.circular(Sizes.radiusCard),
            ),
            child: order.isFailed
                ? Row(
                    children: [
                      Icon(FIcons.undo2, size: Sizes.icon, color: amber),
                      const SizedBox(width: 10),
                      Expanded(child: Text(l10n.bringItBackHint, style: theme.typography.sm)),
                    ],
                  )
                : Row(
                    children: [
                      Icon(FIcons.banknote, size: Sizes.icon, color: muted),
                      const SizedBox(width: 10),
                      Text(l10n.collectCash, style: theme.typography.sm.copyWith(color: muted, fontWeight: FontWeight.w500)),
                      const SizedBox(width: 8),
                      Expanded(
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: AlignmentDirectional.centerEnd,
                          child: Text(
                            widget.money(order.total),
                            maxLines: 1,
                            style: theme.typography.figure.copyWith(fontWeight: FontWeight.w700, fontFeatures: tabular),
                          ),
                        ),
                      ),
                    ],
                  ),
          ),
          if (!order.isFailed)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(child: callFirst ? call : navigate),
                      const SizedBox(width: 10),
                      Expanded(child: callFirst ? navigate : call),
                    ],
                  ),
                  const SizedBox(height: 10),
                  SizedBox(
                    height: Sizes.controlLarge,
                    child: FButton(
                      onPress: _busy ? null : _next,
                      prefix: _busy
                          ? const SizedBox.square(dimension: 20, child: FCircularProgress())
                          : Icon(order.isOut ? FIcons.circleCheck : FIcons.motorbike, size: Sizes.icon),
                      child: Text(
                        order.isOut ? l10n.markDelivered : l10n.markOnTheWay,
                        style: theme.typography.lg.copyWith(fontWeight: FontWeight.w700).forButton,
                      ),
                    ),
                  ),
                  // On the way and the door did not open: the other answer, kept quieter
                  if (order.isOut) ...[
                    const SizedBox(height: 4),
                    SizedBox(
                      height: Sizes.control,
                      child: FButton(
                        variant: FButtonVariant.ghost,
                        onPress: _busy ? null : _couldNotDeliver,
                        child: Text(
                          l10n.couldNotDeliver,
                          style: theme.typography.base.forButton.copyWith(color: theme.colors.destructive, fontWeight: FontWeight.w600),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            )
          else
            const SizedBox(height: 16),
        ],
      ),
    );
  }
}

/// A soft block with its icon at the start: the address, the customer's note
class _Inset extends StatelessWidget {
  final IconData icon;
  final List<Widget> children;

  const _Inset({required this.icon, required this.children});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 32,
          height: 32,
          decoration: BoxDecoration(color: theme.colors.secondary, borderRadius: BorderRadius.circular(Sizes.radius)),
          child: Icon(icon, size: Sizes.iconSmall, color: theme.colors.foreground),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: children),
          ),
        ),
      ],
    );
  }
}
