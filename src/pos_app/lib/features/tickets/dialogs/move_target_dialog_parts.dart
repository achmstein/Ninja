import 'package:flutter/material.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import '../../../core/utils/bidi.dart';
import '../../../core/theme/type_roles.dart';

/// A free table to move the lines to: every tile the same size, its name on
/// up to two lines
class TableTile extends StatelessWidget {
  final String name;
  final double width;
  final VoidCallback onPress;

  const TableTile({super.key, required this.name, required this.width, required this.onPress});

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    return SizedBox(
      width: width,
      height: 64,
      child: FTappable(
        onPress: onPress,
        builder: (context, states, child) => Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
          alignment: AlignmentDirectional.centerStart,
          decoration: BoxDecoration(
            color: states.contains(FTappableVariant.pressed) ? theme.colors.secondary : null,
            border: Border.all(color: theme.colors.border),
            borderRadius: BorderRadius.circular(Sizes.radius),
          ),
          child: child,
        ),
        child: Text(name,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            textDirection: textDirectionFor(name),
            textAlign: textAlignFor(context),
            style: theme.type.heading),
      ),
    );
  }
}

/// A name chip's outline: solid, or dashed for the one that asks for another name
class DottedOrSolid extends StatelessWidget {
  final bool dashed;
  final Color color;
  final Color? fill;
  final Widget child;

  const DottedOrSolid({super.key, required this.dashed, required this.color, required this.child, this.fill});

  @override
  Widget build(BuildContext context) {
    if (!dashed) {
      return DecoratedBox(
        decoration: BoxDecoration(
          color: fill,
          border: Border.all(color: color),
          borderRadius: BorderRadius.circular(12),
        ),
        child: child,
      );
    }
    return CustomPaint(painter: MoveTargetDialogDashes(color), child: child);
  }
}

class MoveTargetDialogDashes extends CustomPainter {
  final Color color;
  const MoveTargetDialogDashes(this.color);

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    final outline = Path()
      ..addRRect(RRect.fromRectAndRadius((Offset.zero & size).deflate(0.5), const Radius.circular(12)));
    for (final metric in outline.computeMetrics()) {
      for (var at = 0.0; at < metric.length; at += 8) {
        canvas.drawPath(metric.extractPath(at, at + 4), paint);
      }
    }
  }

  @override
  bool shouldRepaint(MoveTargetDialogDashes old) => old.color != color;
}
