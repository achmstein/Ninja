
/// The token in whatever the customer has: the link the business shared
/// (https://{business}/claim?token=…), scanned from its QR or pasted, or the
/// bare token. Null when it is neither.
String? claimTokenFrom(String? input) {
  final text = input?.trim() ?? '';
  if (text.isEmpty) return null;

  // A link pasted without its https:// still carries its ?token=
  final uri = Uri.tryParse(text.contains('token=') && !text.contains('://') ? 'https://$text' : text);
  if (uri != null && uri.hasScheme) {
    final token = uri.queryParameters['token']?.trim();
    return token != null && tokenShape.hasMatch(token) ? token : null;
  }
  return tokenShape.hasMatch(text) ? text : null;
}

/// The user's id (compact or dashed) and a base64url secret, joined by a dot
final tokenShape = RegExp(r'^[0-9A-Za-z-]{8,64}\.[A-Za-z0-9_-]{16,128}$');

/// Whose account a link hands over, and until when
class ClaimPreview {
  final String name;
  final String? phoneNumber;
  final DateTime? expiresAt;

  const ClaimPreview({required this.name, this.phoneNumber, this.expiresAt});

  factory ClaimPreview.fromJson(Map<String, dynamic> json) => ClaimPreview(
        name: (json['name'] as String?) ?? '',
        phoneNumber: json['phoneNumber'] as String?,
        expiresAt: DateTime.tryParse(json['expiresAt'] as String? ?? ''),
      );
}

/// Why a claim did not go through, in the words the screen shows
enum ClaimFailure {
  /// Not a link the business made, or one a newer link replaced
  invalid,
  expired,
  used,
  emailTaken,

  /// The Google or Apple account is already a customer here, with an account of its own
  accountExists,
  badEmail,
  badPassword,
  tooManyAttempts,
  network,
}

class ClaimException implements Exception {
  final ClaimFailure failure;
  const ClaimException(this.failure);

  @override
  String toString() => 'ClaimException($failure)';
}

/// What an answer from Identity means for the screen
ClaimFailure failureOf(int? status, Object? body) {
  final data = body is Map ? body : const <dynamic, dynamic>{};
  return switch (status) {
    404 => ClaimFailure.invalid,
    410 => data['reason'] == 'used' ? ClaimFailure.used : ClaimFailure.expired,
    409 => data['reason'] == 'accountExists' ? ClaimFailure.accountExists : ClaimFailure.emailTaken,
    400 => data['field'] == 'password' ? ClaimFailure.badPassword : ClaimFailure.badEmail,
    429 => ClaimFailure.tooManyAttempts,
    _ => ClaimFailure.network,
  };
}
