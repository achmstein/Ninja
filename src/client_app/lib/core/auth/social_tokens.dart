import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:sign_in_with_apple/sign_in_with_apple.dart';
import '../config/app_config.dart';
import 'auth_state.dart';

/// Google's and Apple's own sign-ins, natively (no browser): the token each gives for whoever
/// signs in now, with the name the realm knows the provider by and the kind of token it is
class SocialTokens {
  final GoogleSignIn _google = GoogleSignIn.instance;
  bool _googleReady = false;

  /// Google's sign-in is set up once, before its first use
  Future<void> _ensureGoogle() async {
    if (_googleReady) return;
    await _google.initialize(serverClientId: AppConfig.googleServerClientId);
    _googleReady = true;
  }

  /// Out of Google's own sign-in too, on signing out here
  Future<void> signOutGoogle() => _google.signOut();

  /// A random nonce for Apple's sign-in
  static String _nonce([int length = 32]) {
    const charset = '0123456789ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvwxyz-._';
    final random = Random.secure();
    return List.generate(length, (_) => charset[random.nextInt(charset.length)]).join();
  }

  /// Apple is given the nonce hashed (SHA-256)
  static String _sha256ofString(String input) => sha256.convert(utf8.encode(input)).toString();

  /// The provider's token for whoever signs in with it now; null when they backed out or it
  /// gave none. Google's refusals go to [onError]; the name Apple gives on the first sign-in
  /// only goes to [onAppleName]
  Future<({String token, String alias, String type})?> providerToken(
    SocialProvider provider, {
    required void Function(String error) onError,
    required Future<void> Function(String first, String last) onAppleName,
  }) async {
      String? socialToken;
      String providerAlias;
      String tokenType;

      if (provider == SocialProvider.google) {
        // Use native Google Sign-In (v7 singleton API)
        await _ensureGoogle();
        try {
          final scopes = ['email', 'profile', 'openid'];
          final googleUser = await _google.authenticate(scopeHint: scopes);

          // Get access token via authorization client
          var authz = await googleUser.authorizationClient.authorizationForScopes(scopes);
          authz ??= await googleUser.authorizationClient.authorizeScopes(scopes);
          socialToken = authz.accessToken;
          providerAlias = 'google';
          tokenType = 'urn:ietf:params:oauth:token-type:access_token';
          debugPrint('Google sign in successful, got access token');
        } on GoogleSignInException catch (e) {
          debugPrint('Google sign in exception: ${e.code}');
          onError('Google ${e.code.name}${e.description == null ? '' : ': ${e.description}'}');
          return null;
        }
      } else {
        // Use Sign In with Apple
        final rawNonce = _nonce();
        final hashedNonce = _sha256ofString(rawNonce);

        final credential = await SignInWithApple.getAppleIDCredential(
          scopes: [
            AppleIDAuthorizationScopes.email,
            AppleIDAuthorizationScopes.fullName,
          ],
          nonce: hashedNonce,
        );

        socialToken = credential.identityToken;
        providerAlias = AppConfig.appleIssuer;
        tokenType = 'urn:ietf:params:oauth:token-type:id_token';

        // Apple provides name only on first sign-in — capture it now
        final givenName = credential.givenName?.trim();
        final familyName = credential.familyName?.trim();
        if ((givenName?.isNotEmpty ?? false) || (familyName?.isNotEmpty ?? false)) {
          debugPrint('Apple provided a name');
          await onAppleName(givenName ?? '', familyName ?? '');
        }

        debugPrint('Apple sign in successful, got identity token');
      }

      if (socialToken == null) {
        debugPrint('No social token received');
        return null;
      }
      return (token: socialToken, alias: providerAlias, type: tokenType);
  }
}
