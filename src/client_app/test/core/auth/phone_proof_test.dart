import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_client/core/auth/auth_state.dart';

// A customer in by Google or Apple proves their number once: when the app asks, and what the sign-in's answer means
void main() {
  group('needsPhoneProof', () {
    test('a number no code has shown is asked for its code', () {
      expect(const AuthState(phoneNumber: '+201012345678', phoneProved: false).needsPhoneProof, isTrue);
    });

    test('a proved number is not asked again', () {
      expect(const AuthState(phoneNumber: '+201012345678', phoneProved: true).needsPhoneProof, isFalse);
    });

    test('not known yet (or a server too old to say) is not asked', () {
      expect(const AuthState(phoneNumber: '+201012345678').needsPhoneProof, isFalse);
    });

    test('no number yet: the number is asked first, its code after', () {
      expect(const AuthState(phoneProved: false).needsPhoneProof, isFalse);
    });
  });

  test('a number changed is no longer proved', () {
    const proved = AuthState(phoneNumber: '+201012345678', phoneProved: true);
    expect(proved.copyWith(phoneProved: false).needsPhoneProof, isTrue);
  });

  test('the sign-in\'s words', () {
    expect(ProveResult.of('proved'), ProveResult.proved);
    expect(ProveResult.of('joined'), ProveResult.joined);
    expect(ProveResult.of('merge'), ProveResult.merge);
    expect(ProveResult.of('taken'), ProveResult.taken);
    expect(ProveResult.of('sent'), ProveResult.codeSent);
    expect(ProveResult.of('wrong'), ProveResult.codeWrong);
    expect(ProveResult.of('gone'), ProveResult.codeGone);
    expect(ProveResult.of(null), ProveResult.failed);
    expect(ProveResult.of('something new'), ProveResult.failed);
  });
}
