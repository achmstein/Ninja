import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/layout/breakpoints.dart';
import '../../../core/models/money.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import '../../../l10n/app_localizations.dart';
import '../../places/models/place.dart';
import '../../places/widgets/time_so_far.dart';
import '../../tickets/models/ticket_detail.dart';
import '../dialogs/breakdown_dialog.dart';
import '../../../core/theme/type_roles.dart';

/// The bar across every bill's foot, room or table alike: the money at the
/// start, and at the end what is done with the bill — Settle; while lines
/// are picked, whose they are or where they go (two buttons of one width);
/// once paid, Print and an owner's Refund. The
/// actions give way before the total does.
class TicketActionBar extends StatelessWidget {
  final TicketDetail ticket;
  // The running session whose time will join the total when it ends
  final Stay? activeSession;
  final bool selecting;
  final int selectedCount;
  final bool busy;
  final bool canRefund;

  /// What guests paid from their phones: the till takes the rest
  final double paidOnline;

  /// The bill's total with any lines still on their way; the ticket's own otherwise
  final double total;

  /// Lines charged here are still on their way: the settle says so and waits
  final bool confirming;
  final VoidCallback? onSettle;
  final VoidCallback onPrint;
  final VoidCallback onRefund;
  final VoidCallback onAssign;
  final VoidCallback onMove;

  const TicketActionBar({
    super.key,
    required this.ticket,
    required this.activeSession,
    required this.selecting,
    required this.selectedCount,
    required this.busy,
    required this.canRefund,
    this.paidOnline = 0,
    required this.total,
    this.confirming = false,
    required this.onSettle,
    required this.onPrint,
    required this.onRefund,
    required this.onAssign,
    required this.onMove,
  });

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    const tabular = [FontFeature.tabularFigures()];
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);

    // The bill's parts (menu money, discount, service, VAT, what went back)
    // are one tap away; the panel carries the total
    final hasParts =
        ticket.discount > 0 || ticket.serviceCharge > 0 || ticket.vat > 0 || ticket.refundedTotal > 0;
    final none = selectedCount == 0 || busy;

    // A phone cannot hold the total beside buttons this wide: there the
    // actions go under it and share the bar's width (pos_web's `max-sm:`)
    final compact = context.isCompact;

    Widget action(String label,
        {VoidCallback? onPress,
        FButtonVariant? variant,
        IconData? icon,
        Widget? prefix,
        Color? color,
        bool main = false,
        double? width}) {
      final leading = prefix ?? (icon == null ? null : Icon(icon, size: Sizes.icon, color: color));
      if (compact) {
        return SizedBox(
          height: Sizes.controlLarge,
          child: FButton(
            variant: variant,
            onPress: onPress,
            prefix: leading,
            // Half a phone is a little short of the longer Arabic labels: the
            // words shrink to their button rather than run over or lose their end
            child: Flexible(
              child: FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(label, maxLines: 1, style: theme.type.button.copyWith(color: color)),
              ),
            ),
          ),
        );
      }
      return ConstrainedBox(
        // Side by side in the bar, every action the main action's height;
        // the main one wide enough to be the obvious one
        // (two that are one choice's two answers are given one width instead)
        constraints: width != null
            ? BoxConstraints.tightFor(width: width, height: Sizes.controlLarge)
            : BoxConstraints.tightFor(height: Sizes.controlLarge).copyWith(minWidth: main ? 240 : 160),
        child: FButton(
          variant: variant,
          mainAxisSize: MainAxisSize.min,
          onPress: onPress,
          prefix: leading,
          child: Text(label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: (main ? theme.type.mainAction : theme.type.button).copyWith(color: color)),
        ),
      );
    }

    final actions = ticket.isVoided
        ? const <Widget>[]
        : ticket.isSettled
            ? [
                action(l10n.print, onPress: onPrint, icon: FIcons.printer, main: true),
                // Owner-only, like void: money goes back, so an owner says so.
                // Gone once the whole receipt has been credited.
                if (canRefund)
                  action(l10n.refundTicket,
                      onPress: onRefund,
                      variant: FButtonVariant.outline,
                      icon: FIcons.undo2,
                      color: theme.colors.destructive),
              ]
            : selecting
                ? [
                    action(l10n.assignCustomer,
                        onPress: none ? null : onAssign,
                        variant: FButtonVariant.outline,
                        icon: FIcons.userPlus,
                        width: 220),
                    action(l10n.moveItems,
                        onPress: none ? null : onMove, icon: FIcons.arrowRightLeft, width: 220),
                  ]
                : [
                    confirming
                        ? action(
                            l10n.confirming,
                            main: true,
                            prefix: SizedBox.square(
                              dimension: Sizes.iconSmall,
                              child: CircularProgressIndicator(strokeWidth: 2, color: theme.colors.mutedForeground),
                            ),
                          )
                        : action(l10n.settleAction, onPress: onSettle, main: true),
                  ];

    final figures = <Widget>[
          Row(
            children: [
              // While lines are picked, how many, where the actions for them are
              Flexible(
                child: Text(selecting ? l10n.selectedLinesCount(selectedCount) : l10n.total,
                    maxLines: 1, overflow: TextOverflow.ellipsis, style: muted),
              ),
              if (hasParts)
                SizedBox(
                  height: Sizes.controlSmall,
                  child: FButton(
                    variant: FButtonVariant.ghost,
                    mainAxisSize: MainAxisSize.min,
                    onPress: () => showBreakdownDialog(context, ticket),
                    child: Text(l10n.breakdown, style: muted),
                  ),
                ),
            ],
          ),
          // One line whatever the amount: it shrinks rather than wraps
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: AlignmentDirectional.centerStart,
            child: Text(money(context, total),
                maxLines: 1,
                style: theme.type.figure),
          ),
          if (ticket.discount > 0)
            Text(
              '${l10n.discount} −${money(context, ticket.discount)}'
              '${ticket.discountRate != null ? ' (${rateText(ticket.discountRate)}%)' : ''}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.type.caption
                  .copyWith(color: AppColors.successColor, fontWeight: FontWeight.w500, fontFeatures: tabular),
            ),
          if (paidOnline > 0 && ticket.isOpen)
            Text(
              '${l10n.remaining} ${money(context, (ticket.total - paidOnline) < 0 ? 0 : ticket.total - paidOnline)}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.type.caption.copyWith(fontWeight: FontWeight.w600, fontFeatures: tabular),
            ),
          if (activeSession != null)
            Row(
              children: [
                Flexible(
                  child: Text('+ ${l10n.timeSoFar} ≈ ',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: theme.type.caption.copyWith(color: theme.colors.mutedForeground)),
                ),
                TimeSoFar(
                  session: activeSession!,
                  style: theme.type.caption.copyWith(color: theme.colors.mutedForeground, fontFeatures: tabular),
                ),
              ],
            ),
    ];

    Widget across(List<Widget> children) => Row(
          children: [
            for (final (index, child) in children.indexed) ...[
              if (index > 0) const SizedBox(width: Sizes.gapSm),
              Expanded(child: child),
            ],
          ],
        );

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: Sizes.gapLg, vertical: Sizes.gap),
      decoration: BoxDecoration(border: Border(top: BorderSide(color: theme.colors.border))),
      child: compact
          ? Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ...figures,
                if (actions.isNotEmpty) const SizedBox(height: Sizes.gapSm),
                // Three do not fit across: the first takes a row of its own
                // and the main action stays at the end, under the thumb
                if (actions.length > 2) ...[
                  across([actions.first]),
                  const SizedBox(height: Sizes.gapSm),
                  across(actions.sublist(1)),
                ] else if (actions.isNotEmpty)
                  across(actions),
              ],
            )
          : Row(
              children: [
                // The total takes what is left and shrinks; the actions keep their
                // size at the bar's end (shared out with the total, they drifted
                // into the middle)
                Expanded(
                  child:
                      Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: figures),
                ),
                for (final child in actions) ...[
                  const SizedBox(width: Sizes.gapSm),
                  child,
                ],
              ],
            ),
    );
  }
}
