import 'package:flutter/foundation.dart';
// The customer app's motion: the platform's own (ninja_app_core, the same numbers
// as client_web's src/lib/motion.ts) and the pieces only this app uses.
export 'package:ninja_app_core/motion/motion.dart';
export 'blur_swap.dart';
export 'spring_curve.dart';

/// Points the eye at the order's own button: a step of the order was just done (an address chosen) and the
/// customer may think that was the end, when the order has still to be sent. Each new count is a shake
/// (client_web's nudgeOrder, the same).
final orderNudge = ValueNotifier<int>(0);

void nudgeOrder() => orderNudge.value++;
