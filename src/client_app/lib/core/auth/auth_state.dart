/// Supported social login providers
enum SocialProvider { google, apple }

/// What the business's sign-in answered to a phone number or its code (src/keycloak-phone)
enum PhoneAnswer {
  signedIn,

  /// A code is on its way to the number
  codeSent,

  /// No code can be sent to this number here
  unavailable,
  invalid,

  /// A code went out a moment ago
  tooSoon,

  /// Too many codes went to the number this hour
  tooMany,
  codeWrong,

  /// Used, run out, or out of tries: another must be sent
  codeGone,

  /// The code is right and the number is new: its owner's name is needed, with the same code
  nameNeeded,

  /// Proving a number while signed in: it has another account, and the two could not be joined
  taken,
  failed,
}

/// What the business's sign-in answered to a signed-in customer proving their number
/// (POST {realm}/phone-sign-in/prove, src/keycloak-phone)
enum ProveResult {
  /// On their own account now, proved
  proved,

  /// The number had an account and theirs was the empty one this sign-in just made: their Google or Apple
  /// opens the number's account now; the number is signed in with the same code
  joined,

  /// The number has an account and theirs is used too: Identity folds theirs into the number's, then the
  /// number is signed in with the same code
  merge,
  taken,
  codeSent,
  tooSoon,
  tooMany,
  unavailable,
  invalid,
  codeWrong,
  codeGone,
  failed;

  /// The sign-in's own word for it
  static ProveResult of(Object? result) => switch (result) {
        'proved' => proved,
        'joined' => joined,
        'merge' => merge,
        'taken' => taken,
        'sent' => codeSent,
        'too_soon' => tooSoon,
        'too_many' => tooMany,
        'unavailable' => unavailable,
        'invalid' => invalid,
        'wrong' => codeWrong,
        'gone' => codeGone,
        _ => failed,
      };
}

/// Authentication state
class AuthState {
  final bool isInitializing;
  final bool isAuthenticated;
  final bool isSocialLogin;
  final String? accessToken;
  final String? refreshToken;
  final String? idToken;
  final String? userId;
  final String? email;
  final String? name;

  /// The name as Keycloak keeps it, once the profile has been read; null
  /// until then (the token's [name] is the whole of it)
  final String? firstName;
  final String? lastName;
  final String? phoneNumber;

  /// A code sent to [phoneNumber] showed it is theirs; null until the profile says (or a server too old to)
  final bool? phoneProved;

  const AuthState({
    this.isInitializing = true,
    this.isAuthenticated = false,
    this.isSocialLogin = false,
    this.accessToken,
    this.refreshToken,
    this.idToken,
    this.userId,
    this.email,
    this.name,
    this.firstName,
    this.lastName,
    this.phoneNumber,
    this.phoneProved,
  });

  /// First and last name to fill a form with: as read from the profile, or
  /// the token's whole name split at its first space until it has been
  (String, String) get nameParts {
    if (firstName != null || lastName != null) return (firstName ?? '', lastName ?? '');
    final whole = hasName ? name!.trim() : '';
    final space = whole.indexOf(' ');
    return space < 0 ? (whole, '') : (whole.substring(0, space), whole.substring(space + 1).trim());
  }

  /// Whether the user has a whole name: once the profile has been read, a first
  /// and a last name both (an Apple account comes with none, or half of one);
  /// until then the token's whole name, never an address
  bool get hasName {
    if (firstName != null || lastName != null) {
      return (firstName?.trim().isNotEmpty ?? false) && (lastName?.trim().isNotEmpty ?? false);
    }
    return name != null && name!.isNotEmpty && !name!.contains('@');
  }

  /// Whether the user has a phone number
  bool get hasPhone => phoneNumber != null && phoneNumber!.isNotEmpty;

  /// Whether the profile is complete (has name + phone)
  bool get isProfileComplete => hasName && hasPhone;

  /// The number is on file but no code has shown it is theirs (in by Google or Apple, or changed since):
  /// the phone number is the customer, so it is proved once before an order. Unknown is not asked
  bool get needsPhoneProof => hasPhone && phoneProved == false;

  AuthState copyWith({
    bool? isInitializing,
    bool? isAuthenticated,
    bool? isSocialLogin,
    String? accessToken,
    String? refreshToken,
    String? idToken,
    String? userId,
    String? email,
    String? name,
    String? firstName,
    String? lastName,
    String? phoneNumber,
    bool? phoneProved,
  }) {
    return AuthState(
      isInitializing: isInitializing ?? this.isInitializing,
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      isSocialLogin: isSocialLogin ?? this.isSocialLogin,
      accessToken: accessToken ?? this.accessToken,
      refreshToken: refreshToken ?? this.refreshToken,
      idToken: idToken ?? this.idToken,
      userId: userId ?? this.userId,
      email: email ?? this.email,
      name: name ?? this.name,
      firstName: firstName ?? this.firstName,
      lastName: lastName ?? this.lastName,
      phoneNumber: phoneNumber ?? this.phoneNumber,
      phoneProved: phoneProved ?? this.phoneProved,
    );
  }
}
