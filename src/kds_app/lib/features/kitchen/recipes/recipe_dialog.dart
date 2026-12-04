import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../l10n/app_localizations.dart';
import '../models/kitchen_order.dart';
import 'recipes.dart';

/// The book on an item that has a recipe: tapped, the recipe for that very line opens. Nothing for an
/// item without one, or before the list of them has come
class RecipeButton extends ConsumerWidget {
  final KitchenOrderItem item;
  const RecipeButton({super.key, required this.item});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final id = item.productId;
    final has = id != null && (ref.watch(recipeItemsProvider).value?.contains(id) ?? false);
    if (!has || item.isCancelled) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsetsDirectional.only(start: 8),
      child: SizedBox.square(
        dimension: 32,
        child: FButton.icon(
          variant: FButtonVariant.ghost,
          onPress: () => showRecipeDialog(context, item),
          child: Icon(FIcons.bookOpen, size: Sizes.iconSmall, color: context.theme.colors.mutedForeground),
        ),
      ),
    );
  }
}

Future<void> showRecipeDialog(BuildContext context, KitchenOrderItem item) {
  final size = MediaQuery.sizeOf(context);
  return showFDialog<void>(
    context: context,
    useRootNavigator: true,
    builder: (context, style, animation) => FDialog.raw(
      style: style,
      animation: animation,
      constraints: BoxConstraints(maxWidth: size.width.clamp(0, 520), maxHeight: size.height * 0.85),
      builder: (context, _) => _RecipeDialog(item: item),
    ),
  );
}

/// The line's recipe: how many and what, its choices under it, then each ingredient with how much,
/// already for those choices and that count
class _RecipeDialog extends ConsumerWidget {
  final KitchenOrderItem item;
  const _RecipeDialog({required this.item});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final arabic = Localizations.localeOf(context).languageCode == 'ar';
    final units = item.unitsToMake > 0 ? item.unitsToMake : item.units;
    final recipe = ref.watch(lineRecipeProvider((itemId: item.productId!, options: item.optionIds.join(','), units: units)));
    final muted = theme.colors.mutedForeground;

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsetsDirectional.fromSTEB(16, 12, 8, 12),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '$units× ${item.productName.localized(context)}',
                      style: theme.typography.heading.copyWith(fontWeight: FontWeight.w700),
                    ),
                    if (item.customizationsDescription != null)
                      Text(item.customizationsDescription!.localized(context), style: theme.typography.body.copyWith(color: muted)),
                  ],
                ),
              ),
              SizedBox.square(
                dimension: Sizes.control,
                child: FButton.icon(
                  variant: FButtonVariant.ghost,
                  onPress: () => Navigator.of(context, rootNavigator: true).pop(),
                  child: const Icon(FIcons.x, size: Sizes.iconNav),
                ),
              ),
            ],
          ),
        ),
        Container(height: 1, color: theme.colors.border),
        Flexible(
          child: recipe.when(
            loading: () => const Padding(
              padding: EdgeInsets.all(32),
              child: Center(child: CircularProgressIndicator()),
            ),
            error: (_, _) => Padding(
              padding: const EdgeInsets.all(24),
              child: Text(
                l10n.recipeUnavailable,
                style: theme.typography.body.copyWith(color: muted),
                textAlign: TextAlign.center,
              ),
            ),
            data: (lines) => lines.isEmpty
                ? Padding(
                    padding: const EdgeInsets.all(24),
                    child: Text(
                      l10n.recipeUnavailable,
                      style: theme.typography.body.copyWith(color: muted),
                      textAlign: TextAlign.center,
                    ),
                  )
                : ListView.separated(
                    shrinkWrap: true,
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                    itemCount: lines.length,
                    separatorBuilder: (_, _) => Container(height: 1, color: theme.colors.border),
                    itemBuilder: (context, i) {
                      final line = lines[i];
                      final (amount, unit) = cookAmount(line.quantity, line.unit, arabic: arabic);
                      return Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: Row(
                          children: [
                            Expanded(child: Text(line.name.localized(context), style: theme.typography.title)),
                            const SizedBox(width: 12),
                            Text.rich(
                              TextSpan(
                                children: [
                                  TextSpan(
                                    text: amount,
                                    style: theme.typography.title.copyWith(fontWeight: FontWeight.w700),
                                  ),
                                  TextSpan(
                                    text: ' $unit',
                                    style: theme.typography.body.copyWith(color: muted),
                                  ),
                                ],
                              ),
                              style: const TextStyle(fontFeatures: [FontFeature.tabularFigures()]),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ),
      ],
    );
  }
}
