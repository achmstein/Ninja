import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/config/app_config.dart';
import '../../call_centre/call_centre_mode.dart';
import 'package:ninja_app_core/utils/phone.dart';
import '../../customers/data/customer_search_repository.dart';
import '../models/delivery_order.dart';
import '../data/delivery_repository.dart';
import 'delivery_form_state.dart';
export 'delivery_form_state.dart';

/// The phone-order form's work, out of the widget: asking the branch about
/// a pasted location (debounced, the answer tied to the text it was for),
/// looking up the caller's earlier addresses by account or number, and
/// saying whose number it is as it is typed
class DeliveryFormController extends Notifier<DeliveryFormState> {
  Timer? _locationDebounce;
  Timer? _phoneDebounce;
  Timer? _sharePoll;
  String? _lastLocation;
  String? _lookedUpPhone;
  int _asks = 0;

  @override
  DeliveryFormState build() {
    ref.onDispose(() {
      _locationDebounce?.cancel();
      _phoneDebounce?.cancel();
      _sharePoll?.cancel();
    });
    return const DeliveryFormState();
  }

  /// A link for the caller to share where their phone is: made once per form
  /// (Send again sends the same one), then asked about every few seconds
  /// until the caller shares or it stops taking one. Null when it could not be made.
  Future<LocationShareLink?> makeShareLink({Duration poll = AppConfig.locationSharePoll}) async {
    if (state.shareMaking) return null;
    state = state.copyWith(shareMaking: true, shareFailed: false);
    try {
      final link = await ref.read(deliveryRepositoryProvider).createLocationShare();
      if (!ref.mounted) return null;
      state = state.copyWith(shareToken: link.token, shareMaking: false, shareExpired: false, clearShared: true);
      watchShare(link.token, poll: poll);
      return link;
    } catch (_) {
      if (ref.mounted) state = state.copyWith(shareMaking: false, shareFailed: true);
      return null;
    }
  }

  /// Wait for what comes back through [token]: a link sent earlier for this
  /// delivery, when the form opens on it again, or one just made
  void watchShare(String token, {Duration poll = AppConfig.locationSharePoll}) {
    _sharePoll?.cancel();
    if (state.shareToken != token) state = state.copyWith(shareToken: token);
    _sharePoll = Timer.periodic(poll, (_) => unawaited(readShare()));
  }

  /// Ask once whether the caller shared; stops the waiting when they did, or the link expired
  Future<void> readShare() async {
    final token = state.shareToken;
    if (token == null || state.shared != null || state.shareExpired) {
      _sharePoll?.cancel();
      return;
    }
    try {
      final share = await ref.read(deliveryRepositoryProvider).getLocationShare(token);
      if (!ref.mounted || state.shareToken != token) return;
      if (share.shared) {
        _sharePoll?.cancel();
        state = state.copyWith(shared: share);
      } else if (share.expired) {
        _sharePoll?.cancel();
        state = state.copyWith(shareExpired: true);
      }
    } catch (_) {
      // A blip: asked again on the next tick
    }
  }

  /// The location field changed. A cursor move or a selection is not a
  /// change: only new text is asked about. [startWith] is the area a sale
  /// being changed already goes to, when the form opens on it.
  void locationChanged(String text, {Duration debounce = AppConfig.deliveryLookupDebounce, DeliveryZone? startWith}) {
    final asked = text.trim();
    if (asked == _lastLocation) return;
    _lastLocation = asked;
    _locationDebounce?.cancel();
    // The old answer is not this text's: no pin until the new one comes
    state = state.copyWith(reading: asked.isNotEmpty, quoteFailed: false, picked: startWith);
    _locationDebounce = Timer(debounce, () => readLocation(asked));
  }

  /// The cashier picked the area the caller named, or cleared it (null): the
  /// branch is asked again at once, so the fee and minimum said are that
  /// area's, or the branch's own again
  void pickZone(DeliveryZone? zone) {
    if (zone == null && state.picked == null) return;
    _locationDebounce?.cancel();
    state = state.copyWith(picked: zone, clearPicked: zone == null, reading: true, quoteFailed: false);
    unawaited(readLocation(_lastLocation ?? ''));
  }

  /// Ask the branch about [location] (its terms, and the pin read from it),
  /// for the area picked by name when there is one
  Future<void> readLocation(String location) async {
    final asked = location.trim();
    final ask = ++_asks;
    try {
      final quote = await ref.read(deliveryRepositoryProvider).tillQuote(location: asked, zoneId: state.picked?.zoneId);
      if (!ref.mounted || ask != _asks) return;
      // The area picked, as the list has it now; taken off the list, the pick goes with it
      final picked = state.picked == null ? null : zoneById(quote.zones, state.picked!.zoneId);
      state = state.copyWith(quote: quote, quoteFor: asked, reading: false, quoteFailed: false, picked: picked, clearPicked: picked == null);
      await _readPinZone(asked, ask);
    } catch (_) {
      if (!ref.mounted || ask != _asks) return;
      // Nothing known about this text: a pin from an earlier text must not stand in for it
      state = state.copyWith(clearQuote: true, reading: false, quoteFailed: true);
    }
  }

  /// With an area picked by name the branch answers for that area: the pin's
  /// own area is asked apart, so one that disagrees is said, not overruled
  Future<void> _readPinZone(String asked, int ask) async {
    final picked = state.picked;
    if (picked == null || asked.isEmpty) {
      if (state.pinZone != null) state = state.copyWith(clearPinZone: true);
      return;
    }
    try {
      final own = (await ref.read(deliveryRepositoryProvider).tillQuote(location: asked)).zone;
      if (!ref.mounted || ask != _asks) return;
      state = own != null && own.zoneId != picked.zoneId ? state.copyWith(pinZone: own) : state.copyWith(clearPinZone: true);
    } catch (_) {
      // Only a hint: without it the area picked stands
    }
  }

  /// The phone field changed: the caller's earlier addresses once the number
  /// is whole, and whose number it is from its first few digits. [typed] is
  /// the field's own text; nothing is settled until the answers for it are in.
  void phoneChanged({required String? customerUserId, required String normalizedPhone, String typed = '', String country = ''}) {
    _phoneDebounce?.cancel();
    final asksWho = (customerUserId ?? '').isEmpty;
    final asked = _suggestFor(typed);
    final searching = asksWho && asked.isNotEmpty && (asked != _callerTyped || _callerAsking);
    final knownReading = normalizedPhone.isNotEmpty && normalizedPhone != state.knownFor;
    if (searching != state.searching || knownReading != state.knownReading) {
      state = state.copyWith(searching: searching, knownReading: knownReading);
    }
    _phoneDebounce = Timer(AppConfig.deliveryLookupDebounce, () {
      unawaited(lookUpKnown(customerUserId: customerUserId, normalizedPhone: normalizedPhone));
      if (asksWho) unawaited(lookUpCaller(typed: typed, normalizedPhone: normalizedPhone, country: country));
    });
  }

  /// The text customers are searched by: what was typed, once it has digits enough
  static String _suggestFor(String typed) => phoneDigitCount(typed) >= suggestPhoneDigits ? typed.trim() : '';

  String? _callerTyped;
  bool _callerAsking = false;
  bool _knownAsking = false;

  /// Whose number this is: the customer account that has exactly it, switched
  /// on (their name comes with it), and until there is one, the few customers
  /// whose numbers hold the digits typed so far, a tap away
  Future<void> lookUpCaller({required String typed, required String normalizedPhone, required String country}) async {
    final asked = _suggestFor(typed);
    if (asked == _callerTyped) return;
    _callerTyped = asked;
    if (asked.isEmpty) {
      _callerAsking = false;
      state = state.copyWith(clearAccount: true, suggestions: const [], searching: false);
      return;
    }
    _callerAsking = true;
    if (!state.searching) state = state.copyWith(searching: true);

    var found = const <IdentityUser>[];
    try {
      found = [
        for (final u in await ref.read(customerSearchRepositoryProvider).search(asked, max: maxCallerSuggestions + 1))
          if (u.enabled && (u.phoneNumber ?? '').isNotEmpty) u,
      ];
    } catch (_) {
      // Only a convenience: the cashier types the number out
    }
    if (!ref.mounted || _callerTyped != asked) return;

    IdentityUser? exact;
    for (final u in found) {
      if (normalizePhone(u.phoneNumber, country) == normalizedPhone) {
        exact = u;
        break;
      }
    }
    // A whole number the search did not pair: the server reads it its own way
    if (exact == null && phoneDigitCount(typed) >= minDeliveryPhoneDigits) {
      try {
        final match = (await ref.read(counterCustomerRepositoryProvider).lookup(phone: normalizedPhone)).match;
        if (!ref.mounted || _callerTyped != asked) return;
        if (match != null && match.enabled) exact = match;
      } catch (_) {
        // Only a convenience: the cashier types the name
        if (!ref.mounted || _callerTyped != asked) return;
      }
    }
    _callerAsking = false;
    state = exact != null
        ? state.copyWith(account: exact, suggestions: const [], searching: false)
        : state.copyWith(clearAccount: true, suggestions: found.take(maxCallerSuggestions).toList(), searching: false);
  }

  /// Where this customer had deliveries before, and the addresses they saved
  /// in the app: by their account when they have one, and by their number
  Future<void> lookUpKnown({required String? customerUserId, required String normalizedPhone}) async {
    final hasAccount = (customerUserId ?? '').isNotEmpty;
    if (!hasAccount && normalizedPhone.isEmpty) {
      // An answer still on its way is for a number no longer in the field
      _lookedUpPhone = null;
      _knownAsking = false;
      if (state.known.isNotEmpty || state.knownReading || state.knownFor != null) {
        state = state.copyWith(known: const [], knownReading: false, clearKnownFor: true);
      }
      return;
    }
    // Answered already, or being asked now
    if (normalizedPhone == state.knownFor || (normalizedPhone == _lookedUpPhone && _knownAsking)) return;
    _lookedUpPhone = normalizedPhone;
    _knownAsking = true;
    state = state.copyWith(knownReading: true);
    try {
      final known = await ref.read(deliveryRepositoryProvider).knownAddresses(
          customerUserId: customerUserId,
          phone: normalizedPhone,
          // The call centre answers for every branch: any of them may have delivered there
          everyBranch: ref.read(callCentreModeProvider));
      if (!ref.mounted || _lookedUpPhone != normalizedPhone) return;
      _knownAsking = false;
      // The same door once, whichever list it came from
      final seen = <String>{};
      state = state.copyWith(known: [for (final a in known) if (seen.add(a.identity)) a], knownFor: normalizedPhone, knownReading: false);
    } catch (_) {
      // Only a convenience: the cashier types the address
      if (!ref.mounted || _lookedUpPhone != normalizedPhone) return;
      _knownAsking = false;
      state = state.copyWith(knownReading: false);
    }
  }
}

final deliveryFormControllerProvider =
    NotifierProvider.autoDispose<DeliveryFormController, DeliveryFormState>(DeliveryFormController.new);
