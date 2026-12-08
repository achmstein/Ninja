import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_client/core/ui/ui.dart';
import 'package:ninja_client/features/auth/widgets/code_boxes.dart';

Widget _host(TextEditingController code, ValueChanged<String> heard, {int shakes = 0, bool reduced = false}) => MaterialApp(
  theme: materialThemeFor(NinjaTheme.neutral(Brightness.light)),
  home: MediaQuery(
    data: MediaQueryData(disableAnimations: reduced),
    child: Scaffold(body: Center(child: SizedBox(width: 340, child: CodeBoxes(controller: code, shakes: shakes, onChange: heard)))),
  ),
);

void main() {
  testWidgets('digits land one to a box, letters and a seventh digit are dropped', (tester) async {
    final code = TextEditingController();
    final heard = <String>[];
    await tester.pumpWidget(_host(code, heard.add));

    await tester.enterText(find.byType(TextField), '12a34');
    await tester.pump();
    expect(code.text, '1234');
    expect(find.text('1'), findsOneWidget);
    expect(find.text('4'), findsOneWidget);

    await tester.enterText(find.byType(TextField), '1234567');
    await tester.pump();
    expect(code.text.length, 6);
    expect(heard.last.length, 6);
  });

  testWidgets('a wrong code shakes the row, and not for someone who asked for less motion', (tester) async {
    final code = TextEditingController();
    Offset at() => tester.getTopLeft(find.byType(Row).first);

    await tester.pumpWidget(_host(code, (_) {}));
    final rest = at();
    await tester.pumpWidget(_host(code, (_) {}, shakes: 1));
    await tester.pump(const Duration(milliseconds: 40));
    expect(at().dx, isNot(rest.dx));
    await tester.pumpAndSettle();
    expect(at().dx, rest.dx);

    await tester.pumpWidget(_host(code, (_) {}, shakes: 1, reduced: true));
    await tester.pumpWidget(_host(code, (_) {}, shakes: 2, reduced: true));
    await tester.pump(const Duration(milliseconds: 40));
    expect(at().dx, rest.dx);
  });
}
