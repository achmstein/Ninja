import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import '../../../core/models/money.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/widgets/pos_dialog.dart';
import '../../../l10n/app_localizations.dart';
import '../../orders/models/order.dart';
import '../delivery_errors.dart';
import '../models/delivery_order.dart';
import '../providers/deliveries_provider.dart';
import 'delivery_details.dart';
import '../../../core/theme/type_roles.dart';
import 'delivery_dialog.dart';

/// Why it could not be handed over: one button per reason. Resolves to the code, or null
Future<String?> showFailReasonPicker(BuildContext context) {
  final l10n = AppLocalizations.of(context)!;
  return showPosDialog<String>(
    context,
    builder: (dialogContext) {
      final theme = dialogContext.theme;
      return DialogScroll(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(l10n.deliveryFailReasonTitle, style: theme.type.title),
            const SizedBox(height: 12),
            for (final code in failReasonCodes)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: SizedBox(
                  height: Sizes.control,
                  child: FButton(
                    variant: FButtonVariant.outline,
                    onPress: () => Navigator.of(dialogContext, rootNavigator: true).pop(code),
                    child: Text(failReasonLabel(l10n, code), style: theme.type.button),
                  ),
                ),
              ),
          ],
        ),
      );
    },
  );
}

/// What the till counted in from the rider, prefilled with the bill; the
/// difference is said before it is taken. Resolves to the amount, or null.
Future<double?> showCashInDialog(BuildContext context, {required DeliveryOrder order}) =>
    showPosDialog<double>(context, builder: (_) => CashInDialog(order: order));

class CashInDialog extends StatefulWidget {
  final DeliveryOrder order;

  const CashInDialog({super.key, required this.order});

  @override
  State<CashInDialog> createState() => _CashInDialogState();
}

class _CashInDialogState extends State<CashInDialog> {
  late final TextEditingController _amount = TextEditingController(text: widget.order.total.toStringAsFixed(2));

  @override
  void dispose() {
    _amount.dispose();
    super.dispose();
  }

  double? get _counted => double.tryParse(_amount.text.trim().replaceAll(',', '.'));

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final counted = _counted;
    final difference = counted == null ? null : counted - widget.order.total;
    final rider = widget.order.delivery.riderName ?? '';
    final (note, color) = switch (difference) {
      null => (l10n.deliveryCashInvalid, theme.colors.destructive),
      final d when d.abs() < 0.005 => (l10n.deliveryCashExact, AppColors.emerald(theme.colors.brightness)),
      final d when d < 0 => (l10n.deliveryCashShort(money(context, -d)), AppColors.amber(theme.colors.brightness)),
      final d => (l10n.deliveryCashOver(money(context, d)), AppColors.amber(theme.colors.brightness)),
    };

    return DialogScroll(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(l10n.deliveryCashCountTitle(rider), style: theme.type.title),
          const SizedBox(height: 4),
          Text(l10n.deliveryCashBill(money(context, widget.order.total)),
              style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
          const SizedBox(height: 16),
          FTextField(
            control: FTextFieldControl.managed(controller: _amount, onChange: (_) => setState(() {})),
            label: Text(l10n.deliveryCashCounted),
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[0-9.,]'))],
          ),
          const SizedBox(height: 8),
          // Said in words, never colour alone
          Text(note, style: theme.type.detail.copyWith(fontWeight: FontWeight.w600, color: color)),
          const SizedBox(height: 16),
          SizedBox(
            height: Sizes.controlLarge,
            child: FButton(
              onPress: counted == null || counted < 0 ? null : () => Navigator.of(context, rootNavigator: true).pop(counted),
              prefix: const Icon(FIcons.banknote, size: Sizes.icon),
              child: Text(l10n.deliveryCashTakeAction, style: theme.type.button),
            ),
          ),
        ],
      ),
    );
  }
}

/// The branch's riders, as Ordering lists them: on duty first, then those
/// who have not opened the rider app yet; the one that has it is ticked
class RiderPicker extends ConsumerWidget {
  final String? currentRiderId;
  final bool busy;
  final void Function(TillRider rider) onPick;

  const RiderPicker({super.key, required this.currentRiderId, required this.busy, required this.onPick});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final riders = ref.watch(tillRidersProvider);
    return riders.when(
      loading: () => const SizedBox(height: 56, child: Center(child: FCircularProgress())),
      error: (e, _) => Text(describeDeliveryError(e, l10n), style: theme.type.detail.copyWith(color: theme.colors.mutedForeground)),
      data: (riders) {
        if (riders.isEmpty) {
          return Text(l10n.deliveryNoRiders, style: theme.type.detail.copyWith(color: theme.colors.mutedForeground));
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (final rider in riders)
              Padding(
                key: ValueKey(rider.userId),
                padding: const EdgeInsets.only(bottom: 8),
                child: RiderRow(
                  rider: rider,
                  current: rider.userId == currentRiderId,
                  disabled: busy,
                  onTap: () => onPick(rider),
                  status: !rider.signedIn
                      ? l10n.riderNotSignedIn
                      : rider.onDuty
                          ? (rider.out > 0 ? l10n.riderOut(rider.out) : l10n.riderFree)
                          : l10n.riderOffDuty,
                ),
              ),
          ],
        );
      },
    );
  }
}

class RiderRow extends StatelessWidget {
  final TillRider rider;
  final bool current;
  final bool disabled;
  final String status;
  final VoidCallback onTap;

  const RiderRow({super.key, required this.rider, required this.current, required this.disabled, required this.status, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final dot = rider.onDuty ? AppColors.emerald500 : theme.colors.mutedForeground;
    // Off duty reads in the status line and a grey dot, not in a faded row
    return Semantics(
      button: true,
      selected: current,
      enabled: !(disabled || current),
      label: '${rider.name}, $status',
      excludeSemantics: true,
      child: InkWell(
        onTap: disabled || current ? null : onTap,
        borderRadius: BorderRadius.circular(Sizes.radius),
        child: Container(
          height: Sizes.controlLarge,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: BoxDecoration(
            color: current ? theme.colors.primary.withValues(alpha: 0.05) : null,
            border: Border.all(color: current ? theme.colors.primary : theme.colors.border),
            borderRadius: BorderRadius.circular(Sizes.radius),
          ),
          child: Row(
            children: [
              Stack(
                clipBehavior: Clip.none,
                children: [
                  const Icon(FIcons.userRound, size: Sizes.icon),
                  PositionedDirectional(
                    end: -2,
                    bottom: -2,
                    child: Container(
                      width: 10,
                      height: 10,
                      decoration: BoxDecoration(
                        color: dot,
                        shape: BoxShape.circle,
                        border: Border.all(color: theme.colors.background, width: 2),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(rider.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: theme.type.body.copyWith(fontWeight: FontWeight.w500)),
                    Text(status, style: theme.type.caption.copyWith(color: theme.colors.mutedForeground)),
                  ],
                ),
              ),
              if (current) Icon(FIcons.check, size: Sizes.icon, color: theme.colors.primary),
            ],
          ),
        ),
      ),
    );
  }
}

/// The delivery a stage stands for, in words, for the board's cards
String stageText(AppLocalizations l10n, DeliveryOrder order) {
  final d = order.delivery;
  final rider = d.holderName ?? '';
  return switch (order.lane) {
    DeliveryLane.waiting => order.readyAt != null ? l10n.deliveryReadyNoRider : l10n.deliveryNoRider,
    DeliveryLane.cashDue => l10n.deliveryCashWith(rider),
    DeliveryLane.failed => l10n.deliveryComingBack(rider),
    DeliveryLane.returned => l10n.deliveryBackAtBranch,
    DeliveryLane.done => l10n.deliveryCashTaken,
    // A connected company has the job and has not said who it sends yet
    DeliveryLane.withRider when d.courierJobId != null && d.courierName == null && d.stage != DeliveryStage.onTheWay =>
      l10n.deliveryCourierWaitingFor(d.courierProvider ?? ''),
    DeliveryLane.withRider => d.stage == DeliveryStage.onTheWay ? l10n.deliveryOnTheWayWith(rider) : l10n.deliveryWith(rider),
  };
}

/// A connected company's job: who it sent (or that it has not said yet), that its steps come back
/// by themselves, and the link to follow the courier when it gave one.
class ConnectedCourierBox extends StatelessWidget {
  final OrderDelivery delivery;
  final bool out;

  const ConnectedCourierBox({super.key, required this.delivery, required this.out});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final d = delivery;
    final tracking = d.courierTrackingUrl == null ? null : Uri.tryParse(d.courierTrackingUrl!);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: theme.colors.muted.withValues(alpha: 0.5),
        borderRadius: BorderRadius.circular(Sizes.radius),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(padding: const EdgeInsets.only(top: 2), child: Icon(FIcons.truck, size: Sizes.iconSmall, color: theme.colors.mutedForeground)),
              const SizedBox(width: 6),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (d.courierName != null)
                      Text([d.courierName!, ?d.courierPhone].join(' · '), style: theme.type.detail.copyWith(fontWeight: FontWeight.w500))
                    else if (!out)
                      Text(l10n.deliveryCourierWaitingFor(d.courierProvider ?? ''), style: theme.type.detail),
                    Text(l10n.deliveryCourierSystemHas(d.courierProvider ?? ''),
                        style: theme.type.caption.copyWith(color: theme.colors.mutedForeground)),
                  ],
                ),
              ),
            ],
          ),
          if (tracking != null && tracking.scheme == 'https') ...[
            const SizedBox(height: 8),
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: FButton(
                variant: FButtonVariant.outline,
                size: FButtonSizeVariant.sm,
                onPress: () => openOrSay(context, tracking, l10n.deliveryCourierTrackFailed),
                prefix: const Icon(FIcons.externalLink, size: Sizes.iconSmall),
                child: Text(l10n.deliveryCourierTrack),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
