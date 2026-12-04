part of 'order_card.dart';

/// The card's own pieces drawn outside it, to keep order_card.dart short
extension _Action on OrderCard {
  /// The ticket's main action across its whole width, tapped with a wet finger
  Widget _button(
    FThemeData theme, {
    required FButtonVariant? variant,
    IconData? icon,
    required String label,
    required VoidCallback onPress,
  }) {
    return SizedBox(
      height: Sizes.control,
      child: FButton(
        variant: variant,
        onPress: acting ? null : onPress,
        prefix: icon == null ? null : Icon(icon, size: Sizes.icon),
        child: Text(label, style: theme.kitchen.action.forButton),
      ),
    );
  }
}

/// Diagonal stripes across a cancelled ticket's bar
class _Hatch extends CustomPainter {
  final Color color;
  const _Hatch(this.color);

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 5;
    canvas.clipRect(Offset.zero & size);
    for (var x = -size.height; x < size.width + size.height; x += 14) {
      canvas.drawLine(Offset(x, size.height), Offset(x + size.height, 0), paint);
    }
  }

  @override
  bool shouldRepaint(_Hatch old) => old.color != color;
}
