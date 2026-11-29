import 'package:flutter/foundation.dart';
import 'package:ninja_app_core/utils/phone.dart';
import '../../customers/data/customer_search_repository.dart';
import '../models/delivery_order.dart';

/// The three steps of a phone call: who is calling, where it goes, then a look over it and send
enum DeliveryStep { who, where, check }

/// Enough digits to be a whole number: worth asking whether the caller had deliveries before
const minDeliveryPhoneDigits = 8;

/// Digits enough to start offering the customers whose number holds them
const suggestPhoneDigits = 5;

/// The most customers offered for the digits typed
const maxCallerSuggestions = 4;

/// The step the form opens on. Changing a delivery already made opens on its
/// last step: everything is there to look over. A sale that already says who
/// it is for, name and whole number, is not asked twice: it opens on where.
DeliveryStep firstDeliveryStep({required bool changing, String? customerName, String? customerPhone}) {
  if (changing) return DeliveryStep.check;
  final known = (customerName ?? '').trim().isNotEmpty && phoneDigitCount(customerPhone ?? '') >= minDeliveryPhoneDigits;
  return known ? DeliveryStep.where : DeliveryStep.who;
}

/// Who a number is, said under it as it is typed: a customer with an account,
/// someone delivered to before, or a new caller
enum DeliveryCaller { customer, calledBefore, newCaller }

/// What the phone-order form knows besides what is typed: the branch's
/// answer for the location it last asked about, whether it is asking, and the
/// caller's earlier addresses
@immutable
class DeliveryFormState {
  /// The branch's answer, for [quoteFor]
  final TillDeliveryQuote? quote;

  /// The pasted location [quote] answered (trimmed); its pin belongs to that text only
  final String? quoteFor;

  /// Asking the branch about the location in the field
  final bool reading;

  /// The last ask failed: no pin is known for the field
  final bool quoteFailed;

  final List<KnownAddress> known;

  /// The number [known] was asked for (empty for an account alone); null before any answer
  final String? knownFor;

  /// Asking for the earlier addresses of the number in the field
  final bool knownReading;

  /// The named area the cashier picked by name, as the branch's list has it
  final DeliveryZone? picked;

  /// With an area picked by name, the other area the pin itself falls in:
  /// said to the cashier with a way to use it, never taken over quietly
  final DeliveryZone? pinZone;

  /// The customer account that has the number typed, when there is one
  final IdentityUser? account;

  /// Until a number is an account's: the few customers whose numbers hold the digits typed so far
  final List<IdentityUser> suggestions;

  /// Asking who the digits typed belong to
  final bool searching;

  /// The location link sent to the caller, while the form waits for it or after
  final String? shareToken;

  /// Making the link
  final bool shareMaking;

  /// The link could not be made
  final bool shareFailed;

  /// The caller's point, once they shared it through the link
  final LocationShare? shared;

  /// The link stopped taking a location before the caller shared one
  final bool shareExpired;

  const DeliveryFormState({
    this.quote,
    this.quoteFor,
    this.reading = false,
    this.quoteFailed = false,
    this.known = const [],
    this.knownFor,
    this.knownReading = false,
    this.picked,
    this.pinZone,
    this.account,
    this.suggestions = const [],
    this.searching = false,
    this.shareToken,
    this.shareMaking = false,
    this.shareFailed = false,
    this.shared,
    this.shareExpired = false,
  });

  /// A link was sent and the caller has not shared yet: the form waits
  bool get shareWaiting => shareToken != null && shared == null && !shareExpired;

  /// The area the delivery goes to: the one picked by name, else the one the
  /// pin fell in. The quote's fee and minimum are then that area's. An area
  /// switched off is never chosen by a pin: it takes the cashier's own taps.
  DeliveryZone? get zone => picked ?? (pinInOffArea ? null : quote?.zone);

  /// The pin fell in an area that is switched off, and the cashier picked none by name
  bool get pinInOffArea => picked == null && quote?.zoneId != null && (quote!.zoneOff || quote!.zone?.on == false);

  /// Who [normalizedPhone] is, once both answers for it are in: null while
  /// the number is not whole, while asking, and while customers are offered
  /// for its digits (the list says it then)
  DeliveryCaller? callerFor(String normalizedPhone) {
    if (account != null) return DeliveryCaller.customer;
    if (normalizedPhone.isEmpty || suggestions.isNotEmpty) return null;
    if (searching || knownReading || knownFor != normalizedPhone) return null;
    return known.isEmpty ? DeliveryCaller.newCaller : DeliveryCaller.calledBefore;
  }

  DeliveryFormState copyWith({
    TillDeliveryQuote? quote,
    String? quoteFor,
    bool? reading,
    bool? quoteFailed,
    List<KnownAddress>? known,
    String? knownFor,
    bool clearKnownFor = false,
    bool? knownReading,
    List<IdentityUser>? suggestions,
    bool? searching,
    bool clearQuote = false,
    DeliveryZone? picked,
    bool clearPicked = false,
    DeliveryZone? pinZone,
    bool clearPinZone = false,
    IdentityUser? account,
    bool clearAccount = false,
    String? shareToken,
    bool? shareMaking,
    bool? shareFailed,
    LocationShare? shared,
    bool clearShared = false,
    bool? shareExpired,
  }) =>
      DeliveryFormState(
        quote: clearQuote ? null : quote ?? this.quote,
        quoteFor: clearQuote ? null : quoteFor ?? this.quoteFor,
        reading: reading ?? this.reading,
        quoteFailed: quoteFailed ?? this.quoteFailed,
        known: known ?? this.known,
        knownFor: clearKnownFor ? null : knownFor ?? this.knownFor,
        knownReading: knownReading ?? this.knownReading,
        suggestions: suggestions ?? this.suggestions,
        searching: searching ?? this.searching,
        picked: clearPicked ? null : picked ?? this.picked,
        pinZone: clearPinZone ? null : pinZone ?? this.pinZone,
        account: clearAccount ? null : account ?? this.account,
        shareToken: shareToken ?? this.shareToken,
        shareMaking: shareMaking ?? this.shareMaking,
        shareFailed: shareFailed ?? this.shareFailed,
        shared: clearShared ? null : shared ?? this.shared,
        shareExpired: shareExpired ?? this.shareExpired,
      );

  /// The pin for what is in the field now: only when the branch answered
  /// exactly this text and read a point from it
  ({double latitude, double longitude})? pinFor(String location) {
    final text = location.trim();
    final q = quote;
    if (text.isEmpty || q == null || quoteFor != text || !q.pinned) return null;
    return (latitude: q.latitude!, longitude: q.longitude!);
  }
}
