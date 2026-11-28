import 'package:flutter/material.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import '../motion/motion.dart';
import '../theme/ninja_theme.dart';
import '../theme/theme_provider.dart';

/// Rows straight on the page: no fill and no shadow, a hairline between
/// them from the label, not under the icon
class TileGroup extends StatelessWidget {
  final List<Widget> children;

  const TileGroup({super.key, required this.children});

  @override
  Widget build(BuildContext context) {
    final line = context.theme.colors.border.withValues(alpha: 0.6);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (i, child) in children.indexed)
          if (i == 0)
            child
          else
            DecoratedBox(
              position: DecorationPosition.foreground,
              decoration: _Hairline(line),
              child: child,
            ),
      ],
    );
  }
}

class _Hairline extends Decoration {
  final Color color;

  const _Hairline(this.color);

  @override
  BoxPainter createBoxPainter([VoidCallback? onChanged]) => _HairlinePainter(color);
}

class _HairlinePainter extends BoxPainter {
  final Color color;

  _HairlinePainter(this.color);

  @override
  void paint(Canvas canvas, Offset offset, ImageConfiguration configuration) {
    final size = configuration.size!;
    final rtl = configuration.textDirection == TextDirection.rtl;
    // From the label (past the 36 px icon and its gap), to 8 px short of the end
    const start = 56.0, end = 8.0;
    final left = offset.dx + (rtl ? end : start);
    final right = offset.dx + size.width - (rtl ? start : end);
    canvas.drawLine(Offset(left, offset.dy), Offset(right, offset.dy), Paint()..color = color..strokeWidth = 1);
  }
}

/// One row of a [TileGroup]: an icon in a soft round, a label (and a line
/// under it), the row's current setting and a chevron, or a [trailing]
/// control in its place. A press shades the row; nothing jumps.
class NinjaTile extends StatefulWidget {
  final IconData? icon;
  final Widget title;
  final Widget? subtitle;

  /// The row's current setting, before the chevron
  final Widget? value;

  /// In place of the chevron: a switch, a segment. Null draws the chevron on a
  /// row that opens something, nothing on one that does not
  final Widget? trailing;
  final VoidCallback? onPress;
  final bool destructive;

  const NinjaTile({
    super.key,
    this.icon,
    required this.title,
    this.subtitle,
    this.value,
    this.trailing,
    this.onPress,
    this.destructive = false,
  });

  @override
  State<NinjaTile> createState() => _NinjaTileState();
}

class _NinjaTileState extends State<NinjaTile> {
  bool _down = false;

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final ink = widget.destructive ? c.destructive : c.foreground;
    final chevron = Icon(
      Directionality.of(context) == TextDirection.rtl ? LucideIcons.chevronLeft : LucideIcons.chevronRight,
      size: 16,
      color: widget.destructive ? c.destructive : c.mutedForeground,
    );
    final row = AnimatedContainer(
      duration: Motion.fast,
      constraints: const BoxConstraints(minHeight: 64),
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
      decoration: BoxDecoration(
        color: _down ? c.foreground.withValues(alpha: 0.06) : Colors.transparent,
        borderRadius: BorderRadius.circular(Ninja.tileRadius),
      ),
      child: Row(
        children: [
          if (widget.icon != null) ...[
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: widget.destructive ? c.destructive.withValues(alpha: 0.1) : c.muted,
                shape: BoxShape.circle,
              ),
              child: Icon(widget.icon, size: 18, color: ink),
            ),
            const SizedBox(width: 12),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                DefaultTextStyle.merge(
                  style: context.localeText(theme.typography.body.copyWith(fontWeight: FontWeight.w600, color: ink)),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  child: widget.title,
                ),
                if (widget.subtitle != null)
                  DefaultTextStyle.merge(
                    style: context.localeText(theme.typography.caption.copyWith(color: c.mutedForeground)),
                    child: widget.subtitle!,
                  ),
              ],
            ),
          ),
          if (widget.value != null) ...[
            const SizedBox(width: 8),
            DefaultTextStyle.merge(
              style: context.localeText(theme.typography.caption.copyWith(color: c.mutedForeground)),
              child: widget.value!,
            ),
          ],
          if (widget.trailing != null) ...[
            const SizedBox(width: 8),
            widget.trailing!,
          ] else if (widget.onPress != null) ...[
            const SizedBox(width: 8),
            chevron,
          ],
        ],
      ),
    );
    if (widget.onPress == null) return row;
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: widget.onPress,
        onTapDown: (_) => setState(() => _down = true),
        onTapUp: (_) => setState(() => _down = false),
        onTapCancel: () => setState(() => _down = false),
        child: row,
      ),
    );
  }
}
