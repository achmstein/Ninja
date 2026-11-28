import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../l10n/app_localizations.dart';
import '../../catalog/models/catalog_item.dart';
import '../../../core/theme/type_roles.dart';

/// The whole row is the label, so a tap anywhere on it flips the switch:
/// no hunting for the control with a wet thumb
class ItemRow extends StatelessWidget {
  final CatalogItem item;
  final BorderSide rule;

  /// A rule down its end edge: the first of two on a row
  final bool divided;
  final ValueChanged<bool> onChange;

  const ItemRow({super.key, required this.item, required this.rule, required this.onChange, this.divided = false});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final available = item.isAvailable;
    return FTappable(
      onPress: () => onChange(!available),
      builder: (context, states, child) => Container(
        constraints: const BoxConstraints(minHeight: Sizes.header),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: states.contains(FTappableVariant.pressed) ? theme.colors.secondary.withValues(alpha: 0.5) : null,
          border: BorderDirectional(bottom: rule, end: divided ? rule : BorderSide.none),
        ),
        child: child,
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // The name whole: it wraps, it is never cut
                Text(
                  item.name.localized(context),
                  style: theme.type.heading.copyWith(
                    color: available ? null : theme.colors.mutedForeground,
                    decoration: available ? null : TextDecoration.lineThrough,
                  ),
                ),
                // Off is said under the name
                if (!available)
                  Text(l10n.soldOut, style: theme.type.detail.copyWith(color: theme.colors.destructive)),
              ],
            ),
          ),
          const SizedBox(width: 12),
          FSwitch(value: available, onChange: onChange),
        ],
      ),
    );
  }
}
