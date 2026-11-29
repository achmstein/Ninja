
/// Which bill to pay: one the customer is on, or whatever is open at the
/// table they sit at.
class PaySource {
  final int? ticketId;
  final int? placeId;
  final int? branchId;

  const PaySource.ticket(int this.ticketId)
      : placeId = null,
        branchId = null;

  const PaySource.place(int this.placeId, int this.branchId) : ticketId = null;

  @override
  bool operator ==(Object other) =>
      other is PaySource && other.ticketId == ticketId && other.placeId == placeId && other.branchId == branchId;

  @override
  int get hashCode => Object.hash(ticketId, placeId, branchId);
}

/// A refusal the server put in words (a 400's ProblemDetails.detail)
class PayException implements Exception {
  final String message;
  const PayException(this.message);

  @override
  String toString() => message;
}

/// Nothing is open at the table (404)
class NothingToPay implements Exception {
  const NothingToPay();
}

/// The guest's pretend checkout on a demo business's customer site, for a
/// payment still in checkout; null when the site is not known
Uri? simulatedCheckoutUrl(String? customerUrl, String key) {
  final origin = customerUrl?.trim();
  if (origin == null || origin.isEmpty) return null;
  final base = origin.endsWith('/') ? origin.substring(0, origin.length - 1) : origin;
  return Uri.tryParse('$base/pay/${key.replaceAll('-', '')}?simulate=1');
}

/// How often a bill on the bills tab re-reads what the table has paid
const tileRefresh = Duration(seconds: 15);
