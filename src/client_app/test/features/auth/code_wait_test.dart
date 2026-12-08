import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_client/features/auth/application/code_wait.dart';

void main() {
  final sent = DateTime(2026, 12, 8, 12);

  test('nothing to wait for before a code is sent', () {
    expect(resendWaitLeft(null, sent), 0);
  });

  test('counts down from a minute to none', () {
    expect(resendWaitLeft(sent, sent), 60);
    expect(resendWaitLeft(sent, sent.add(const Duration(seconds: 15))), 45);
    expect(resendWaitLeft(sent, sent.add(const Duration(seconds: 60))), 0);
    expect(resendWaitLeft(sent, sent.add(const Duration(minutes: 5))), 0);
  });

  test('a clock set back does not lengthen the wait', () {
    expect(resendWaitLeft(sent, sent.subtract(const Duration(minutes: 3))), 60);
  });
}
