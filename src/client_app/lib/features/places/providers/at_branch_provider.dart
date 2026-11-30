import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../bills/providers/bills_providers.dart';
import '../models/place.dart';
import '../models/place_models.dart';
import 'current_place_provider.dart';
import 'place_providers.dart';

/// Whether the customer is at the branch: an open bill, a held place, a
/// running clock or a scanned table. The branch is not changed then: what
/// they have there is that branch's
final atBranchProvider = Provider<bool>((ref) {
  final openBill = ref.watch(myBillsProvider).value?.any((b) => b.isOpen) ?? false;
  final hold = openReservationOf(ref.watch(myReservationsProvider).value ?? const []) != null;
  final stay = ref.watch(myStaysProvider).value?.any((s) => s.status == StayStatus.running) ?? false;
  final scanned = ref.watch(activePlaceProvider) != null;
  return openBill || hold || stay || scanned;
});
