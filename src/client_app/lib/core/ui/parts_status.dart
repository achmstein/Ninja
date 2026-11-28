import 'package:flutter/material.dart';
import '../motion/motion.dart';
import '../theme/ninja_theme.dart';
import '../theme/theme_provider.dart';

/// primary: the brand's fill; secondary: the accent's; outline: a hairline;
/// destructive: red
enum NinjaBadgeVariant { primary, secondary, outline, destructive }

/// A small label on a thing: its state, a tag
class NinjaBadge extends StatelessWidget {
  final Widget child;
  final NinjaBadgeVariant variant;

  const NinjaBadge({super.key, required this.child, this.variant = NinjaBadgeVariant.primary});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final (fill, ink, line) = switch (variant) {
      NinjaBadgeVariant.primary => (c.primary, c.primaryForeground, null),
      NinjaBadgeVariant.secondary => (c.secondary, c.secondaryForeground, null),
      NinjaBadgeVariant.outline => (Colors.transparent, c.foreground, c.border),
      NinjaBadgeVariant.destructive => (c.destructive, c.destructiveForeground, null),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: ShapeDecoration(
        color: fill,
        shape: StadiumBorder(side: line == null ? BorderSide.none : BorderSide(color: line)),
      ),
      child: DefaultTextStyle.merge(
        style: context.localeText(theme.typography.caption.copyWith(color: ink, fontWeight: FontWeight.w500)),
        maxLines: 1,
        child: IconTheme.merge(data: IconThemeData(size: 12, color: ink), child: child),
      ),
    );
  }
}

/// A word to the customer: an icon in a soft round, a title and a line
/// under it. destructive says something went wrong; plain says it went well
enum NinjaAlertVariant { plain, destructive }

class NinjaAlert extends StatelessWidget {
  final Widget? icon;
  final Widget title;
  final Widget? subtitle;
  final NinjaAlertVariant variant;

  const NinjaAlert({super.key, this.icon, required this.title, this.subtitle, this.variant = NinjaAlertVariant.plain});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final bad = variant == NinjaAlertVariant.destructive;
    final tint = bad ? c.destructive : c.primary;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: tint.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(Ninja.panelRadius)),
      child: Row(
        children: [
          if (icon != null) ...[
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(color: tint.withValues(alpha: 0.16), shape: BoxShape.circle),
              child: IconTheme.merge(data: IconThemeData(size: 20, color: tint), child: icon!),
            ),
            const SizedBox(width: 12),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                DefaultTextStyle.merge(
                  style: context.localeText(theme.typography.body.copyWith(fontWeight: FontWeight.w600, color: bad ? c.destructive : c.foreground)),
                  child: title,
                ),
                if (subtitle != null)
                  DefaultTextStyle.merge(
                    style: context.localeText(theme.typography.caption.copyWith(color: c.foreground.withValues(alpha: 0.75))),
                    child: subtitle!,
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// On or off: the brand's fill when on, the input's when off
class NinjaSwitch extends StatelessWidget {
  final bool value;
  final ValueChanged<bool>? onChange;

  const NinjaSwitch({super.key, required this.value, this.onChange});

  @override
  Widget build(BuildContext context) {
    final c = context.theme.colors;
    final on = value;
    return Semantics(
      toggled: on,
      enabled: onChange != null,
      child: GestureDetector(
        onTap: onChange == null ? null : () => onChange!(!on),
        child: AnimatedOpacity(
          opacity: onChange == null ? 0.5 : 1,
          duration: Motion.fast,
          child: AnimatedContainer(
            duration: Motion.base,
            curve: Motion.enter,
            width: 44,
            height: 26,
            padding: const EdgeInsets.all(3),
            decoration: ShapeDecoration(color: on ? c.primary : c.input, shape: const StadiumBorder()),
            child: AnimatedAlign(
              duration: Motion.base,
              curve: Motion.enter,
              alignment: on ? AlignmentDirectional.centerEnd : AlignmentDirectional.centerStart,
              child: Container(
                width: 20,
                height: 20,
                decoration: BoxDecoration(
                  color: on ? c.primaryForeground : (c.brightness == Brightness.dark ? c.foreground : c.background),
                  shape: BoxShape.circle,
                  boxShadow: const [BoxShadow(color: Color(0x26000000), blurRadius: 2, offset: Offset(0, 1))],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// A person's initial in a round
class NinjaAvatar extends StatelessWidget {
  final double size;
  final Widget child;

  const NinjaAvatar({super.key, this.size = 40, required this.child});

  @override
  Widget build(BuildContext context) {
    final c = context.theme.colors;
    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: c.muted, shape: BoxShape.circle),
      child: DefaultTextStyle.merge(style: TextStyle(color: c.foreground, fontWeight: FontWeight.w700), child: child),
    );
  }
}

/// Nothing here yet: a glyph that floats a little in its tile, what is
/// missing in a line, and the way on
class EmptyState extends StatefulWidget {
  final IconData icon;
  final String title;
  final String? note;
  final Widget? action;

  const EmptyState({super.key, required this.icon, required this.title, this.note, this.action});

  @override
  State<EmptyState> createState() => _EmptyStateState();
}

class _EmptyStateState extends State<EmptyState> with SingleTickerProviderStateMixin {
  late final AnimationController _float = AnimationController(vsync: this, duration: const Duration(milliseconds: 3200));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (reduceMotion(context)) {
      _float.stop();
    } else if (!_float.isAnimating) {
      _float.repeat();
    }
  }

  @override
  void dispose() {
    _float.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 48),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          AnimatedBuilder(
            animation: _float,
            builder: (context, child) => Transform.translate(
              offset: Offset(0, -5 * Curves.easeInOut.transform(1 - (2 * _float.value - 1).abs())),
              child: child,
            ),
            child: Container(
              width: 80,
              height: 80,
              decoration: BoxDecoration(color: c.muted, borderRadius: BorderRadius.circular(Ninja.cardRadius)),
              child: Icon(widget.icon, size: 36, color: c.mutedForeground),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            widget.title,
            textAlign: TextAlign.center,
            style: context.localeText(theme.typography.headline.copyWith(fontWeight: FontWeight.w800, color: c.foreground)),
          ),
          if (widget.note != null) ...[
            const SizedBox(height: 4),
            Text(
              widget.note!,
              textAlign: TextAlign.center,
              style: context.localeText(theme.typography.body.copyWith(color: c.mutedForeground)),
            ),
          ],
          if (widget.action != null) ...[const SizedBox(height: 16), widget.action!],
        ],
      ),
    );
  }
}
