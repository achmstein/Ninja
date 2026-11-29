import 'package:ninja_app_core/models/branch.dart';
import '../services/location_service.dart';

/// What a customer can tell of a branch right now: open, open but not taking orders, or closed
enum BranchOpenState { open, notOrdering, closed }

BranchOpenState branchOpenState(Branch branch) => !branch.isActive
    ? BranchOpenState.closed
    : branch.isOrderingEnabled
        ? BranchOpenState.open
        : BranchOpenState.notOrdering;

/// The branches in the order a customer meets them without a position: the
/// one they used last (the selected one) first, then the owner's order
List<Branch> lastUsedFirst(List<Branch> branches, int? selectedId) => [...branches]
  ..sort((a, b) {
    final aOn = a.id == selectedId;
    final bOn = b.id == selectedId;
    if (aOn != bOn) return aOn ? -1 : 1;
    return a.displayOrder.compareTo(b.displayOrder);
  });

/// The branches with how far each is, closest first once the customer's
/// position is known, else the one used last and then the owner's order
List<({Branch item, double? meters})> branchesByDistance(List<Branch> branches, int? selectedId, LatLng? here) =>
    byDistance(lastUsedFirst(branches, selectedId), here, (b) => b.point);

