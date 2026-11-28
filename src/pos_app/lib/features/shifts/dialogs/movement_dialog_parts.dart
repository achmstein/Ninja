import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/models/money.dart';
import '../../../core/network/api_errors.dart';
import '../../../l10n/app_localizations.dart';
import '../models/shift.dart';
import '../providers/shifts_provider.dart';
import '../data/till_picks_repository.dart';
import '../../../core/theme/type_roles.dart';

class Label extends StatelessWidget {
  final String text;
  const Label(this.text, {super.key});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Text(text, style: theme.type.detail.copyWith(fontWeight: FontWeight.w500));
  }
}

/// Equal-width buttons in rows of [columns], each [height] high
class ButtonGrid extends StatelessWidget {
  final int columns;
  final double height;
  final List<Widget> children;
  const ButtonGrid({super.key, required this.columns, required this.children, this.height = 48});

  @override
  Widget build(BuildContext context) {
    final rows = <List<Widget>>[];
    for (var i = 0; i < children.length; i += columns) {
      rows.add(children.sublist(i, (i + columns).clamp(0, children.length)));
    }
    return Column(
      children: [
        for (final (r, row) in rows.indexed) ...[
          if (r > 0) const SizedBox(height: 8),
          Row(
            children: [
              for (var c = 0; c < columns; c++) ...[
                if (c > 0) const SizedBox(width: 8),
                Expanded(
                  child: c < row.length ? SizedBox(height: height, child: row[c]) : const SizedBox.shrink(),
                ),
              ],
            ],
          ),
        ],
      ],
    );
  }
}

/// The list behind a kind: one name a row, scrolling past a few rows, with
/// what the business owes at the end of the row where that is the counter's
/// business (a daily worker's wage, a supplier's tab).
class PickList extends ConsumerWidget {
  final MovementPick pick;
  final TillPick? picked;
  final bool disabled;
  final ValueChanged<TillPick> onPick;

  const PickList({super.key, required this.pick, required this.picked, required this.disabled, required this.onPick});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final muted = theme.type.detail.copyWith(color: theme.colors.mutedForeground);
    final list = ref.watch(tillPicksProvider(pick));

    return list.when(
      loading: () => const Padding(
        padding: EdgeInsets.symmetric(vertical: 16),
        child: Center(child: SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2))),
      ),
      error: (e, _) => Text(describeError(e, l10n), style: muted.copyWith(color: theme.colors.destructive)),
      data: (items) {
        if (items.isEmpty) {
          return Text(l10n.none, style: muted);
        }
        // Four and a half rows: the cut row says there is more to scroll
        return ConstrainedBox(
          constraints: const BoxConstraints(maxHeight: 4.5 * 44 + 4 * 8),
          child: SingleChildScrollView(
            child: ButtonGrid(
              columns: 1,
              height: Sizes.control,
              children: [
                for (final item in items)
                  PickButton(
                    item: item,
                    selected: picked?.id == item.id,
                    onPress: disabled ? null : () => onPick(item),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class PickButton extends StatelessWidget {
  final TillPick item;
  final bool selected;
  final VoidCallback? onPress;

  const PickButton({super.key, required this.item, required this.selected, required this.onPress});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final balance = item.balance ?? 0;
    // Owed to them reads as the plain amount; a negative balance is money
    // they owe the business — flagged, the way the payroll page shows it
    final hint = balance == 0
        ? null
        : balance < 0
        ? l10n.owesAmount(money(context, -balance))
        : money(context, balance);
    final hintColor = selected
        ? theme.colors.primaryForeground.withValues(alpha: 0.8)
        : balance < 0
        ? theme.colors.destructive
        : theme.colors.mutedForeground;
    return CellButton(
      selected: selected,
      onPress: onPress,
      child: Row(
        children: [
          Expanded(
            child: Text(
              item.name.localized(context),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: theme.type.button.copyWith(fontWeight: selected ? FontWeight.w600 : null),
            ),
          ),
          if (hint != null) ...[
            const SizedBox(width: 8),
            // Kept whole at the row's end; the name gives way to it
            Text(
              hint,
              maxLines: 1,
              style: theme.type.caption.copyWith(
                color: hintColor,
                fontFeatures: const [FontFeature.tabularFigures()],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// A grid cell's button. `FButton` lays its label out unbounded, so a long
/// name would overflow the cell instead of truncating; `raw` gives the
/// content the cell's width, with the button's own padding and text colour
/// applied here by hand.
class CellButton extends StatelessWidget {
  final bool selected;
  final VoidCallback? onPress;
  final Widget child;

  const CellButton({super.key, required this.selected, required this.onPress, required this.child});

  @override
  Widget build(BuildContext context) {
    return FButton.raw(
      variant: selected ? null : FButtonVariant.outline,
      onPress: onPress,
      child: Builder(
        builder: (context) {
          final FButtonData(style: FButtonStyle(:contentStyle), :variants) = FButtonData.of(context);
          return Padding(
            padding: contentStyle.padding,
            child: DefaultTextStyle.merge(style: contentStyle.textStyle.resolve(variants), child: child),
          );
        },
      ),
    );
  }
}
