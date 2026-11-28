import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:go_router/go_router.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/layout/breakpoints.dart';
import '../../../core/widgets/skeleton.dart';
import '../../../l10n/app_localizations.dart';
import '../../customers/dialogs/customer_card_dialog.dart';
import '../../orders/providers/pending_orders_provider.dart';
import '../../orders/widgets/pending_orders.dart';
import '../../places/models/place.dart';
import '../../places/providers/places_provider.dart';
import '../../places/status.dart';
import '../../service_requests/widgets/service_requests_strip.dart';
import '../../tickets/models/ticket_summary.dart';
import '../../tickets/providers/tickets_provider.dart';
import '../../sale/providers/sale_provider.dart';
import '../../sale/widgets/customer_dialog.dart';
import '../../deliveries/widgets/deliveries_summary.dart';
import '../dialogs/new_ticket_dialog.dart';
import '../just_settled.dart';
import '../widgets/place_list.dart';
import '../../../core/theme/type_roles.dart';
import '../floor_actions.dart';
import '../floor_order.dart';
import '../widgets/floor_bills.dart';
import '../widgets/floor_header.dart';
import '../widgets/floor_parts.dart';

const _placesPrefsKey = 'pos.floor.places';
const _placesWidth = 240.0;

/// Two columns. The narrow one is the searchable list of places with no
/// bill yet, always in reach so opening one is a single tap. The wide one
/// is what is happening: the open bills by last activity. Neither grows with
/// the size of the building: the list scrolls and searches, the bills are
/// only the open ones.
class FloorScreen extends ConsumerStatefulWidget {
  const FloorScreen({super.key});

  @override
  ConsumerState<FloorScreen> createState() => _FloorScreenState();
}

class _FloorScreenState extends ConsumerState<FloorScreen> {
  FloorFilter _filter = FloorFilter.all;
  // The places column collapses so a busy floor gets the whole width; the
  // choice is remembered on this till
  bool _placesOpen = true;

  /// The places' search, drawn as the column's header
  final _placeSearch = TextEditingController();
  bool _openingTable = false;
  // A second-hand, only while a session runs or a reservation counts down
  Timer? _clock;
  // The bill just settled stays a moment, then folds away
  Timer? _fold;

  void _scheduleFold(Duration after) {
    _fold ??= Timer(after, () {
      _fold = null;
      if (mounted) ref.read(justSettledProvider.notifier).shown();
    });
  }

  void _syncClock(bool running) {
    if (running && _clock == null) {
      _clock = Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}));
    } else if (!running && _clock != null) {
      _clock!.cancel();
      _clock = null;
    }
  }

  @override
  void dispose() {
    _clock?.cancel();
    _fold?.cancel();
    _placeSearch.dispose();
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    SharedPreferences.getInstance().then((prefs) {
      if (mounted && prefs.getString(_placesPrefsKey) == 'closed') setState(() => _placesOpen = false);
    });
  }

  Future<void> _togglePlaces() async {
    setState(() => _placesOpen = !_placesOpen);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_placesPrefsKey, _placesOpen ? 'open' : 'closed');
  }

  Future<void> _newTab() async {
    final ticketId = await showNewTicketDialog(context);
    // A new bill has nothing on it yet: straight to the pad, pointed at it
    if (ticketId != null && mounted) context.go('/order/$ticketId');
  }

  // Search, then the card: no sale, no list of everyone
  Future<void> _findCustomer() async {
    final l10n = AppLocalizations.of(context)!;
    final picked = await showCustomerDialog(context, accountsOnly: true, title: l10n.findCustomer);
    final id = picked?.id;
    if (id == null || id.isEmpty || !mounted) return;
    await showCustomerCard(context, id: id, name: picked!.name, phone: picked.phone, addedAtCounter: picked.addedAtCounter);
  }

  FloorActions get _actions => FloorActions(ref, context, onOpening: (busy) {
        if (mounted) setState(() => _openingTable = busy);
      });

  Future<void> _pickPlace(int placeId) => _actions.pickPlace(placeId);


  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final tickets = ref.watch(openTicketsProvider);
    final placesState = ref.watch(placesProvider);
    // Places as people count them, and bills in the order of their places (floor_order)
    final sortedRooms = sortedPlaces(placesState.places);
    final compareBills = billOrder(sortedRooms);
    // First load of the room/table list: shimmer the column, not blank
    final placesLoading = placesState.isLoading && placesState.places.isEmpty;
    final pending = ref.watch(pendingOrdersProvider).value ?? const [];
    final sessions = placesState.openStays;
    final features = ref.watch(featuresProvider);
    // No tables to open or seat: the till is the open bills and the counter
    final cloudKitchen = ref.watch(isCloudKitchenProvider);
    // A tenant without the clock has no room bills to filter
    final rooms = features.timeBilling;
    // Reservations are the one thing not yet a bill that the cashier must
    // not miss: somebody is on their way, or due later today
    final reserved = features.reservations && !cloudKitchen ? placesState.openReservations.where((r) => r.isOpen).toList() : const <Reservation>[];
    final now = DateTime.now();
    Stay? stayForTicket(TicketSummary t) =>
        t.sessionId == null ? null : sessions.where((s) => s.id == t.sessionId && s.isRunning).firstOrNull;
    final bills = tickets.value ?? const <TicketSummary>[];
    // The bill settled on the ticket screen is gone from the list by now:
    // drawn once more where it was, it folds away and the grid closes up
    final justSettled = ref.watch(justSettledProvider);
    final leaving = justSettled != null && justSettled.fresh && tickets.hasValue && !bills.any((b) => b.id == justSettled.ticket.id)
        ? justSettled.ticket
        : null;
    if (justSettled != null && (leaving != null || !justSettled.fresh)) {
      _scheduleFold(leaving != null ? const Duration(milliseconds: 450) : Duration.zero);
    }
    _syncClock(reserved.isNotEmpty || bills.any((b) => stayForTicket(b) != null));
    final above = <Widget>[
      // A customer in a room is waiting on each of these, so they lead the
      // floor; app orders waiting for a tap come next. Both strips are
      // gone when nothing is pending.
      const ServiceRequestsStrip(),
      const PendingOrdersStrip(),
      // Deliveries out, one row however many: each lane's count, a tap from the board
      const DeliveriesSummary(),
      if (reserved.isNotEmpty)
        HoldsRow(
          reserved: reserved,
          places: placesState.places,
          now: now,
          onPick: (reservation) => _pickPlace(reservation.placeId),
        ),
    ];

    // A 64 header over each column, ruled off like the sale pad's: the
    // places' rule and the bills' meet in one line, and a rule on the side
    // the places meet the bills
    BoxDecoration headerRule() => BoxDecoration(border: Border(bottom: BorderSide(color: theme.colors.border)));

    Widget header({required bool compact}) => FloorHeader(
          compact: compact,
          placesOpen: _placesOpen,
          noPlaces: cloudKitchen,
          // Their card holds a tab and points: nothing to find them for without either
          canFindCustomer: features.tabs || features.loyalty,
          onTogglePlaces: _togglePlaces,
          // A new sale always starts empty, with nobody on it
          onNewSale: () {
            ref.read(saleProvider.notifier).clear();
            context.go('/sale');
          },
          onNewTab: _newTab,
          onReceipts: () => context.go('/receipts'),
          onFindCustomer: _findCustomer,
          onAvailability: () => context.go('/availability'),
        );

    final placeList = placesLoading
        ? const PlacesSkeleton()
        : PlaceList(
            places: sortedRooms,
            sessions: placesState.openStays,
            reservations: placesState.openReservations,
            // Its place frees up as the card folds
            tickets: [...?tickets.value, ?leaving],
            busy: _openingTable,
            timeBilling: features.timeBilling,
            onNewTab: _newTab,
            onPick: (place) => _pickPlace(place.id),
            search: _placeSearch,
          );

    // The bills scroll by themselves beside the places; on a phone they are
    // one part of a page that scrolls as a whole
    Widget billsBody({required bool scrolls}) => tickets.when(
          loading: () => Skeleton(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final (columns, width) = billColumns(context, constraints.maxWidth);
                return Wrap(
                  spacing: billGap,
                  runSpacing: billGap,
                  children: [
                    for (var i = 0; i < columns * 2; i++) SizedBox(width: width, child: billCardSkeleton(context)),
                  ],
                );
              },
            ),
          ),
          error: (e, _) => Center(
            child: Text(l10n.somethingWentWrong, style: theme.type.body.copyWith(color: theme.colors.mutedForeground)),
          ),
          data: (list) => FloorBills(
            bills: [...list, ?leaving]..sort(compareBills),
            above: above,
            // An order still waiting lights the bill it will land on
            waitingIds: {
              for (final b in list)
                if (pendingForTicket(pending, sessionId: b.sessionId, placeId: b.placeId).isNotEmpty) b.id,
            },
            // A running room shows its clock on the bill
            clocks: {
              for (final b in list)
                if (stayForTicket(b) case final s?) b.id: formatClock(s.elapsedSeconds(now)),
            },
            filter: _filter,
            onFilter: (filter) => setState(() => _filter = filter),
            rooms: rooms,
            scrolls: scrolls,
          ),
        );

    // No room for the places beside the bills: one page, the bills first
    // because they are what the screen is for, the places under them
    // (pos_web below `md`). The toggle still puts the places away.
    if (context.isNarrow) {
      final compact = context.isCompact;
      return SingleChildScrollView(
        padding: EdgeInsets.all(compact ? 12 : 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // A phone puts the buttons on a row of their own under the title
            header(compact: context.isCompact),
            const SizedBox(height: 20),
            billsBody(scrolls: false),
            if (_placesOpen && !cloudKitchen) ...[
              const SizedBox(height: 24),
              PlaceSearchField(controller: _placeSearch),
              const SizedBox(height: 8),
              placeList,
            ],
          ],
        ),
      );
    }

    return Row(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Places with no bill yet — scrolling on its own, collapsed away
        // when the cashier wants the full width
        if (_placesOpen && !cloudKitchen)
          Container(
            width: _placesWidth + 32,
            decoration: BoxDecoration(border: BorderDirectional(end: BorderSide(color: theme.colors.border))),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // The search is the column's header: the list needs no title
                Container(
                  height: Sizes.header,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  alignment: Alignment.center,
                  decoration: headerRule(),
                  child: PlaceSearchField(controller: _placeSearch),
                ),
                Expanded(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(16),
                    child: placeList,
                  ),
                ),
              ],
            ),
          ),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                height: Sizes.header,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                decoration: headerRule(),
                child: header(compact: false),
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: billsBody(scrolls: true),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
