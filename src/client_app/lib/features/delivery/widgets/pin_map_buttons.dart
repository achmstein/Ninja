part of 'pin_map_screen.dart';

/// A round button standing on the map, lifted off it
class _OnMap extends StatelessWidget {
  final String label;
  final VoidCallback? onTap;
  final Widget child;

  const _OnMap({required this.label, required this.onTap, required this.child});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: label,
      child: Pressable(
        onTap: onTap,
        scale: 0.92,
        child: Container(
          width: 44,
          height: 44,
          alignment: Alignment.center,
          decoration: BoxDecoration(color: context.theme.colors.background, shape: BoxShape.circle, boxShadow: Ninja.surfaceShadow),
          child: child,
        ),
      ),
    );
  }
}

/// The way to the customer's own position, on the map: a pill in the business's colour that says what it does.
/// Until the phone has said where it is, or the map was moved by hand, a ring keeps washing out of it to call
/// for the tap (not under reduce motion).
class _FindMe extends StatefulWidget {
  final String label;
  final bool busy;
  final bool calling;
  final VoidCallback? onTap;

  const _FindMe({required this.label, required this.busy, required this.calling, required this.onTap});

  @override
  State<_FindMe> createState() => _FindMeState();
}

class _FindMeState extends State<_FindMe> with SingleTickerProviderStateMixin {
  late final _ring = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400));

  @override
  void dispose() {
    _ring.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.theme.colors;
    final calling = widget.calling && !MediaQuery.disableAnimationsOf(context);
    if (calling && !_ring.isAnimating) _ring.repeat();
    if (!calling && _ring.isAnimating) _ring.stop();
    final pill = Container(
      height: 48,
      padding: const EdgeInsetsDirectional.only(start: 16, end: 20),
      decoration: ShapeDecoration(color: c.primary, shape: const StadiumBorder(), shadows: Ninja.surfaceShadow),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (widget.busy)
            SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: c.primaryForeground))
          else
            Icon(LucideIcons.locateFixed, size: 20, color: c.primaryForeground),
          const SizedBox(width: 8),
          AppText(
            widget.label,
            style: context.localeText(context.theme.typography.note.copyWith(fontWeight: FontWeight.w700, color: c.primaryForeground)),
          ),
        ],
      ),
    );
    return Semantics(
      button: true,
      label: widget.label,
      excludeSemantics: true,
      child: Pressable(
        onTap: widget.onTap,
        scale: 0.94,
        child: Stack(
          clipBehavior: Clip.none,
          alignment: Alignment.center,
          children: [
            if (calling)
              Positioned.fill(
                child: AnimatedBuilder(
                  animation: _ring,
                  builder: (context, _) => Transform.scale(
                    scale: 1 + _ring.value * 0.35,
                    child: DecoratedBox(
                      decoration: ShapeDecoration(
                        color: c.primary.withValues(alpha: 0.45 * (1 - _ring.value)),
                        shape: const StadiumBorder(),
                      ),
                    ),
                  ),
                ),
              ),
            pill,
          ],
        ),
      ),
    );
  }
}
