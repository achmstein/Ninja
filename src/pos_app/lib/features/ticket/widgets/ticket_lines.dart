import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../customers/dialogs/customer_card_dialog.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/models/money.dart';
import 'package:ninja_app_core/theme/app_theme.dart';
import '../../../core/widgets/paid_tag.dart';
import '../../../l10n/app_localizations.dart';
import '../../sale/bill_lines.dart';
import '../../tickets/models/ticket_detail.dart';
import '../cancelled_line.dart';
import '../../../core/theme/type_roles.dart';
import '../lines.dart';

class BillGroupHeading extends StatelessWidget {
  final String name;
  final double total;

  /// An account holder: the name opens their card
  final String? customerId;

  const BillGroupHeading({super.key, required this.name, required this.total, this.customerId});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final id = customerId;
    final label = Text(name,
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: theme.type.heading);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: theme.colors.muted.withValues(alpha: 0.5),
        borderRadius: BorderRadius.circular(Sizes.radius),
      ),
      child: Row(
        children: [
          Icon(FIcons.user, size: Sizes.iconSmall, color: theme.colors.foreground),
          const SizedBox(width: 8),
          Expanded(
            child: id != null && id.isNotEmpty
                ? FTappable(onPress: () => showCustomerCard(context, id: id, name: name), child: label)
                : label,
          ),
          const SizedBox(width: 8),
          Text(money(context, total),
              style: theme.type.body.copyWith(fontFeatures: const [FontFeature.tabularFigures()])),
        ],
      ),
    );
  }
}

class BillLineList extends StatelessWidget {
  final List<TicketLineView> lines;
  final bool selecting;
  final Set<int> selected;
  final ValueChanged<int> onToggle;

  /// Orders just confirmed by the server, whose lines tick for a moment
  final Set<int> landed;

  const BillLineList(
      {super.key, required this.lines, required this.selecting, required this.selected, required this.onToggle, this.landed = const {}});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (index, line) in lines.indexed) ...[
          if (index > 0) Container(height: 1, color: theme.colors.border),
          _LineRow(
            line: line,
            // The room's time is the room's, and what a part payment paid for is done
            selectable: selecting && pickableLine(line),
            selected: selected.contains(line.id),
            onToggle: () => onToggle(line.id),
            landed: landed.contains(line.orderId),
          ),
        ],
      ],
    );
  }
}

class _LineRow extends StatelessWidget {
  final TicketLineView line;
  final bool selectable;
  final bool selected;
  final VoidCallback onToggle;

  /// Just confirmed by the server: it fades up from how it was shown on its way, ticked
  final bool landed;

  const _LineRow(
      {required this.line, required this.selectable, required this.selected, required this.onToggle, this.landed = false});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final negative = line.total < 0;
    final emerald = AppColors.emerald(theme.colors.brightness);
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final details = line.details?.localized(context);

    final content = Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (selectable) ...[
          Container(
            width: 24,
            height: 24,
            margin: const EdgeInsets.only(top: 2),
            decoration: BoxDecoration(
              color: selected ? theme.colors.primary : null,
              border: Border.all(color: selected ? theme.colors.primary : theme.colors.border),
              borderRadius: BorderRadius.circular(6),
            ),
            child: selected ? Icon(FIcons.check, size: Sizes.iconSmall, color: theme.colors.primaryForeground) : null,
          ),
          const SizedBox(width: 12),
        ],
        Expanded(
          child: PaidDim(
            paid: line.paid,
            child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                line.description?.localized(context) ?? '',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: theme.type.body.copyWith(
                  fontWeight: FontWeight.w500,
                  color: negative ? emerald : (line.cancelledWhole ? theme.colors.mutedForeground : null),
                  decoration: line.cancelledWhole ? TextDecoration.lineThrough : null,
                  decorationColor: theme.colors.mutedForeground,
                ),
              ),
              if (details != null && details.isNotEmpty)
                Text(details, maxLines: 1, overflow: TextOverflow.ellipsis, style: muted),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Flexible(
                    child: Text(
                      line.discount > 0
                          ? '${_qty(line.qty)} × ${money(context, line.unitPrice)} − ${money(context, line.discount)} (${l10n.discount})'
                          : '${_qty(line.qty)} × ${money(context, line.unitPrice)}',
                      style: muted.copyWith(fontFeatures: const [FontFeature.tabularFigures()]),
                    ),
                  ),
                ],
              ),
              // Items of it cancelled while the bill was open: how many and why, in red
              if (line.isCancelled) CancelledNote(line),
            ],
          ),
          ),
        ),
        const SizedBox(width: 12),
        // Taken earlier as a part payment: on the bill, not in what is left to pay
        if (line.paid) ...[
          const Padding(padding: EdgeInsets.only(top: 3), child: PaidTag()),
          const SizedBox(width: 8),
        ],
        PaidDim(
          paid: line.paid,
          child: Text(
            money(context, line.total),
            style: theme.type.heading.copyWith(
              color: negative ? emerald : null,
              fontFeatures: const [FontFeature.tabularFigures()],
            ),
          ),
        ),
      ],
    );

    final box = Container(
      constraints: const BoxConstraints(minHeight: Sizes.control),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: selected ? theme.colors.secondary : null,
        borderRadius: BorderRadius.circular(Sizes.radius),
      ),
      child: content,
    );
    if (selectable) return FTappable(onPress: onToggle, child: box);
    if (!landed) return box;
    // Just in: it stops breathing (core/sending) and a soft tint behind it
    // fades out, so the eye finds what was added; no mark to read
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 1, end: 0),
      duration: const Duration(milliseconds: 1200),
      curve: Curves.easeOut,
      builder: (context, t, child) => DecoratedBox(
        decoration: BoxDecoration(
          color: theme.colors.primary.withValues(alpha: 0.08 * t),
          borderRadius: BorderRadius.circular(Sizes.radius),
        ),
        child: child,
      ),
      child: box,
    );
  }

  static String _qty(double qty) =>
      qty == qty.roundToDouble() ? qty.toStringAsFixed(0) : qty.toString();
}

/// A shared bill: one heading per person, each with its own subtotal, so the
/// cashier can read (and split) who owes what. Lines nobody was named for
/// stay together under the place's own heading ([location]).
class BillLineGroups extends StatelessWidget {
  final List<LineGroup> groups;
  final String location;
  /// The lines as the list shows them: merged when alike, apart while choosing
  final List<TicketLineView> Function(List<TicketLineView>) shown;
  final bool selecting;
  final Set<int> selected;
  final ValueChanged<int> onToggle;
  final Set<int> landed;

  const BillLineGroups({
    super.key,
    required this.groups,
    required this.location,
    required this.shown,
    required this.selecting,
    required this.selected,
    required this.onToggle,
    required this.landed,
  });

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (index, group) in groups.indexed) ...[
          if (index > 0) const SizedBox(height: Sizes.gapLg),
          BillGroupHeading(
            name: group.name ?? (group.unattributed ? location : l10n.guest),
            total: group.total,
            customerId: group.lines.isNotEmpty ? group.lines.first.customerId : null,
          ),
          BillLineList(
            lines: shown(group.lines),
            selecting: selecting,
            selected: selected,
            onToggle: onToggle,
            landed: landed,
          ),
        ],
      ],
    );
  }
}
