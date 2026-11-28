import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/motion/motion.dart';
import 'tray_model.dart';
import 'tray_seats.dart';

/// The order stands open over the page (the shell's [TrayMotion] set
/// open): the menu's first-visit cues wait while it is (client_web's
/// `expanded`). One flag for the app, kept by the shell.
class OrderOpen extends Notifier<bool> {
  @override
  bool build() => false;

  void set(bool open) {
    if (state != open) state = open;
  }
}

final orderOpenProvider = NotifierProvider<OrderOpen, bool>(OrderOpen.new);

/// How far the order is open, 0 shut to 1 open, and the way it moves: under
/// a finger it follows the finger, let go it springs open or back down by
/// how far and how fast it was pulled (client_web's tray.tsx). The shell
/// owns it: the dimming behind the order reads it too.
class TrayMotion extends ChangeNotifier {
  final AnimationController _open;
  bool _expanded = false;
  bool _dragging = false;
  double _dragged = 0;

  /// The order sheet's height, measured once it is laid out
  double sheetHeight = 0;

  /// The order peeking out of the dock once, after the first item
  bool _peeking = false;

  TrayMotion(TickerProvider vsync) : _open = AnimationController.unbounded(vsync: vsync) {
    _open.addListener(notifyListeners);
    traySeats.attach(this);
  }

  Animation<double> get openness => _open;
  double get value => _open.value.clamp(0.0, 1.0);
  bool get expanded => _expanded;

  /// Mounted while open, opening, closing, peeking or under a finger
  bool get sheetShown => _expanded || _dragging || _peeking || _open.value > 0.001;

  void setExpanded(bool expanded, {bool reduced = false}) {
    _expanded = expanded;
    _settle(0, reduced);
  }

  void toggle() => setExpanded(!_expanded);

  /// The first item in: the order peeks out of the dock and tucks back, twice
  /// and smaller the second time (client_web's tray.tsx peek). A tap or a
  /// finger takes over from it at once.
  void peek() {
    if (_expanded || _dragging || _peeking) return;
    _peeking = true;
    notifyListeners();
    _open.animateWith(_PeekSimulation(() => sheetHeight > 0 ? sheetHeight : 320)).whenCompleteOrCancel(() {
      _peeking = false;
      notifyListeners();
    });
  }

  void dragStart() {
    _dragging = true;
    _dragged = 0;
    _open.stop();
    notifyListeners();
  }

  void dragUpdate(double dy) {
    if (!_dragging) return;
    _dragged += dy;
    final h = sheetHeight > 0 ? sheetHeight : 320;
    _open.value = (_open.value - dy / h).clamp(0.0, 1.0);
  }

  void dragEnd(double velocityY, {bool reduced = false}) {
    if (!_dragging) return;
    _dragging = false;
    _expanded = trayOpensAfterDrag(_expanded, _dragged, velocityY);
    final h = sheetHeight > 0 ? sheetHeight : 320;
    _settle(-velocityY / h, reduced);
  }

  void _settle(double velocity, bool reduced) {
    final target = _expanded ? 1.0 : 0.0;
    if (reduced) {
      _open.value = target;
      notifyListeners();
      return;
    }
    _open.animateWith(SpringSimulation(Motion.springTray, _open.value, target, velocity, tolerance: const Tolerance(distance: 0.001, velocity: 0.01)));
  }

  @override
  void dispose() {
    traySeats.detach(this);
    _open.dispose();
    super.dispose();
  }
}

/// The peek as how far the order is open: up 56 px, back, up 28 px, back,
/// over 1.1 s after a 150 ms pause, each step eased out (client_web's
/// keyframes `[h, h - 56, h, h - 28, h]`). Pixels over the sheet's height,
/// read as it goes, since the sheet is measured only once it is mounted.
class _PeekSimulation extends Simulation {
  final double Function() height;

  _PeekSimulation(this.height);

  static const _delay = 0.15, _length = 1.1;
  static const _rises = [0.0, 56.0, 0.0, 28.0, 0.0];

  @override
  double x(double time) {
    final u = ((time - _delay) / _length).clamp(0.0, 1.0);
    final step = (u * 4).floor().clamp(0, 3);
    final s = Curves.easeOut.transform((u * 4 - step).clamp(0.0, 1.0));
    final px = _rises[step] + (_rises[step + 1] - _rises[step]) * s;
    return px / height();
  }

  @override
  double dx(double time) => 0;

  @override
  bool isDone(double time) => time >= _delay + _length;
}
