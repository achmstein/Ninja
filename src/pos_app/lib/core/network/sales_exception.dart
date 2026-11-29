/// A rule the server refused (a 400 with a plain-text reason) — surfaced
/// to the cashier as the toast text, like pos_web shows `response.data`.
class SalesException implements Exception {
  final String message;
  const SalesException(this.message);

  @override
  String toString() => message;
}
