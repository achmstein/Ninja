import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/providers/branch_provider.dart';
import '../../places/providers/current_place_provider.dart';
import '../../cart/application/cart_service.dart';
import '../models/delivery_address.dart';
import '../data/delivery_repository.dart';
import '../../places/providers/at_branch_provider.dart';

/// The signed-in customer's saved addresses; none where the business does not deliver
class MyAddressesNotifier extends AsyncNotifier<List<DeliveryAddress>> {
  @override
  Future<List<DeliveryAddress>> build() async {
    final signedIn = ref.watch(authServiceProvider.select((a) => a.isAuthenticated));
    if (!signedIn || !ref.watch(featuresProvider.select((f) => f.delivery))) return const [];
    return ref.read(deliveryRepositoryProvider).addresses();
  }

  Future<void> refresh() async {
    final result = await AsyncValue.guard(build);
    if (ref.mounted) state = result;
  }
}

final myAddressesProvider = AsyncNotifierProvider<MyAddressesNotifier, List<DeliveryAddress>>(MyAddressesNotifier.new);

class DeliveryChoiceNotifier extends Notifier<DeliveryChoice> {
  @override
  DeliveryChoice build() {
    final owner = ref.watch(authServiceProvider.select((a) => a.userId));
    _restore(owner);
    return DeliveryChoice(owner: owner);
  }

  Future<void> _restore(String? owner) async {
    try {
      final raw = (await SharedPreferences.getInstance()).getString(choiceKey);
      if (raw == null || !ref.mounted) return;
      final json = jsonDecode(raw) as Map<String, dynamic>;
      // Someone else's choice: it goes
      if (json['owner'] != owner) return;
      final address = json['address'];
      state = DeliveryChoice(
        wanted: json['wanted'] as bool? ?? true,
        address: address is Map ? DeliveryAddress.fromJson(address.cast<String, dynamic>()) : null,
        owner: owner,
      );
    } catch (e) {
      debugPrint('Delivery choice not restored: $e');
    }
  }

  Future<void> _save() async {
    try {
      await (await SharedPreferences.getInstance()).setString(
        choiceKey,
        jsonEncode({'wanted': state.wanted, 'address': state.address?.toJson(), 'owner': state.owner}),
      );
    } catch (_) {}
  }

  void setWanted(bool wanted) {
    state = DeliveryChoice(wanted: wanted, address: state.address, owner: state.owner);
    _save();
  }

  void setAddress(DeliveryAddress? address) {
    state = DeliveryChoice(wanted: state.wanted, address: address, owner: state.owner);
    _save();
  }
}

final deliveryChoiceProvider = NotifierProvider<DeliveryChoiceNotifier, DeliveryChoice>(DeliveryChoiceNotifier.new);

/// The branch's answer for a pin, asked again when the branch changes; kept a minute
final deliveryQuoteProvider = FutureProvider.autoDispose.family<DeliveryQuote, ({double lat, double lng, int branchId})>((ref, key) async {
  final link = ref.keepAlive();
  Future<void>.delayed(const Duration(minutes: 1), link.close);
  return ref.read(deliveryRepositoryProvider).quote(key.lat, key.lng);
});

/// Which branches reach a pin; kept a minute
final deliveryResolutionProvider = FutureProvider.autoDispose.family<DeliveryResolution, ({double lat, double lng})>((ref, key) async {
  final link = ref.keepAlive();
  Future<void>.delayed(const Duration(minutes: 1), link.close);
  return ref.read(deliveryRepositoryProvider).resolve(key.lat, key.lng);
});

final deliveryStateProvider = Provider<DeliveryState>((ref) {
  final delivers = ref.watch(featuresProvider.select((f) => f.delivery));
  final branch = ref.watch(branchProvider.select((b) => b.selectedBranch));
  final branches = ref.watch(branchProvider.select((b) => b.branches));
  final destination = ref.watch(orderDestinationProvider);
  // The business delivers, and so does one of its branches: whichever the order is at now, the
  // address picks the one that brings it
  final offered = delivers &&
      destination == null &&
      branch != null &&
      branches.any((b) => b.isActive && b.isDeliveryEnabled && b.isOrderingEnabled);
  if (!offered) return const DeliveryState();

  final choice = ref.watch(deliveryChoiceProvider);
  final active = choice.wanted;
  // A saved address is one of theirs, or none (removed elsewhere)
  final saved = ref.watch(myAddressesProvider).value;
  final chosen = choice.address;
  final address = chosen != null && (chosen.id == null || saved == null || saved.any((a) => a.id == chosen.id)) ? chosen : null;

  final quote = active && address != null
      ? ref.watch(deliveryQuoteProvider((lat: address.latitude, lng: address.longitude, branchId: branch.id)))
      : null;
  // Which branches reach the address, asked of no branch in particular
  final resolution = active && address != null
      ? ref.watch(deliveryResolutionProvider((lat: address.latitude, lng: address.longitude)))
      : null;
  final reaching = resolution?.value;
  final serving = reaching != null ? servingBranch(reaching.branches, branches) : null;
  final servedBy = serving != null && serving.branchId != branch.id ? serving : null;
  final reached = reaching == null || serving != null;
  // The order follows the address to its branch, unless the customer is at this one
  final moveTo = servedBy != null && !ref.watch(atBranchProvider) ? servedBy.branchId : null;

  final answer = quote?.value;
  // While the order is on its way to the address's branch, this one's answer is not the one that counts
  final quoted = answer != null && address != null && !(resolution?.isLoading ?? false) && moveTo == null;
  final inRange = quoted && answer.delivers && answer.inRange;
  final minimum = quoted ? answer.minimumOrder : 0.0;
  final short = (minimum - ref.watch(cartTotalProvider)).clamp(0.0, double.infinity);
  final problem = deliveryProblem(
    active: active,
    hasAddress: address != null,
    quoted: quoted,
    quoteFailed: quote != null && quote.hasError && !quote.isLoading,
    inRange: inRange,
    zoneOff: quoted && answer.zoneOff,
    short: short,
  );
  final eta = inRange ? answer.etaMinutes : null;
  return DeliveryState(
    offered: true,
    active: active,
    address: address,
    fee: active && inRange && problem != DeliveryProblem.areaOff ? answer.fee : 0,
    minimum: minimum,
    short: short,
    quoted: quoted,
    inRange: inRange,
    zoneName: inRange ? answer.zoneName : null,
    etaMinutes: eta != null && eta > 0 ? eta : null,
    servedBy: servedBy,
    reached: reached,
    moveTo: moveTo,
    problem: problem,
  );
});
