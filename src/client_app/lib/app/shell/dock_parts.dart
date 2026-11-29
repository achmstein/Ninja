import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import '../../core/motion/motion.dart';
import '../../core/shell/live_visit.dart';
import '../../core/theme/theme_provider.dart';
import '../../core/ui/ui.dart';
import '../../features/cart/widgets/tray.dart';
import 'main_scaffold.dart';

/// The dock's grab handle on its row: every row of the dock has it. On the
/// tray's it fades as the order rises, whose own edge then carries one.
class DockHandle extends StatelessWidget {
  final TrayMotion? motion;

  const DockHandle({super.key, this.motion});

  @override
  Widget build(BuildContext context) {
    final bar = Container(
      width: 36,
      height: 4,
      decoration: BoxDecoration(color: context.theme.colors.foreground.withValues(alpha: 0.3), borderRadius: BorderRadius.circular(2)),
    );
    return Positioned(
      top: 6,
      left: 0,
      right: 0,
      child: IgnorePointer(
        child: Center(
          child: motion == null
              ? bar
              : AnimatedBuilder(
                  animation: motion!,
                  builder: (context, child) => Opacity(opacity: (1 - motion!.value * 4).clamp(0.0, 1.0), child: child),
                  child: bar,
                ),
        ),
      ),
    );
  }
}

/// The app's tabs as the Ninja style draws them: a row inside the dark dock,
/// the active tab lifted by the liquid pill, its icon lifting a touch as the
/// pill slides under it
class DockTabs extends StatelessWidget {
  final List<DockTab> tabs;
  final int active;
  final double height;
  final double pillHeight;
  final ValueChanged<int> onTap;

  const DockTabs({super.key, required this.tabs, required this.active, required this.height, required this.pillHeight, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    return SizedBox(
      height: height,
      child: LiquidSlots(
        count: tabs.length,
        active: active,
        inset: 6,
        pillHeight: pillHeight,
        // color-mix(background 16%, foreground) in the slab: the ink a little over the slab
        pill: ShapeDecoration(color: Color.lerp(c.background, c.foreground, 0.16), shape: const StadiumBorder()),
        builder: (context, i, on) {
          final tab = tabs[i];
          final ink = on ? c.foreground : c.foreground.withValues(alpha: 0.55);
          final hold = tab.hold;
          return Semantics(
            selected: on,
            button: true,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () => onTap(i),
              child: hold != null
                  // A place held: its time running down round its icon
                  ? LiveVisit(icon: tab.icon, label: tab.label, made: hold.createdAt, until: hold.expiresAt, ink: ink)
                  : Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      AnimatedSlide(
                        offset: Offset(0, on ? -1 / 18 : 0),
                        duration: Motion.base,
                        curve: Motion.enter,
                        child: AnimatedScale(
                          scale: on ? 1.12 : 1,
                          duration: Motion.base,
                          curve: Motion.enter,
                          child: Icon(tab.icon, size: 18, color: ink),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Flexible(
                        child: AnimatedDefaultTextStyle(
                          duration: const Duration(milliseconds: 200),
                          style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w600, color: ink)),
                          child: Text(tab.label, maxLines: 1, overflow: TextOverflow.ellipsis),
                        ),
                      ),
                    ],
                  ),
            ),
          );
        },
      ),
    );
  }
}

/// Reports its child's height after each layout: the order sheet grows and
/// shrinks while it is open, and the tray follows it
class MeasureHeight extends SingleChildRenderObjectWidget {
  final ValueChanged<double> onHeight;

  const MeasureHeight({super.key, required this.onHeight, required super.child});

  @override
  RenderObject createRenderObject(BuildContext context) => RenderMeasureHeight(onHeight);

  @override
  void updateRenderObject(BuildContext context, RenderMeasureHeight renderObject) => renderObject.onHeight = onHeight;
}

class RenderMeasureHeight extends RenderProxyBox {
  ValueChanged<double> onHeight;

  RenderMeasureHeight(this.onHeight);

  @override
  void performLayout() {
    super.performLayout();
    onHeight(size.height);
  }
}
