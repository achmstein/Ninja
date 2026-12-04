import 'dart:math' as math;
import 'dart:ui' show ImageFilter, lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';

import '../motion/motion.dart';
import '../theme/ninja_theme.dart';

/// What a status means, as its colour says it
enum LiveTone { quiet, news, good, wait, bad }

/// How the icon lives while the status lasts
enum LiveAct { none, fly, draw, steam, ride, pop, ring, breathe, shake }

/// One status for a [LiveIcon] (client_web's components/ninja/live-icon.tsx)
class LiveStatus {
  /// A new key is a new status: the icon greets it
  final String key;

  /// The icon itself; [LiveAct.draw] draws its own tick in its place
  final IconData icon;
  final LiveTone tone;
  final LiveAct act;

  /// How far along the journey, 0 to 1, as a ring filling round the disc; null for no ring
  final double? progress;

  /// Waiting on someone else (the place to accept): a short arc goes round instead
  final bool waiting;

  const LiveStatus({
    required this.key,
    required this.icon,
    required this.tone,
    this.act = LiveAct.none,
    this.progress,
    this.waiting = false,
  });
}

/// The ring's room round the disc, a side
const liveRing = 5.0;

/// A status as one round icon that greets a new status and keeps living while it lasts
/// (client_web's live-icon.tsx): the disc takes the status's colour, a ring washes out from it, the icon
/// acts it (a plane flying off, steam off the pan, a bike riding, a bell ringing), good news throws a few
/// sparks and a cancel shakes; round it a ring fills as the order gets closer, or turns while it waits on
/// the place. The ring's room is outside the disc ([liveRing] a side): a caller keeps the disc where it
/// was by laying it out at [size] in an [OverflowBox]. Under reduce motion it only changes colour and fades.
class LiveIcon extends StatefulWidget {
  final LiveStatus status;

  /// The disc's own size; the widget is [liveRing] bigger on every side
  final double size;

  const LiveIcon({super.key, required this.status, this.size = 44});

  @override
  State<LiveIcon> createState() => _LiveIconState();
}

/// The good news's sparks, round the disc
const _sparks = [
  NinjaColors.success,
  null, // the brand's colour
  NinjaColors.warning,
  Color(0xFFF472B6), // pink-400
  Color(0xFF60A5FA), // blue-400
  NinjaColors.success,
  null,
  NinjaColors.warning,
];

class _LiveIconState extends State<LiveIcon> with TickerProviderStateMixin {
  /// Seconds since the status came in, while anything moves
  double _t = 0;
  late final Ticker _clock = createTicker((elapsed) {
    final t = elapsed.inMicroseconds / 1e6;
    setState(() => _t = t);
    if (!_loops && t > 1.4) _clock.stop();
  });

  /// The status changed since the icon was put up: the wash, the sparks and the buzz greet it
  bool _greeted = false;

  /// The ring's fill, on a spring
  late final AnimationController _progress = AnimationController.unbounded(vsync: this, value: widget.status.progress ?? 0);

  static const _progressSpring = SpringDescription(mass: 1, stiffness: 120, damping: 20);

  bool _reduced = false;
  bool? _reducedSeen;

  /// The icon's swap in: a firm spring, and a bouncier one for a pop
  static final _swap = SpringCurve(const SpringDescription(mass: 1, stiffness: 520, damping: 30));
  static final _swapPop = SpringCurve(const SpringDescription(mass: 1, stiffness: 520, damping: 14));

  bool get _loops {
    if (_reduced) return false;
    return widget.status.waiting ||
        switch (widget.status.act) {
          LiveAct.fly || LiveAct.steam || LiveAct.ride || LiveAct.ring || LiveAct.breathe => true,
          _ => false,
        };
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Read once, and again only when the setting changes: a theme change must not replay the greeting
    final reduced = reduceMotion(context);
    if (reduced == _reducedSeen) return;
    _reducedSeen = _reduced = reduced;
    _restart();
  }

  @override
  void didUpdateWidget(LiveIcon old) {
    super.didUpdateWidget(old);
    final status = widget.status;
    if (status.progress != old.status.progress) {
      final to = status.progress ?? 0;
      if (_reduced) {
        _progress.value = to;
      } else {
        _progress.animateWith(SpringSimulation(_progressSpring, _progress.value, to, _progress.velocity));
      }
    }
    if (status.key != old.status.key) {
      _greeted = true;
      if (!_reduced) {
        if (status.tone == LiveTone.bad) {
          HapticFeedback.heavyImpact();
          Future<void>.delayed(const Duration(milliseconds: 70), HapticFeedback.heavyImpact);
        } else {
          HapticFeedback.lightImpact();
        }
      }
      _restart();
    }
  }

  void _restart() {
    _clock.stop();
    _t = 0;
    if (!_reduced) _clock.start();
  }

  @override
  void dispose() {
    _clock.dispose();
    _progress.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.theme.colors;
    final status = widget.status;
    final size = widget.size;
    final (fill, ink, ringColor) = switch (status.tone) {
      LiveTone.quiet => (c.foreground.withValues(alpha: 0.12), c.foreground, c.foreground.withValues(alpha: 0.8)),
      LiveTone.news => (c.primary, c.primaryForeground, c.primary),
      LiveTone.good => (NinjaColors.successSolid, Colors.white, NinjaColors.success),
      LiveTone.wait => (NinjaColors.warning, Colors.black, NinjaColors.warningOnSlab),
      LiveTone.bad => (NinjaColors.errorSolid, Colors.white, NinjaColors.error),
    };
    final ring = size + liveRing * 2;
    final px = (size * 0.45).roundToDouble();
    final act = _reduced ? LiveAct.none : status.act;
    final t = _t;
    // Breathing: the disc swells a touch and back, over and over
    final breath = act == LiveAct.breathe ? 1 + 0.07 * (0.5 - 0.5 * math.cos(2 * math.pi * t / 1.6)) : 1.0;
    // A pop and a tick draw: the icon swaps in on a firmer, bouncier spring
    final swapSpring = act == LiveAct.pop ? _swapPop : _swap;

    return SizedBox.square(
      dimension: ring,
      child: Stack(
        clipBehavior: Clip.none,
        alignment: Alignment.center,
        children: [
          if (status.progress != null || status.waiting)
            Positioned.fill(
              child: AnimatedBuilder(
                animation: _progress,
                builder: (context, _) => CustomPaint(
                  painter: _RingPainter(
                    color: ringColor,
                    progress: status.waiting ? null : _progress.value.clamp(0.001, 1.0),
                    turn: _reduced ? 0 : t / 1.4,
                  ),
                ),
              ),
            ),
          Transform.scale(
            scale: breath,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 300),
              width: size,
              height: size,
              decoration: BoxDecoration(color: fill, shape: BoxShape.circle),
              child: Stack(
                clipBehavior: Clip.none,
                alignment: Alignment.center,
                children: [
                  // A new status: one ring of its colour washes out from the disc
                  if (_greeted && !_reduced && t < 0.7)
                    Builder(
                      builder: (context) {
                        final e = Motion.enter.transform((t / 0.7).clamp(0.0, 1.0));
                        return IgnorePointer(
                          child: Transform.scale(
                            scale: 1 + 0.9 * e,
                            child: Container(
                              width: size,
                              height: size,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(color: ringColor.withValues(alpha: ringColor.a * 0.7 * (1 - e)), width: 2),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                  AnimatedSwitcher(
                    duration: _reduced ? Motion.fast : swapSpring.duration,
                    switchInCurve: _reduced ? Curves.linear : swapSpring,
                    switchOutCurve: _reduced ? Curves.linear : Motion.exit,
                    layoutBuilder: (current, previous) => Stack(alignment: Alignment.center, children: [...previous, ?current]),
                    transitionBuilder: (child, animation) {
                      if (_reduced) return FadeTransition(opacity: animation, child: child);
                      return AnimatedBuilder(
                        animation: animation,
                        child: child,
                        builder: (context, child) {
                          final v = animation.value;
                          final blur = (1 - v).clamp(0.0, 1.0) * 4;
                          return Opacity(
                            opacity: v.clamp(0.0, 1.0),
                            child: Transform.scale(
                              scale: 0.4 + 0.6 * v,
                              child: blur < 0.05
                                  ? child
                                  : ImageFiltered(
                                      imageFilter: ImageFilter.blur(sigmaX: blur, sigmaY: blur),
                                      child: child,
                                    ),
                            ),
                          );
                        },
                      );
                    },
                    child: KeyedSubtree(
                      key: ValueKey(status.key),
                      child: IconTheme.merge(
                        data: IconThemeData(color: ink, size: px),
                        child: _Acting(act: act, icon: status.icon, px: px, t: t, ink: ink),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          // Good news: a handful of sparks thrown out round the disc
          if (_greeted && !_reduced && status.tone == LiveTone.good && t < 0.8)
            for (var i = 0; i < _sparks.length; i++) _spark(i, t, size, c.primary),
        ],
      ),
    );
  }

  Widget _spark(int i, double t, double size, Color primary) {
    final angle = i / _sparks.length * math.pi * 2 + 0.3;
    final dot = i.isOdd ? 5.0 : 7.0;
    final p = (t / 0.8).clamp(0.0, 1.0);
    final e = Motion.enter.transform(p);
    final scale = _keys(const [0.4, 1.2, 0], p);
    final opacity = _keys(const [1, 1, 0], p);
    return IgnorePointer(
      child: Transform.translate(
        offset: Offset(math.cos(angle) * size * 0.95 * e, math.sin(angle) * size * 0.95 * e),
        child: Opacity(
          opacity: opacity.clamp(0.0, 1.0),
          child: Transform.scale(
            scale: scale.clamp(0.0, 2.0),
            child: Container(
              width: dot,
              height: dot,
              decoration: BoxDecoration(color: _sparks[i] ?? primary, shape: BoxShape.circle),
            ),
          ),
        ),
      ),
    );
  }
}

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
