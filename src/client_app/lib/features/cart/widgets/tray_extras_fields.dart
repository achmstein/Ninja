import 'tray_extras.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/motion/motion.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/ui/ui.dart';
import '../../../l10n/app_localizations.dart';
import '../application/cart_service.dart';
import '../application/promo_service.dart';

/// The code, typed and applied in one line; applied, the pill carries it and here it can be taken off
class TrayPromoField extends ConsumerStatefulWidget {
  final TextEditingController controller;
  final VoidCallback onDone;

  const TrayPromoField({super.key, required this.controller, required this.onDone});

  @override
  ConsumerState<TrayPromoField> createState() => _TrayPromoFieldState();
}

class _TrayPromoFieldState extends ConsumerState<TrayPromoField> {
  void _apply() {
    final typed = widget.controller.text.trim().toUpperCase();
    if (typed.isEmpty) return;
    FocusScope.of(context).unfocus();
    ref.read(promoProvider.notifier).apply(typed, ref.read(cartTotalProvider));
    widget.onDone();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final promo = ref.watch(promoProvider);
    if (promo.code != null) {
      return Container(
        padding: const EdgeInsetsDirectional.fromSTEB(16, 6, 8, 6),
        decoration: extrasWell(context),
        child: Row(
          children: [
            Expanded(
              child: Text(promo.code!, style: theme.typography.note.copyWith(fontWeight: FontWeight.w700, letterSpacing: 0.6, color: c.foreground)),
            ),
            if (promo.checking)
              SizedBox.square(dimension: 16, child: CircularProgressIndicator(strokeWidth: 2, color: c.foreground.withValues(alpha: 0.6)))
            else
              TrayRound(
                icon: LucideIcons.x,
                label: l10n.removePromo,
                onTap: () {
                  ref.read(promoProvider.notifier).clear();
                  widget.controller.clear();
                },
              ),
          ],
        ),
      );
    }
    return Container(
      padding: const EdgeInsetsDirectional.fromSTEB(16, 6, 6, 6),
      decoration: extrasWell(context),
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: widget.controller,
              autofocus: true,
              textCapitalization: TextCapitalization.characters,
              autocorrect: false,
              onSubmitted: (_) => _apply(),
              onChanged: (_) => setState(() {}),
              style: context.localeText(TextStyle(fontSize: 16, color: c.foreground)),
              cursorColor: c.foreground,
              decoration: InputDecoration(
                hintText: l10n.promoCode,
                hintStyle: context.localeText(TextStyle(fontSize: 16, color: c.foreground.withValues(alpha: 0.5))),
                border: InputBorder.none,
                isDense: true,
              ),
            ),
          ),
          TrayInkPill(label: l10n.apply, onTap: widget.controller.text.trim().isEmpty ? null : _apply),
        ],
      ),
    );
  }
}

/// Points off the order, in steps: less and more either side of how many,
/// and a way to use as many as the order takes. None is the same as not using them.
class TrayPointsField extends ConsumerWidget {
  final int max;
  final int balance;

  const TrayPointsField({super.key, required this.max, required this.balance});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final theme = context.theme;
    final c = theme.colors;
    final count = ref.watch(loyaltyRedemptionProvider).pointsToRedeem;
    final redemption = ref.read(loyaltyRedemptionProvider.notifier);
    void set(int next) {
      final clamped = next.clamp(0, max);
      if (clamped == 0) {
        redemption.toggleUsePoints(false, max);
      } else {
        if (!ref.read(loyaltyRedemptionProvider).usePoints) redemption.toggleUsePoints(true, clamped);
        redemption.setPointsToRedeem(clamped);
      }
    }

    final all = count >= max;
    return Container(
      padding: const EdgeInsets.all(6),
      decoration: extrasWell(context),
      child: Row(
        children: [
          TrayRound(icon: LucideIcons.minus, label: l10n.ninjaLess, onTap: count <= 0 ? null : () => set(count - pointsStep)),
          Expanded(
            child: Column(
              children: [
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    RollingNumber('$count', style: theme.typography.note.copyWith(fontWeight: FontWeight.w700, color: c.foreground)),
                    Text(' ${l10n.pts}', style: context.localeText(theme.typography.note.copyWith(fontWeight: FontWeight.w700, color: c.foreground))),
                  ],
                ),
                Text(
                  l10n.ninjaPointsOf('$balance'),
                  style: context.localeText(theme.typography.micro.copyWith(color: c.foreground.withValues(alpha: 0.6))),
                ),
              ],
            ),
          ),
          TrayRound(icon: LucideIcons.plus, label: l10n.ninjaMore, onTap: all ? null : () => set(count + pointsStep)),
          const SizedBox(width: 8),
          TrayInkPill(label: l10n.ninjaUseAllPoints, onTap: all ? null : () => set(max)),
        ],
      ),
    );
  }
}

class TrayRound extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  const TrayRound({super.key, required this.icon, required this.label, this.onTap});

  @override
  Widget build(BuildContext context) {
    final ink = context.theme.colors.foreground;
    return Pressable(
      onTap: onTap,
      scale: 0.92,
      semanticLabel: label,
      child: Opacity(
        opacity: onTap == null ? 0.3 : 1,
        child: Container(
          width: 36,
          height: 36,
          decoration: BoxDecoration(color: ink.withValues(alpha: 0.15), shape: BoxShape.circle),
          child: Icon(icon, size: 16, color: ink),
        ),
      ),
    );
  }
}

/// The ink's own pill: the slab's ink as the fill, the slab as the text
class TrayInkPill extends StatelessWidget {
  final String label;
  final VoidCallback? onTap;

  const TrayInkPill({super.key, required this.label, this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    return Pressable(
      onTap: onTap,
      child: Opacity(
        opacity: onTap == null ? 0.4 : 1,
        child: Container(
          height: 36,
          padding: const EdgeInsets.symmetric(horizontal: 14),
          alignment: Alignment.center,
          decoration: ShapeDecoration(color: c.foreground, shape: const StadiumBorder()),
          child: Text(label, style: context.localeText(theme.typography.caption.copyWith(color: c.background, fontWeight: FontWeight.w700))),
        ),
      ),
    );
  }
}
