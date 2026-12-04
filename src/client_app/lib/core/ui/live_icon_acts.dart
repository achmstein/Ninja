part of 'live_icon.dart';

/// The value at [p] (0 to 1) along keyframes spread evenly (or at [times]), each step eased in and out
double _keys(List<double> values, double p, {List<double>? times}) {
  final at = times ?? [for (var i = 0; i < values.length; i++) i / (values.length - 1)];
  if (p <= at.first) return values.first;
  for (var i = 1; i < values.length; i++) {
    if (p <= at[i]) {
      final span = at[i] - at[i - 1];
      final local = span <= 0 ? 1.0 : (p - at[i - 1]) / span;
      return lerpDouble(values[i - 1], values[i], Curves.easeInOut.transform(local.clamp(0.0, 1.0)))!;
    }
  }
  return values.last;
}

/// Where a loop of [period] seconds that starts after [delay] is, 0 to 1; before it starts, 0
double _loop(double t, double period, {double delay = 0}) => t < delay ? 0 : ((t - delay) % period) / period;

/// The icon doing what its status does, [t] seconds into it
class _Acting extends StatelessWidget {
  final LiveAct act;
  final IconData icon;
  final double px;
  final double t;
  final Color ink;

  const _Acting({required this.act, required this.icon, required this.px, required this.t, required this.ink});

  @override
  Widget build(BuildContext context) {
    final glyph = SizedBox.square(
      dimension: px,
      child: Icon(icon, size: px),
    );
    switch (act) {
      case LiveAct.fly:
        // Off up and to the right, then back in from the bottom left, and a rest
        final p = (t % 2.1) / 1.6;
        const times = [0.0, 0.32, 0.33, 0.62, 1.0];
        final d = px * 0.9;
        return Opacity(
          opacity: _keys(const [1, 0, 0, 1, 1], p, times: times).clamp(0.0, 1.0),
          child: Transform.translate(
            offset: Offset(_keys([0, d, -d, 0, 0], p, times: times), _keys([0, -d, d, 0, 0], p, times: times)),
            child: glyph,
          ),
        );
      case LiveAct.draw:
        final p = Curves.easeOut.transform(((t - 0.12) / 0.45).clamp(0.0, 1.0));
        return SizedBox.square(
          dimension: px,
          child: CustomPaint(
            painter: _TickPainter(color: ink, progress: p),
          ),
        );
      case LiveAct.steam:
        // The pan bobs, and three wisps rise off it one after another
        final bob = -1.5 * (0.5 - 0.5 * math.cos(2 * math.pi * t / 1.4));
        return SizedBox.square(
          dimension: px,
          child: Stack(
            clipBehavior: Clip.none,
            alignment: Alignment.center,
            children: [
              Transform.translate(offset: Offset(0, bob), child: glyph),
              for (final (i, dx) in const [-0.28, 0.0, 0.28].indexed)
                if (t >= i * 0.35)
                  Positioned(
                    left: px / 2 + dx * px - 1,
                    top: -px * 0.35,
                    child: Builder(
                      builder: (context) {
                        final w = _loop(t, 1.3, delay: i * 0.35);
                        final e = Curves.easeOut.transform(w);
                        return Opacity(
                          opacity: _keys(const [0, 0.85, 0], w).clamp(0.0, 1.0),
                          child: Transform.translate(
                            offset: Offset(0, lerpDouble(px * 0.25, -px * 0.25, e)!),
                            child: Container(
                              width: 2,
                              height: px * 0.3,
                              decoration: BoxDecoration(color: ink, borderRadius: BorderRadius.circular(1)),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
            ],
          ),
        );
      case LiveAct.ride:
        // The bike bobs on the road, two speed lines streaming off behind it
        final p = _loop(t, 0.55);
        final y = _keys(const [0, -1.5, 0, -0.5, 0], p);
        final turn = _keys(const [0, -2, 0, 1, 0], p) * math.pi / 180;
        return SizedBox.square(
          dimension: px,
          child: Stack(
            clipBehavior: Clip.none,
            alignment: Alignment.center,
            children: [
              for (final (i, top) in const [0.3, 0.62].indexed)
                if (t >= i * 0.25)
                  Positioned(
                    left: -px * 0.35,
                    top: top * px,
                    child: Builder(
                      builder: (context) {
                        final w = _loop(t, 0.6, delay: i * 0.25);
                        return Opacity(
                          opacity: _keys(const [0, 0.9, 0], w).clamp(0.0, 1.0),
                          child: Transform.translate(
                            offset: Offset(lerpDouble(px * 0.2, -px * 0.25, w)!, 0),
                            child: Container(
                              width: px * 0.35,
                              height: 2,
                              decoration: BoxDecoration(color: ink, borderRadius: BorderRadius.circular(1)),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
              Transform.translate(
                offset: Offset(0, y),
                child: Transform.rotate(angle: turn, child: glyph),
              ),
            ],
          ),
        );
      case LiveAct.pop:
        final p = (t / 0.5).clamp(0.0, 1.0);
        return Transform.scale(scale: _keys(const [0.5, 1.3, 1], p), child: glyph);
      case LiveAct.ring:
        // A bell rung from its top, then a rest
        final p = (t % 1.8) / 0.9;
        final angle = p >= 1 ? 0.0 : _keys(const [0, -16, 14, -10, 7, -3, 0], p) * math.pi / 180;
        return Transform.rotate(angle: angle, alignment: const Alignment(0, -0.7), child: glyph);
      case LiveAct.shake:
        final p = (t / 0.5).clamp(0.0, 1.0);
        return Transform.translate(offset: Offset(_keys(const [0, -5, 5, -4, 4, -2, 0], p), 0), child: glyph);
      case LiveAct.breathe:
      case LiveAct.none:
        return glyph;
    }
  }
}

/// A tick drawing itself, as lucide's check on a 24-unit square
class _TickPainter extends CustomPainter {
  final Color color;
  final double progress;

  const _TickPainter({required this.color, required this.progress});

  @override
  void paint(Canvas canvas, Size size) {
    if (progress <= 0) return;
    final s = size.width / 24;
    final path = Path()
      ..moveTo(5 * s, 12.5 * s)
      ..lineTo(9.5 * s, 17 * s)
      ..lineTo(19 * s, 7.5 * s);
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.6 * s
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    for (final metric in path.computeMetrics()) {
      canvas.drawPath(metric.extractPath(0, metric.length * progress), paint);
    }
  }

  @override
  bool shouldRepaint(_TickPainter old) => old.color != color || old.progress != progress;
}

/// The thin ring round the disc: its faint track, and how far along (or, waiting, a short arc going round)
class _RingPainter extends CustomPainter {
  final Color color;

  /// Null while waiting
  final double? progress;

  /// Turns of the waiting arc
  final double turn;

  const _RingPainter({required this.color, required this.progress, required this.turn});

  @override
  void paint(Canvas canvas, Size size) {
    const stroke = 2.5;
    final r = size.width / 2 - 2;
    final rect = Rect.fromCircle(center: size.center(Offset.zero), radius: r);
    canvas.drawCircle(
      rect.center,
      r,
      Paint()
        ..color = color.withValues(alpha: color.a * 0.18)
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke,
    );
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round;
    final progress = this.progress;
    if (progress == null) {
      canvas.drawArc(rect, -math.pi / 2 + turn * 2 * math.pi, 1.6, false, paint);
    } else {
      canvas.drawArc(rect, -math.pi / 2, 2 * math.pi * progress, false, paint);
    }
  }

  @override
  bool shouldRepaint(_RingPainter old) => old.color != color || old.progress != progress || old.turn != turn;
}
