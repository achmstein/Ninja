import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:go_router/go_router.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/layout/breakpoints.dart';
import '../../../core/models/money.dart';
import '../../../core/printing/print_service.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import '../../../core/widgets/pos_toast.dart';
import '../../../l10n/app_localizations.dart';
import '../../tickets/models/ticket_detail.dart';
import '../dialogs/kitchen_reprint_dialog.dart';
import '../../../core/utils/bidi.dart';
import '../../../core/theme/type_roles.dart';

/// The bill's header row, ruled off like the sale pad's: the way back, the
/// place, then the two things a cashier does most (add, select) as buttons
/// and the rest (discount, the kitchen's paper, discard or void) in ⋯, away
/// from Settle in the panel so none of them can be fat-fingered
class TicketHeader extends ConsumerStatefulWidget {
  final TicketDetail ticket;
  final String title;
  final String backTo;
  final bool selecting;
  final bool canSelect;
  final bool canDiscard;
  final bool canVoid;
  final VoidCallback onToggleSelecting;
  final VoidCallback onDiscard;
  final VoidCallback onVoid;
  final VoidCallback onDiscount;

  const TicketHeader({
    super.key,
    required this.ticket,
    required this.title,
    required this.backTo,
    required this.selecting,
    required this.canSelect,
    required this.canDiscard,
    required this.canVoid,
    required this.onToggleSelecting,
    required this.onDiscard,
    required this.onVoid,
    required this.onDiscount,
  });

  @override
  ConsumerState<TicketHeader> createState() => _HeaderState();
}

class _HeaderState extends ConsumerState<TicketHeader> with SingleTickerProviderStateMixin {
  late final FPopoverController _menu = FPopoverController(vsync: this);

  @override
  void dispose() {
    _menu.dispose();
    super.dispose();
  }

  Future<void> _printBill(TicketDetail ticket) async {
    final l10n = AppLocalizations.of(context)!;
    try {
      await ref.read(printServiceProvider).printBill(ticket, l10n: l10n, locale: Localizations.localeOf(context));
      if (mounted) showPosToast(context, PosToastType.success, l10n.printed);
    } catch (e) {
      if (mounted) showPosToast(context, PosToastType.error, describePrintError(e, l10n));
    }
  }

  void _pick(VoidCallback action) {
    _menu.hide();
    action();
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final ticket = widget.ticket;
    final rowStyle = theme.type.body;
    final destructiveStyle = rowStyle.copyWith(color: theme.colors.destructive);
    final reprint = canReprintKitchen(ref, ticket);

    final menuItems = [
      // The bill on paper before it is paid: the customer looks it over, then says how they pay
      if (ticket.isOpen && ticket.lines.isNotEmpty)
        FItem(
          prefix: const Icon(FIcons.printer, size: Sizes.icon),
          title: Text(l10n.printBill, style: rowStyle),
          onPress: () => _pick(() => _printBill(ticket)),
        ),
      if (ticket.isOpen)
        FItem(
          prefix: const Icon(FIcons.badgePercent, size: Sizes.icon),
          title: Text(l10n.discount, style: rowStyle),
          // Once applied, the row reads the amount; the panel repeats it under the total
          suffix: ticket.discount > 0
              ? Text('−${money(context, ticket.discount)}',
                  style: rowStyle.copyWith(color: AppColors.successColor, fontFeatures: const [FontFeature.tabularFigures()]))
              : null,
          // Greyed where there is nothing to take it off
          enabled: widget.canSelect && (ticket.subtotal > 0 || ticket.discount > 0),
          onPress: widget.canSelect && (ticket.subtotal > 0 || ticket.discount > 0)
              ? () => _pick(widget.onDiscount)
              : null,
        ),
      if (reprint)
        FItem(
          prefix: const Icon(FIcons.printer, size: Sizes.icon),
          title: Text(l10n.kitchenTickets, style: rowStyle),
          onPress: () => _pick(() => showKitchenReprint(context, ticket)),
        ),
      if (ticket.isOpen && widget.canDiscard)
        FItem(
          prefix: Icon(FIcons.trash2, size: Sizes.icon, color: theme.colors.destructive),
          title: Text(l10n.discardTicket, style: destructiveStyle),
          onPress: () => _pick(widget.onDiscard),
        )
      else if (ticket.isOpen && widget.canVoid)
        FItem(
          prefix: Icon(FIcons.ban, size: Sizes.icon, color: theme.colors.destructive),
          title: Text(l10n.voidTicket, style: destructiveStyle),
          onPress: () => _pick(widget.onVoid),
        ),
    ];

    // A phone has no room for the words beside the bill's name: the buttons
    // keep their icons and their size, and say what they are when held
    final compact = context.isCompact;
    Widget action(String label, {required IconData icon, FButtonVariant? variant, VoidCallback? onPress}) => compact
        ? Tooltip(
            message: label,
            child: SizedBox.square(
              dimension: Sizes.control,
              child: FButton.icon(variant: variant, onPress: onPress, child: Icon(icon, size: Sizes.icon)),
            ),
          )
        : SizedBox(
            height: Sizes.control,
            child: FButton(
              variant: variant,
              mainAxisSize: MainAxisSize.min,
              onPress: onPress,
              prefix: Icon(icon, size: Sizes.icon),
              child: Text(label, style: theme.type.button),
            ),
          );

    return Row(
      children: [
        SizedBox.square(
          dimension: Sizes.control,
          child: FButton.icon(
            variant: FButtonVariant.ghost,
            onPress: () => context.go(widget.backTo),
            child: Icon(FIcons.arrowLeft, size: Sizes.iconNav),
          ),
        ),
        const SizedBox(width: Sizes.gapSm),
        Expanded(
          child: Text.rich(
            TextSpan(
              text: widget.title,
              style: theme.type.title,
              children: [
                TextSpan(
                  text: '  ${hashNumber(ticket.id)}',
                  style: theme.type.body.copyWith(
                    fontWeight: FontWeight.w500,
                    color: theme.colors.mutedForeground,
                    fontFeatures: const [FontFeature.tabularFigures()],
                  ),
                ),
              ],
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ),
        const SizedBox(width: Sizes.gapSm),
        if (ticket.isSettled)
          FBadge(
            variant: FBadgeVariant.secondary,
            child: Text(
              ticket.receiptNumber == null
                  ? l10n.settledBadge
                  : '${l10n.settledBadge} · ${l10n.receiptNumber(ticket.receiptNumber!)}',
              style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]),
            ),
          )
        else if (ticket.isVoided)
          FBadge(variant: FBadgeVariant.destructive, child: Text(l10n.voidedBadge))
        else ...[
          // The pad, pointed at this bill — same flow as a new sale, the
          // money just comes later
          action(l10n.addItems, icon: FIcons.shoppingCart, onPress: () => context.go('/sale?ticket=${ticket.id}')),
          const SizedBox(width: Sizes.gapSm),
          action(
            l10n.selectLines,
            icon: FIcons.listChecks,
            variant: widget.selecting ? FButtonVariant.secondary : FButtonVariant.outline,
            onPress: widget.canSelect ? widget.onToggleSelecting : null,
          ),
        ],
        if (menuItems.isNotEmpty) ...[
          const SizedBox(width: Sizes.gapSm),
          FPopoverMenu(
            control: FPopoverControl.managed(controller: _menu),
            menuAnchor: AlignmentDirectional.topEnd,
            childAnchor: AlignmentDirectional.bottomEnd,
            menu: [FItemGroup(children: menuItems)],
            builder: (context, controller, _) => SizedBox.square(
              dimension: Sizes.control,
              child: FButton.icon(
                variant: FButtonVariant.outline,
                onPress: controller.toggle,
                child: const Icon(FIcons.ellipsis, size: Sizes.icon),
              ),
            ),
          ),
        ],
      ],
    );
  }
}
