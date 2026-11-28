import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/models/money.dart';
import '../../../core/sending/sending.dart';
import '../../../l10n/app_localizations.dart';
import '../../places/models/place.dart';
import '../../ticket/dialogs/discount_dialog.dart';
import '../../tickets/models/ticket_detail.dart';
import '../../../core/theme/type_roles.dart';

/// The order's one big button: what it says, what it comes to, and whether
/// it can be pressed
typedef OrderPrimary = ({
  String label,

  /// Shown at the button's end; left out, the words are centred
  double? amount,

  /// Null while it cannot be pressed
  VoidCallback? onPress,

  /// Lines are still on their way: a small spinner beside the words
  bool busy,
});

/// The open bill the order is rung onto, as the panel draws it
typedef OrderBill = ({
  int ticketId,

  /// Read from the server; null until it is
  TicketDetail? ticket,

  /// Charged here and not confirmed yet (core/sending)
  List<Sending> sends,

  /// Orders whose lines have just landed, tinted for a moment
  Set<int> landed,

  /// The room's clock, while it runs
  Stay? runningStay,

  /// The rest the bill can do (the ⋯ menu); null until the bill is read
  Widget? menu,
});

/// A line just rung up: a soft tint behind its row fades out, the way a line
/// landing on the bill does, so the eye finds what was added. [tick] counts
/// the taps, so each one starts it again
class RungUpLine extends StatelessWidget {
  final int tick;
  final Widget child;

  const RungUpLine({super.key, required this.tick, required this.child});

  @override
  Widget build(BuildContext context) {
    if (tick == 0) return child;
    final theme = context.theme;
    return TweenAnimationBuilder<double>(
      key: ValueKey(tick),
      tween: Tween(begin: 1, end: 0),
      duration: const Duration(milliseconds: 1200),
      curve: Curves.easeOut,
      builder: (context, t, child) =>
          DecoratedBox(decoration: BoxDecoration(color: theme.colors.primary.withValues(alpha: 0.08 * t)), child: child),
      child: child,
    );
  }
}

/// Money off the bill, said over its total where it is taken off: how much
/// (the percent when it was one), and a tap to change it or take it away.
/// Why and by whom is the discount pop-up's to say.
class OrderDiscountRow extends StatelessWidget {
  final TicketDetail ticket;

  const OrderDiscountRow({super.key, required this.ticket});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final emerald = AppColors.emerald(theme.colors.brightness);
    final rate = ticket.discountRate;
    final percent = rate == null ? null : (rate * 10000).round() / 100;
    final label = percent == null
        ? l10n.discount
        : '${l10n.discount} ${percent == percent.roundToDouble() ? percent.toInt() : percent}%';
    final style = theme.type.detail.copyWith(color: emerald);
    final row = Container(
      constraints: const BoxConstraints(minHeight: Sizes.control),
      padding: const EdgeInsets.symmetric(horizontal: 12),
      decoration: BoxDecoration(
        color: emerald.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(Sizes.radius),
      ),
      child: Row(
        children: [
          Expanded(
            child: Text(label,
                maxLines: 1, overflow: TextOverflow.ellipsis, style: style.copyWith(fontWeight: FontWeight.w500)),
          ),
          Text('−${money(context, ticket.discount)}',
              style: style.copyWith(fontWeight: FontWeight.w600, fontFeatures: const [FontFeature.tabularFigures()])),
          if (ticket.isOpen) ...[
            const SizedBox(width: 8),
            Icon(FIcons.chevronRight,
                size: Sizes.iconSmall, color: emerald),
          ],
        ],
      ),
    );
    if (!ticket.isOpen) return row;
    return Semantics(
      button: true,
      child: FTappable(onPress: () => showDiscountDialog(context, ticket), child: row),
    );
  }
}

/// The foot of the order: the delivery fee, the bill's discount, the total and what was paid of it
/// in parts, the round's note once something is rung up, and the main button (or, while lines are
/// picked, what is done with them in its place)
class OrderTotals extends StatelessWidget {
  final ({double fee, int? minutes})? fee;
  final TicketDetail? ticket;
  final double total;
  final double partPaid;
  final bool showNote;
  final TextEditingController note;
  final FocusNode noteFocus;
  final OrderPrimary primary;
  final Widget? footer;

  const OrderTotals({
    super.key,
    required this.fee,
    required this.ticket,
    required this.total,
    required this.partPaid,
    required this.showNote,
    required this.note,
    required this.noteFocus,
    required this.primary,
    required this.footer,
  });

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final fee = this.fee;
    final billTicket = ticket;
    final rule = BorderSide(color: theme.colors.border);
    const tabular = [FontFeature.tabularFigures()];
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(border: Border(top: rule)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (fee != null) ...[
            Row(
              children: [
                Expanded(
                  child: Text(
                      fee.minutes == null
                          ? l10n.deliveryFee
                          : '${l10n.deliveryFee} · ${l10n.deliveryAboutMinutes(fee.minutes!)}',
                      style: theme.type.detail.copyWith(color: theme.colors.mutedForeground)),
                ),
                Text(fee.fee > 0 ? money(context, fee.fee) : l10n.deliveryFree,
                    style: theme.type.detail.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular)),
              ],
            ),
            const SizedBox(height: 8),
          ],
          // The discount on the bill and what it takes off, nothing else: a tap changes it or takes it away
          if (billTicket != null && billTicket.discount > 0) ...[
            OrderDiscountRow(ticket: billTicket),
            const SizedBox(height: 8),
          ],
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Expanded(
                child: Text(l10n.total, style: theme.type.detail.copyWith(color: theme.colors.mutedForeground)),
              ),
              Text(money(context, total),
                  style: theme.type.figure),
            ],
          ),
          // Part of it is paid already: what was taken, and what is left to take
          if (partPaid > 0)
            Row(
              children: [
                Expanded(
                  child: Text(l10n.partPaidSoFar(money(context, partPaid)),
                      style: theme.type.detail.copyWith(
                          fontWeight: FontWeight.w500, color: AppColors.emerald(theme.colors.brightness))),
                ),
                Text(l10n.leftToPay(money(context, total - partPaid < 0 ? 0 : total - partPaid)),
                    style: theme.type.detail.copyWith(fontWeight: FontWeight.w600, fontFeatures: tabular)),
              ],
            ),
          const SizedBox(height: 12),
          // The note is the round's: there is nothing to say it about until something is rung up
          if (showNote) ...[
            FTextField(
              control: FTextFieldControl.managed(controller: note),
              focusNode: noteFocus,
              hint: l10n.orderNoteOptional,
              maxLines: 1,
            ),
            const SizedBox(height: 12),
          ],
          // While lines are picked, what is done with them stands in the button's place
          footer ??
              SizedBox(
                height: Sizes.controlLarge,
                child: FButton(
                  onPress: primary.onPress,
                  mainAxisAlignment: primary.amount == null ? MainAxisAlignment.center : MainAxisAlignment.spaceBetween,
                  prefix: primary.busy
                      ? SizedBox.square(
                          dimension: Sizes.icon,
                          child: CircularProgressIndicator(strokeWidth: 2, color: theme.colors.primaryForeground),
                        )
                      : null,
                  suffix: primary.amount == null
                      ? null
                      : Text(money(context, primary.amount!),
                          style: theme.type.mainAction.copyWith(fontFeatures: tabular)),
                  child: Text(primary.label, style: theme.type.mainAction),
                ),
              ),
        ],
      ),
    );
  }
}
