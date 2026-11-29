import '../config.dart';

/// Auth state
class AuthState {
  final bool isAuthenticated;

  /// Holds one of the roles the app's backend policy accepts
  /// ([NinjaAppConfig.allowedRoles]): the only gate the app has
  final bool mayUseApp;
  final bool isOwner;
  final bool isInitializing;
  final String? accessToken;
  final String? refreshToken;
  final String? idToken;
  final String? userId;
  final String? email;
  final String? name;
  final List<String> roles;

  /// The branches this account may work in (the `branches` token claim);
  /// the app offers only these
  final List<int> branches;

  /// Given every branch (a `*` in the `branches` claim): a call centre's
  /// account, which holds a branch opened later too. [branches] lists none then.
  final bool allBranches;

  const AuthState({
    this.isAuthenticated = false,
    this.mayUseApp = false,
    this.isOwner = false,
    this.isInitializing = true,
    this.accessToken,
    this.refreshToken,
    this.idToken,
    this.userId,
    this.email,
    this.name,
    this.roles = const [],
    this.branches = const [],
    this.allBranches = false,
  });

  AuthState copyWith({
    bool? isAuthenticated,
    bool? mayUseApp,
    bool? isOwner,
    bool? isInitializing,
    String? accessToken,
    String? refreshToken,
    String? idToken,
    String? userId,
    String? email,
    String? name,
    List<String>? roles,
    List<int>? branches,
    bool? allBranches,
  }) {
    return AuthState(
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      mayUseApp: mayUseApp ?? this.mayUseApp,
      isOwner: isOwner ?? this.isOwner,
      isInitializing: isInitializing ?? this.isInitializing,
      accessToken: accessToken ?? this.accessToken,
      refreshToken: refreshToken ?? this.refreshToken,
      idToken: idToken ?? this.idToken,
      userId: userId ?? this.userId,
      email: email ?? this.email,
      name: name ?? this.name,
      roles: roles ?? this.roles,
      branches: branches ?? this.branches,
      allBranches: allBranches ?? this.allBranches,
    );
  }
}
