import 'package:flutter/material.dart';
import '../motion/motion.dart';
import '../theme/ninja_theme.dart';
import '../theme/theme_provider.dart';
import 'liquid_pill.dart';
import 'pressable.dart';
export 'parts_tiles.dart';
export 'parts_status.dart';

// The page's building blocks, as client_web draws them
// (components/ninja/page/parts.tsx, tile-row.tsx, notice.tsx, ui/*).

/// The dark slab the dock is made of, for the one thing a page is about
/// (the bill running now, who you are). Set in the slab's own inks.
class SlabCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;

  const SlabCard({super.key, required this.child, this.padding = const EdgeInsets.all(20)});

  /// Whether [context] is on the slab's own colour already (a sheet, the dock, a slab card), where a slab
  /// card has no edge to show
  static bool on(BuildContext context) {
    final c = context.theme.colors;
    return c.background == c.slab;
  }

  @override
  Widget build(BuildContext context) {
    final c = context.theme.colors;
    // On the slab already (the room's sheet, the bills' sheet) a slab card showed only as its padding: what
    // is in it stands flat, in line with what is beside it (the room's request tiles, the sheet's title)
    if (on(context)) return child;
    return Container(
      padding: padding,
      decoration: BoxDecoration(color: c.slab, borderRadius: BorderRadius.circular(Ninja.cardRadius), boxShadow: Ninja.slabShadow),
      child: SlabInk(child: child),
    );
  }
}

/// [child] in the slab's inks: its text the slab's ink, muted text and
/// fills re-tinted from it, as the web's `slab` utility swaps the page's two
/// inks for the slab's
class SlabInk extends StatelessWidget {
  final Widget child;

  const SlabInk({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final ink = c.slabInk;
    final colors = c.copyWith(
      background: c.slab,
      foreground: ink,
      card: c.slab,
      muted: Color.lerp(c.slab, ink, 0.10),
      mutedForeground: Color.lerp(c.slab, ink, 0.60),
      border: Color.lerp(c.slab, ink, 0.16),
    );
    final material = Theme.of(context);
    return Theme(
      data: material.copyWith(extensions: [...material.extensions.values.where((e) => e is! NinjaTheme), theme.copyWith(colors: colors)]),
      child: DefaultTextStyle.merge(style: TextStyle(color: ink), child: IconTheme.merge(data: IconThemeData(color: ink), child: child)),
    );
  }
}

/// A filled card at the slab's corners, for everything else: flat, muted
class Panel extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;

  const Panel({super.key, required this.child, this.padding = const EdgeInsets.all(16)});

  /// Whether this sits on a panel's muted fill: a field there is drawn on the page's colour instead, or it vanishes
  static bool isAround(BuildContext context) => context.dependOnInheritedWidgetOfExactType<_OnPanel>() != null;

  @override
  Widget build(BuildContext context) => Container(
        padding: padding,
        decoration: BoxDecoration(color: context.theme.colors.muted, borderRadius: BorderRadius.circular(Ninja.panelRadius)),
        child: _OnPanel(child: child),
      );
}

class _OnPanel extends InheritedWidget {
  const _OnPanel({required super.child});

  @override
  bool updateShouldNotify(_OnPanel oldWidget) => false;
}

/// A small label over a group of panels or tiles
class SectionLabel extends StatelessWidget {
  final String text;

  const SectionLabel(this.text, {super.key});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return Padding(
      padding: const EdgeInsetsDirectional.only(start: 4, bottom: 8),
      child: Text(
        text,
        style: context.localeText(theme.typography.caption.copyWith(color: theme.colors.mutedForeground, fontWeight: FontWeight.w600)),
      ),
    );
  }
}

/// Two or three choices in one track, the chosen one lifted by the liquid pill
class Segment<T> extends StatelessWidget {
  final List<({T value, Widget label})> options;
  final T value;
  final ValueChanged<T> onChange;

  /// The small one that sits at the end of a tile
  final bool compact;

  const Segment({super.key, required this.options, required this.value, required this.onChange, this.compact = false});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final active = options.indexWhere((o) => o.value == value).clamp(0, options.length - 1);
    return Container(
      height: compact ? 36 : 44,
      padding: const EdgeInsets.all(4),
      decoration: ShapeDecoration(color: c.muted, shape: const StadiumBorder()),
      child: LiquidSlots(
        count: options.length,
        active: active,
        pillHeight: compact ? 28 : 36,
        pill: ShapeDecoration(
          color: c.background,
          shape: const StadiumBorder(),
          shadows: const [BoxShadow(color: Color(0x1F000000), offset: Offset(0, 1), blurRadius: 3)],
        ),
        builder: (context, i, on) => Pressable(
          onTap: () => onChange(options[i].value),
          scale: 0.96,
          child: Center(
            child: AnimatedDefaultTextStyle(
              duration: Motion.base,
              style: context.localeText((compact ? theme.typography.caption : theme.typography.note)
                  .copyWith(fontWeight: FontWeight.w600, color: on ? c.foreground : c.mutedForeground)),
              child: IconTheme.merge(
                data: IconThemeData(size: 16, color: on ? c.foreground : c.mutedForeground),
                child: Padding(padding: EdgeInsets.symmetric(horizontal: compact ? 10 : 12), child: options[i].label),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

/// A page split in two or three, switched by a [Segment] over it
class NinjaTabs extends StatefulWidget {
  final List<({Widget label, Widget child})> tabs;
  final int initial;
  final EdgeInsetsGeometry padding;

  const NinjaTabs({super.key, required this.tabs, this.initial = 0, this.padding = const EdgeInsets.fromLTRB(16, 4, 16, 12)});

  @override
  State<NinjaTabs> createState() => _NinjaTabsState();
}

class _NinjaTabsState extends State<NinjaTabs> {
  late int _index = widget.initial;

  @override
  Widget build(BuildContext context) => Column(
        children: [
          Padding(
            padding: widget.padding,
            child: Segment<int>(
              options: [for (final (i, tab) in widget.tabs.indexed) (value: i, label: tab.label)],
              value: _index,
              onChange: (i) => setState(() => _index = i),
            ),
          ),
          Expanded(child: IndexedStack(index: _index, children: [for (final tab in widget.tabs) tab.child])),
        ],
      );
}
