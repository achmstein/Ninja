part of 'auth_service.dart';

/// The ways in: a phone and its code, a username and password, Google or Apple, and a new account
extension AuthSignIn on AuthService {
  /// Asks for a code to be sent to [phone] (the international form): the account by phone's first step
  Future<PhoneAnswer> requestPhoneCode(String phone) => _phoneGrant({'phone': phone});

  /// Signs in to the number's account with the code that went to it; a number that is new gives
  /// its owner's name too, which makes the account
  Future<PhoneAnswer> signInWithPhone(String phone, String code, {String? firstName, String? lastName}) => _phoneGrant({
        'phone': phone,
        'code': code,
        'first_name': ?firstName,
        'last_name': ?lastName,
      });

  /// One request of the phone's sign-in: Keycloak's direct grant, with the phone's own fields.
  /// Anything but tokens comes back as an OAuth error whose description says which
  Future<PhoneAnswer> _phoneGrant(Map<String, String> fields) async {
    try {
      final response = await _identity.passwordGrant(fields);
      final data = response.data;
      if (response.statusCode != 200 || data is! Map || data['access_token'] == null) return PhoneAnswer.failed;
      await _saveTokens(
        accessToken: data['access_token'] as String,
        refreshToken: data['refresh_token'] as String?,
        idToken: data['id_token'] as String?,
      );
      _loadProfile();
      return PhoneAnswer.signedIn;
    } on DioException catch (e) {
      final body = e.response?.data;
      return switch (body is Map ? body['error_description'] : null) {
        'phone_code_sent' => PhoneAnswer.codeSent,
        'phone_unavailable' => PhoneAnswer.unavailable,
        'phone_invalid' => PhoneAnswer.invalid,
        'phone_too_soon' => PhoneAnswer.tooSoon,
        'phone_too_many' => PhoneAnswer.tooMany,
        'phone_code_wrong' => PhoneAnswer.codeWrong,
        'phone_code_gone' => PhoneAnswer.codeGone,
        'phone_name_needed' => PhoneAnswer.nameNeeded,
        _ => PhoneAnswer.failed,
      };
    } catch (e) {
      debugPrint('Phone sign-in failed: $e');
      return PhoneAnswer.failed;
    }
  }

  /// Sign in with username and password using Resource Owner Password Credentials grant
  Future<bool> signIn(String username, String password) async {
    debugPrint('Attempting sign in to: ${_identity.tokenEndpoint}');
    try {
      final response = await _identity.passwordGrant({'username': username, 'password': password});

      debugPrint('Sign in response status: ${response.statusCode}');
      if (response.statusCode == 200) {
        final data = response.data;
        await _saveTokens(
          accessToken: data['access_token'] as String,
          refreshToken: data['refresh_token'] as String?,
          idToken: data['id_token'] as String?,
        );
        _loadProfile();
        return true;
      }
      return false;
    } on DioException catch (e) {
      debugPrint('Sign in DioException: ${e.type} - ${e.message}');
      debugPrint('Sign in error response: ${e.response?.statusCode} - ${e.response?.data}');
      return false;
    } catch (e) {
      debugPrint('Sign in error: $e');
      return false;
    }
  }

  /// Sign in with social provider using native SDKs (no browser)
  Future<bool> signInWithProvider(SocialProvider provider) async {
    debugPrint('Attempting native social sign in with: ${provider.name}');
    lastSocialError = null;

    try {
      final got = await _providerToken(provider);
      if (got == null) return false;

      // Exchange social token with Keycloak using token exchange grant
      return await _exchangeSocialToken(got.token, got.alias, got.type);
    } catch (e) {
      debugPrint('Social sign in error: $e');
      lastSocialError = e.toString();
      return false;
    }
  }

  /// Google's or Apple's own token for whoever signs in with it now ([SocialTokens]); a refusal
  /// is kept in [lastSocialError], and Apple's first-time name in storage until the account has it
  Future<({String token, String alias, String type})?> _providerToken(SocialProvider provider) =>
      _social.providerToken(
        provider,
        onError: (error) => lastSocialError = error,
        onAppleName: (first, last) async {
          await _storage.write(key: AuthService._pendingAppleFirstKey, value: first);
          await _storage.write(key: AuthService._pendingAppleLastKey, value: last);
        },
      );

  /// Register a new user
  Future<bool> register(String firstName, String lastName, String email, String phone, String password) async {
    try {
      // Call the BFF registration endpoint which handles Keycloak user creation
      final response = await _identity.register({
        'firstName': firstName,
        'lastName': lastName,
        'email': email,
        'phoneNumber': phone,
        'password': password,
      });

      return response.statusCode == 200 || response.statusCode == 201;
    } on DioException catch (e) {
      debugPrint('Registration error: ${e.response?.data ?? e.message}');
      return false;
    } catch (e) {
      debugPrint('Registration error: $e');
      return false;
    }
  }

  /// A customer in by Google or Apple showing their number is theirs: [phone] alone has a code sent, with
  /// [code] the right one proves it. A number that had an account opens it: an empty one just made is
  /// joined to it, a used one folded into it (orders, points), and the number is signed in with the same
  /// code. [PhoneAnswer.signedIn] once the number is theirs; [PhoneAnswer.taken] when it could not be
  Future<PhoneAnswer> provePhone(String phone, {String? code}) async {
    final ProveResult result;
    try {
      final response = await _identity.provePhone({'phone': phone, 'code': ?code}, accessToken: await getAccessToken());
      final data = response.data;
      result = ProveResult.of(data is Map ? data['result'] : null);
    } catch (e) {
      debugPrint('Proving the number failed: $e');
      return PhoneAnswer.failed;
    }
    switch (result) {
      case ProveResult.proved:
        _numberProved(phone);
        return PhoneAnswer.signedIn;
      case ProveResult.joined:
        return signInWithPhone(phone, code ?? '');
      case ProveResult.merge:
        try {
          await _identity.mergeIntoProved(accessToken: await getAccessToken());
        } catch (e) {
          debugPrint('Folding the account into the number\'s failed: $e');
          return PhoneAnswer.taken;
        }
        return signInWithPhone(phone, code ?? '');
      case ProveResult.taken:
        return PhoneAnswer.taken;
      case ProveResult.codeSent:
        return PhoneAnswer.codeSent;
      case ProveResult.tooSoon:
        return PhoneAnswer.tooSoon;
      case ProveResult.tooMany:
        return PhoneAnswer.tooMany;
      case ProveResult.unavailable:
        return PhoneAnswer.unavailable;
      case ProveResult.invalid:
        return PhoneAnswer.invalid;
      case ProveResult.codeWrong:
        return PhoneAnswer.codeWrong;
      case ProveResult.codeGone:
        return PhoneAnswer.codeGone;
      case ProveResult.failed:
        return PhoneAnswer.failed;
    }
  }
}
