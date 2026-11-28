import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../motion/motion.dart';
import '../theme/ninja_theme.dart';
import '../theme/theme_provider.dart';

const List<double> swipeTimes = [0, 0.06, 0.3, 0.38, 0.5, 0.56, 0.75, 0.82];

const List<double> pinchTimes = [0, 0.06, 0.32, 0.42];

const List<double> holdTimes = [0, 0.1, 0.82, 1.0];

const List<double> dragTimes = [0, 0.1, 0.65, 0.78];

/// A fingertip on the glass: a soft disc with a halo, readable on a photo or on the page
class Tip extends StatelessWidget {
  static const size = 48.0;

  final Offset offset;
  final double opacity;
  final double scale;

  /// The hold's time drawn round the fingertip, 0 to 1; none without
  final double? ring;

  const Tip({super.key, required this.offset, required this.opacity, required this.scale, this.ring});

  @override
  Widget build(BuildContext context) {
    final glass = Colors.white;
    return Transform.translate(
      offset: offset,
      child: Opacity(
        opacity: opacity.clamp(0.0, 1.0),
        child: Transform.scale(
          scale: scale,
          child: SizedBox.square(
            dimension: size + 16,
            child: CustomPaint(
              painter: ring == null ? null : TipRing(ring!, glass),
              child: Center(
                child: Container(
                  width: size,
                  height: size,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: glass.withValues(alpha: 0.75),
                    boxShadow: [
                      BoxShadow(color: glass.withValues(alpha: 0.25), spreadRadius: 8),
                      const BoxShadow(color: Ninja.sheetScrim, offset: Offset(0, 6), blurRadius: 20),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class TipRing extends CustomPainter {
  final double t;
  final Color color;

  TipRing(this.t, this.color);

  @override
  void paint(Canvas canvas, Size size) {
    if (t <= 0) return;
    canvas.drawArc(
      Rect.fromCircle(center: size.center(Offset.zero), radius: size.width / 2 - 2),
      -math.pi / 2,
      2 * math.pi * t.clamp(0.0, 1.0),
      false,
      Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3
        ..strokeCap = StrokeCap.round,
    );
  }

  @override
  bool shouldRepaint(TipRing old) => old.t != t;
}

/// The spring a cue's words rise in on
final bubbleSpring = SpringCurve(const SpringDescription(mass: 1, stiffness: 420, damping: 30));

/// A one-line cue in the dock's colours, an icon before its words. It rises
/// in; under reduced motion it only fades. Its leaving is its owner's (an
/// [AnimatedSwitcher]).
class HintBubble extends StatelessWidget {
  final IconData icon;
  final String text;

  const HintBubble({super.key, required this.icon, required this.text});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final reduced = reduceMotion(context);
    final bubble = Semantics(
      liveRegion: true,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width - 48),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: ShapeDecoration(color: c.slab, shape: const StadiumBorder(), shadows: Ninja.ctaShadow),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 14, color: c.slabInk),
              const SizedBox(width: 6),
              Flexible(
                child: Text(
                  text,
                  style: context.localeText(theme.typography.caption.copyWith(fontWeight: FontWeight.w600, color: c.slabInk)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    return IgnorePointer(
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: reduced ? Motion.fast : bubbleSpring.duration,
        curve: reduced ? Curves.linear : bubbleSpring,
        child: bubble,
        builder: (context, v, child) => Opacity(
          opacity: v.clamp(0.0, 1.0),
          child: reduced
              ? child
              : Transform.translate(
                  offset: Offset(0, 8 * (1 - v)),
                  child: Transform.scale(scale: 0.96 + 0.04 * v, child: child),
                ),
        ),
      ),
    );
  }
}
