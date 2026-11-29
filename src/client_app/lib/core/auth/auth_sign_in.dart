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

  /// Signs in with Google or Apple without keeping the session: the claim screen's first step.
  /// The account that sign-in made is folded into the counter account by the claim, and
  /// [keepSocialSignIn] then signs in to that one. Null when it did not go through
  /// ([lastSocialError] says why).
  Future<SocialSignIn?> startSocialSignIn(SocialProvider provider) async {
    lastSocialError = null;
    lastSocialAccountExists = false;
    try {
      final got = await _providerToken(provider);
      if (got == null) return null;
      final response = await _identity.exchange(got.token, got.type, got.alias);
      final data = response.data;
      final accessToken = data is Map ? data['access_token'] as String? : null;
      if (accessToken == null) return null;
      return SocialSignIn._(got.token, got.alias, got.type, accessToken);
    } on DioException catch (e) {
      final data = e.response?.data;
      final described = data is Map ? data['error_description']?.toString() : data?.toString();
      lastSocialAccountExists = e.response?.statusCode == 400 && (described?.contains('User already exists') ?? false);
      lastSocialError = 'Sign-in ${e.response?.statusCode ?? e.type.name}${described == null ? '' : ': $described'}';
      return null;
    } catch (e) {
      debugPrint('Social sign in error: $e');
      lastSocialError = e.toString();
      return null;
    }
  }

  /// Signs in for good with what [startSocialSignIn] got, without asking the provider again
  Future<bool> keepSocialSignIn(SocialSignIn signIn) => _exchangeSocialToken(signIn._socialToken, signIn._providerAlias, signIn._tokenType);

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
}
