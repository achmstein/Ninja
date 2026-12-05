import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/models/money.dart';
import 'package:ninja_app_core/widgets/confirm_dialog.dart';
import '../../../core/widgets/pos_dialog.dart';
import '../../../core/widgets/pos_toast.dart';
import '../../orders/widgets/stock_disposition_choice.dart';
import '../../../l10n/app_localizations.dart';
import '../../orders/models/stock_disposition.dart';
import '../delivery_errors.dart';
import '../models/delivery_order.dart';
import '../providers/deliveries_provider.dart';
import 'courier_picker.dart';
import 'delivery_details.dart';
import '../../../core/theme/type_roles.dart';
import 'delivery_dialog_parts.dart';
export 'delivery_dialog_parts.dart';

/// One delivery: where it goes and what is in it, who has it, and the cash.
/// Reads the board live, so a rider's step lands while it is open.
Future<void> showDeliveryDialog(BuildContext context, int orderNumber) =>
    showPosDialog<void>(context, builder: (_) => DeliveryDialog(orderNumber: orderNumber));

/// The reasons a delivery could not be handed over, as the server keeps them
const failReasonCodes = ['NoAnswer', 'Refused', 'WrongAddress', 'Other'];

class DeliveryDialog extends ConsumerStatefulWidget {
  final int orderNumber;

  const DeliveryDialog({super.key, required this.orderNumber});

  @override
  ConsumerState<DeliveryDialog> createState() => _DeliveryDialogState();
}

class _DeliveryDialogState extends ConsumerState<DeliveryDialog> {
  bool _busy = false;

  /// One move through [DeliveryActions], with the buttons held while it runs
  /// and the reason said (in the till's language) when it does not go through
  Future<void> _run(Future<void> Function(DeliveryActions actions) move, {String? done, bool close = false}) async {
    final l10n = AppLocalizations.of(context)!;
    setState(() => _busy = true);
    try {
      await move(ref.read(deliveryActionsProvider));
      if (!mounted) return;
      if (done != null) showPosToast(context, PosToastType.success, done);
      if (close) Navigator.of(context, rootNavigator: true).pop();
    } catch (e) {
      if (mounted) showPosToast(context, PosToastType.error, describeDeliveryError(e, l10n));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _delivered(DeliveryOrder order) async {
    final l10n = AppLocalizations.of(context)!;
    // A courier's delivery is said with what was collected: that settles the bill to the company
    if (order.delivery.hasCourier) {
      final collected = await showCourierDeliveredDialog(context, order: order);
      if (collected != null && mounted) await _run((a) => a.courierDelivered(order.orderNumber, collected), close: true);
      return;
    }
    // Saying it arrived is what lets the cash in: asked once
    final yes = await showConfirmDialog(
      context,
      title: l10n.deliveryDeliveredConfirm(_name(l10n, order)),
      description: money(context, order.total),
      cancelLabel: l10n.cancel,
      actionLabel: l10n.deliveryMarkDelivered,
    );
    if (yes && mounted) await _run((a) => a.markDelivered(order.orderNumber));
  }

  Future<void> _failed(DeliveryOrder order) async {
    final reason = await showFailReasonPicker(context);
    if (reason != null && mounted) await _run((a) => a.markFailed(order.orderNumber, reason));
  }

  Future<void> _cancelReturned(DeliveryOrder order) async {
    final l10n = AppLocalizations.of(context)!;
    // Its food was made once it went out: waste, unless the cashier says the
    // bag came back as it left
    final disposition = await showStockDispositionDialog(
      context,
      title: l10n.deliveryCancelReturnedConfirm,
      actionLabel: l10n.deliveryCancelReturned,
      initial: StockDisposition.defaultFor(order.delivery.outAt != null),
    );
    if (disposition != null && mounted) await _run((a) => a.cancelReturned(order.orderNumber, disposition), close: true);
  }

  Future<void> _cashIn(DeliveryOrder order) async {
    final l10n = AppLocalizations.of(context)!;
    final amount = await showCashInDialog(context, order: order);
    if (amount != null && mounted) {
      await _run((a) => a.cashIn(order.orderNumber, amount), done: l10n.deliveryCashTaken, close: true);
    }
  }

  static String _name(AppLocalizations l10n, DeliveryOrder order) => (order.customerName ?? '').isEmpty ? l10n.customer : order.customerName!;

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final order = (ref.watch(deliveriesProvider).value ?? const <DeliveryOrder>[])
        .where((d) => d.orderNumber == widget.orderNumber)
        .firstOrNull;
    // Settled (or gone from the board) while open: nothing left to do here
    if (order == null) {
      return DialogScroll(child: Center(child: Text(l10n.orderNumber(widget.orderNumber), style: theme.type.body)));
    }
    final lane = order.lane;
    final d = order.delivery;
    final out = order.isOut;
    final choosing = lane == DeliveryLane.waiting || (lane == DeliveryLane.withRider && !out);
    final id = order.orderNumber;
    final rider = d.holderName ?? '';

    Widget action(String label, IconData icon, VoidCallback onPress, {bool primary = false, bool destructive = false}) => Padding(
          padding: const EdgeInsets.only(top: 8),
          child: SizedBox(
            height: primary ? 52 : 48,
            child: FButton(
              variant: primary ? null : destructive ? FButtonVariant.ghost : FButtonVariant.outline,
              onPress: _busy ? null : onPress,
              prefix: Icon(icon, size: primary ? 20 : 16, color: destructive ? theme.colors.destructive : null),
              // "Take <amount> from <rider>" with a long name is wider than a
              // phone's dialog: as part of the button's row it gives up its
              // end (the name, which the dialog shows above) instead of running over
              child: Flexible(
                child: Text(label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.type.button.copyWith(color: destructive ? theme.colors.destructive : null)),
              ),
            ),
          ),
        );

    return DialogScroll(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(l10n.orderNumber(id), style: theme.type.title),
          const SizedBox(height: 2),
          Text('${_name(l10n, order)} · ${money(context, order.total)}',
              style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
          const SizedBox(height: 16),
          DeliveryDetails(delivery: d),
          if (d.hasCourier && d.courierJobId != null) ...[
            const SizedBox(height: 12),
            ConnectedCourierBox(delivery: d, out: out),
          ],
          const SizedBox(height: 12),
          // The count and the name apart, so an English item name in Arabic still reads count first
          for (final item in order.items)
            Padding(
              padding: const EdgeInsets.only(bottom: 2),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${item.units}×', style: theme.type.detail.copyWith(fontFeatures: const [FontFeature.tabularFigures()])),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      [item.name.localized(context), if (item.options != null) item.options!.localized(context)].join(' · '),
                      style: theme.type.detail,
                    ),
                  ),
                ],
              ),
            ),
          if (choosing) ...[
            const SizedBox(height: 16),
            Text(l10n.deliveryGiveTo, style: theme.type.detail.copyWith(color: theme.colors.mutedForeground)),
            const SizedBox(height: 8),
            RiderPicker(
              currentRiderId: d.riderUserId,
              busy: _busy,
              onPick: (picked) => _run((a) => a.assign(id, picked)),
            ),
            CourierPicker(
              order: order,
              busy: _busy,
              onGive: (provider, details) => _run((a) => a.assignCourier(id, provider,
                  courierName: details.courierName, courierPhone: details.courierPhone, fee: details.fee)),
            ),
            if (lane == DeliveryLane.withRider)
              action(d.hasCourier ? l10n.deliveryTakeBackCourier(d.courierProvider ?? '') : l10n.deliveryTakeBack, FIcons.x,
                  () => _run((a) => a.takeBack(id))),
          ],
          // For a rider whose phone cannot say it (a flat battery, no app):
          // the till says it left, then that it arrived (or did not)
          if (lane == DeliveryLane.withRider) ...[
            const SizedBox(height: 16),
            Container(height: 1, color: theme.colors.border),
            const SizedBox(height: 12),
            Text(d.hasCourier ? l10n.deliveryForCourier(rider) : l10n.deliveryForRider(rider),
                style: theme.type.caption.copyWith(color: theme.colors.mutedForeground)),
            if (out) ...[
              action(l10n.deliveryMarkDelivered, FIcons.check, () => _delivered(order)),
              action(l10n.deliveryMarkFailed, FIcons.undo2, () => _failed(order), destructive: true),
            ] else
              action(l10n.deliveryMarkOut, FIcons.bike, () => _run((a) => a.markOut(id))),
          ],
          // The rider is bringing the bag back: the till says when it is in
          if (lane == DeliveryLane.failed) action(l10n.deliveryMarkReturned, FIcons.packageCheck, () => _run((a) => a.markReturned(id)), primary: true),
          // Back at the branch: nobody will have it, the order is called off
          if (lane == DeliveryLane.returned) action(l10n.deliveryCancelReturned, FIcons.ban, () => _cancelReturned(order), destructive: true),
          if (lane == DeliveryLane.cashDue) ...[
            const SizedBox(height: 8),
            action(l10n.deliveryTakeCash(money(context, order.total), rider), FIcons.banknote, () => _cashIn(order), primary: true),
          ],
        ],
      ),
    );
  }
}
