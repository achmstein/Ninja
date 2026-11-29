import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../claim/claim_repository.dart';

/// Claiming a counter account from its link: what it holds, then claiming it with a password or
/// with Google or Apple. Each throws as the repository does.
class ClaimCommands {
  ClaimCommands(this._ref);

  final Ref _ref;

  Future<ClaimPreview> preview(String token) => _ref.read(claimRepositoryProvider).preview(token);

  /// The email to sign in with afterwards
  Future<String> claim(String token, String email, String password) =>
      _ref.read(claimRepositoryProvider).claim(token, email, password);

  Future<String> claimWithSocial(String token, String accessToken) =>
      _ref.read(claimRepositoryProvider).claimWithSocial(token, accessToken);
}

final claimCommandsProvider = Provider<ClaimCommands>(ClaimCommands.new);
