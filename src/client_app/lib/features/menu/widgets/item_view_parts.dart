import 'dart:ui' show ImageFilter;
import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/brand/brand_style.dart';
import '../../../core/motion/motion.dart';
import '../../../core/providers/locale_provider.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../core/utils/money.dart';
import '../../../l10n/app_localizations.dart';
import '../models/menu_item.dart';

/// An item's photo filling its frame, or the plate on the business's colour
class ItemViewPhoto extends StatelessWidget {
  final MenuItem item;
  final double iconSize;

  const ItemViewPhoto({super.key, required this.item, required this.iconSize});

  @override
  Widget build(BuildContext context) {
    final c = context.theme.colors;
    final plate = ColoredBox(
      color: c.primary,
      child: Center(
        child: Icon(LucideIcons.utensilsCrossed, size: iconSize, color: c.primaryForeground.withValues(alpha: 0.5)),
      ),
    );
    Widget photo = item.pictureUri == null
        ? plate
        : CachedNetworkImage(
            imageUrl: item.pictureUri!,
            fit: BoxFit.cover,
            errorWidget: (_, _, _) => plate,
            placeholder: (_, _) => ColoredBox(color: c.muted),
          );
    if (!item.isAvailable) {
      photo = ColorFiltered(
        colorFilter: const ColorFilter.matrix([0.2126, 0.7152, 0.0722, 0, 0, 0.2126, 0.7152, 0.0722, 0, 0, 0.2126, 0.7152, 0.0722, 0, 0, 0, 0, 0, 1, 0]),
        child: photo,
      );
    }
    return SizedBox.expand(child: photo);
  }
}

class ItemCloseButton extends StatelessWidget {
  final String label;
  final VoidCallback onTap;

  const ItemCloseButton({super.key, required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) => Pressable(
    onTap: onTap,
    scale: 0.92,
    semanticLabel: label,
    child: ClipOval(
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 4, sigmaY: 4),
        child: Container(
          width: 40,
          height: 40,
          color: const Color(0x73000000),
          child: const Icon(LucideIcons.x, size: 20, color: Colors.white),
        ),
      ),
    ),
  );
}

/// The main button: Add at the price, or the question still to answer; its words swap with a short blur
class ItemAddButton extends StatelessWidget {
  final String label;
  final String? total;
  final double value;
  final VoidCallback? onPress;

  const ItemAddButton({super.key, required this.label, required this.total, required this.value, required this.onPress});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final style = context.localeText(theme.typography.body.copyWith(color: c.primaryForeground, fontWeight: FontWeight.w700));
    return Pressable(
      onTap: onPress,
      scale: 0.98,
      child: AnimatedOpacity(
        opacity: onPress == null ? 0.5 : 1,
        duration: Motion.fast,
        child: Container(
          height: 48,
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: ShapeDecoration(color: c.primary, shape: const StadiumBorder()),
          child: Row(
            children: [
              Expanded(
                child: BlurSwap(
                  child: Text(label, key: ValueKey(label), maxLines: 1, overflow: TextOverflow.ellipsis, style: style),
                ),
              ),
              if (total != null) ...[const SizedBox(width: 8), RollingNumber(total!, value: value, style: style)],
            ],
          ),
        ),
      ),
    );
  }
}

/// One question: its name (and whether it must be answered) over its
/// options as pills that fill when picked, with what each adds. Sent to by
/// the button, it glows a moment.
class ItemQuestion extends ConsumerWidget {
  final ItemCustomization customization;
  final List<int> picked;
  final int flash;
  final ValueChanged<int> onPick;

  const ItemQuestion({super.key, required this.customization, required this.picked, required this.flash, required this.onPick});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final locale = ref.watch(localeProvider);
    final money = ref.watch(moneyProvider);
    final unanswered = customization.isRequired && picked.isEmpty;
    final nameStyle = BrandStyle.of(context).heading(context, theme.typography.name.copyWith(color: c.foreground));

    final block = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.baseline,
          textBaseline: TextBaseline.alphabetic,
          children: [
            Expanded(
              child: Text(customization.name.getText(locale), style: nameStyle.copyWith(fontSize: theme.typography.name.fontSize)),
            ),
            const SizedBox(width: 12),
            Text(
              customization.isRequired ? l10n.required : l10n.ninjaOptional,
              style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w500, color: unanswered ? c.destructive : c.mutedForeground)),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final option in customization.options)
              ItemOptionPill(
                name: option.name.getText(locale),
                extra: option.isOutOfStock
                    ? l10n.outOfStock
                    : option.priceAdjustment > 0
                    ? '+${money(option.priceAdjustment)}'
                    : null,
                on: picked.contains(option.id),
                onTap: option.isOutOfStock ? null : () => onPick(option.id),
              ),
          ],
        ),
      ],
    );

    return Stack(
      clipBehavior: Clip.none,
      children: [
        block,
        // The glow: a ring that lights and fades, keyed so each send lights it again
        if (flash > 0)
          Positioned(
            left: -8,
            right: -8,
            top: -8,
            bottom: -8,
            child: IgnorePointer(
              child: ItemGlow(key: ValueKey(flash), color: c.primary),
            ),
          ),
      ],
    );
  }
}

class ItemGlow extends StatefulWidget {
  final Color color;

  const ItemGlow({super.key, required this.color});

  @override
  State<ItemGlow> createState() => _ItemGlowState();
}

class _ItemGlowState extends State<ItemGlow> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1550))..forward();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: _c,
    builder: (context, _) {
      // Lit for a beat, then fading
      final t = ((_c.value * 1550 - 350) / 1200).clamp(0.0, 1.0);
      return DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(Ninja.panelRadius),
          border: Border.all(color: widget.color.withValues(alpha: 1 - Motion.exit.transform(t)), width: 2),
        ),
      );
    },
  );
}

class ItemOptionPill extends StatelessWidget {
  final String name;
  final String? extra;
  final bool on;
  final VoidCallback? onTap;

  const ItemOptionPill({super.key, required this.name, required this.extra, required this.on, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final ink = on ? c.primaryForeground : c.foreground;
    return Pressable(
      onTap: onTap,
      scale: 0.97,
      child: Opacity(
        opacity: onTap == null ? 0.4 : 1,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          constraints: const BoxConstraints(minHeight: 40),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
          decoration: BoxDecoration(color: on ? c.primary : c.muted, borderRadius: BorderRadius.circular(Ninja.tileRadius)),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Flexible(
                child: Text(
                  name,
                  style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w600, color: ink, height: 1.3)),
                ),
              ),
              if (extra != null) ...[
                const SizedBox(width: 6),
                Text(
                  extra!,
                  style: context.localeText(theme.typography.caption.copyWith(color: ink.withValues(alpha: 0.75), fontFeatures: NinjaTypography.tabular)),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// What goes well with the item: a small card each, in the business's
/// order, sideways when there are more than fit. A pick says where its
/// card's photo is on screen, for its flight.
class GoesWellWith extends ConsumerStatefulWidget {
  final List<MenuItem> items;
  final void Function(MenuItem item, Rect? photo) onPick;

  const GoesWellWith({super.key, required this.items, required this.onPick});

  @override
  ConsumerState<GoesWellWith> createState() => _GoesWellWithStateImpl();
}

class _GoesWellWithStateImpl extends ConsumerState<GoesWellWith> {
  final _photos = <int, GlobalKey>{};

  Rect? _photoOf(MenuItem item) {
    final box = _photos[item.id]?.currentContext?.findRenderObject() as RenderBox?;
    if (box == null || !box.attached || !box.hasSize) return null;
    return box.localToGlobal(Offset.zero) & box.size;
  }

  @override
  Widget build(BuildContext context) {
    final items = widget.items;
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final locale = ref.watch(localeProvider);
    final money = ref.watch(moneyProvider);
    final nameStyle = BrandStyle.of(context).heading(context, theme.typography.name.copyWith(color: c.foreground));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(l10n.goesWellWith, style: nameStyle.copyWith(fontSize: theme.typography.name.fontSize)),
        const SizedBox(height: 10),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          clipBehavior: Clip.none,
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (final (i, item) in items.indexed) ...[
                if (i > 0) const SizedBox(width: 10),
                Pressable(
                  onTap: () => widget.onPick(item, _photoOf(item)),
                  scale: 0.98,
                  semanticLabel: l10n.addSuggestion(item.name.getText(locale)),
                  child: Container(
                    width: 144,
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(color: c.muted.withValues(alpha: 0.6), borderRadius: BorderRadius.circular(Ninja.tileRadius)),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        AspectRatio(
                          key: _photos.putIfAbsent(item.id, GlobalKey.new),
                          aspectRatio: 4 / 3,
                          child: ItemViewPhoto(item: item, iconSize: 24),
                        ),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          child: Row(
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      item.name.getText(locale),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w500, color: c.foreground)),
                                    ),
                                    Text(
                                      money(item.effectivePrice),
                                      style: context.localeText(
                                        theme.typography.caption.copyWith(color: c.mutedForeground, fontFeatures: NinjaTypography.tabular),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(width: 8),
                              Container(
                                width: 28,
                                height: 28,
                                decoration: BoxDecoration(color: c.primary, shape: BoxShape.circle),
                                child: Icon(LucideIcons.plus, size: 16, color: c.primaryForeground),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }
}
