import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/ui/ui.dart';
import '../widgets/places_skeleton.dart';
import '../widgets/reservation_panel.dart';
import '../../../core/theme/theme_provider.dart';
import '../../../core/brand/brand_style.dart';
import '../../../core/brand/styles.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/widgets/notice_card.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/brand/brand_provider.dart';
import '../../../core/providers/branch_provider.dart';
import '../../../core/providers/branch_order.dart';
import '../../../core/services/location_service.dart';
import 'package:ninja_app_core/models/branch.dart';
import '../widgets/branch_switcher.dart';
import '../../../core/providers/current_route_provider.dart';
import '../models/place.dart';
import '../../../core/services/signalr_service.dart';
import '../models/place_models.dart';
import '../providers/place_providers.dart';
import '../widgets/your_room.dart';
import '../widgets/notify_me_banner.dart';
import '../widgets/place_list_item.dart';
import '../widgets/places_laid_out.dart';
import '../widgets/branch_dial.dart';
import '../providers/at_branch_provider.dart';
import '../application/branch_switch.dart';

export '../widgets/active_stay.dart';
export '../widgets/all_branches_sheet.dart';
export '../widgets/branch_dial.dart';
export '../widgets/notify_me_banner.dart';
export '../widgets/place_list_item.dart';
export '../widgets/place_row.dart';
export '../widgets/places_laid_out.dart';
export '../widgets/your_room.dart';

/// Rooms screen for viewing and reserving PlayStation rooms
class PlacesScreen extends ConsumerStatefulWidget {
  const PlacesScreen({super.key});

  @override
  ConsumerState<PlacesScreen> createState() => _PlacesScreenState();
}

class _PlacesScreenState extends ConsumerState<PlacesScreen> with WidgetsBindingObserver {
  Timer? _pollTimer;
  late final SignalRService _signalRService;
  final _scrollController = ScrollController();

  /// The place whose booking is open under its card: one at a time
  int? _openId;

  /// The branch picked on the dial; until then the one the customer is at, else the nearest
  int? _viewId;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _signalRService = ref.read(signalRServiceProvider);

    // Refresh when navigating to rooms tab
    ref.listenManual(currentRouteProvider, (previous, next) {
      if (next == '/places' && previous != '/places') {
        ref.read(myStaysProvider.notifier).refresh();
        ref.invalidate(placesProvider);
        _startPolling();
      } else if (previous == '/places' && next != '/places') {
        _stopPolling();
      }
    });

    _startPolling();

    // Scroll to top when a new reservation appears
    ref.listenManual(myReservationsProvider, (previous, next) {
      final hadReserved = openReservationOf(previous?.value ?? const []) != null;
      final hasReserved = openReservationOf(next.value ?? const []) != null;
      if (!hadReserved && hasReserved && _scrollController.hasClients) {
        _scrollController.animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
      }
    });

    // Join SignalR rooms group for realtime updates
    _signalRService.joinRoomsGroup();
  }

  @override
  void dispose() {
    _stopPolling();
    _scrollController.dispose();
    _signalRService.leaveRoomsGroup();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  void _startPolling() {
    _pollTimer?.cancel();
    _pollTimer = Timer.periodic(const Duration(seconds: 15), (_) {
      ref.read(myStaysProvider.notifier).refresh();
      // Every branch listed for booking, not only this one
      ref.invalidate(placesProvider);
    });
  }

  void _stopPolling() {
    _pollTimer?.cancel();
    _pollTimer = null;
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Refresh sessions when app comes to foreground
    // Use refresh (not invalidate) to keep showing existing rooms
    // while fetching — the first request after resume often fails
    // due to stale sockets, and invalidate would flash an error.
    if (state == AppLifecycleState.resumed) {
      ref.read(myStaysProvider.notifier).refresh();
      ref.invalidate(placesProvider);
    }
  }

  @override
  Widget build(BuildContext context) {
    final branchId = ref.watch(selectedBranchIdProvider);
    final l10n = AppLocalizations.of(context)!;
    final c = context.theme.colors;
    if (branchId == null) {
      return NinjaPage(title: l10n.rooms, children: const [SizedBox.shrink()]);
    }
    final roomsAsync = ref.watch(placesProvider(branchId));
    final stay = ref.watch(myStaysProvider).value?.where((s) => s.status == StayStatus.running).firstOrNull;
    // The customer's open reservation, once the list has answered; until then none, so the places show rather than wait on it
    final reservedSession = openReservationOf(ref.watch(myReservationsProvider).value ?? const []);
    final reservationsEnabled = ref.watch(featuresProvider).reservations && (ref.watch(branchProvider).selectedBranch?.isReservationsEnabled ?? true);
    final rooms = roomsAsync.value ?? const <Place>[];
    final free = rooms.where((r) => r.canBookNow).length;
    // One place at a time: a hold, or a clock running
    final canReserve = reservedSession == null && stay == null && reservationsEnabled;
    final allBusy = rooms.isNotEmpty && free == 0;
    final layout = BrandStyle.of(context).layout.places;
    final features = ref.watch(featuresProvider);
    final branches = ref.watch(branchProvider).branches;
    final atBranch = ref.watch(atBranchProvider);
    // Every branch that takes bookings, each under its own name (client_web's places.tsx): this one
    // always, and every other open one taking reservations once its places are in and there are some
    final groups = <({Branch branch, List<Place> places})>[
      for (final b in branches)
        if (b.id == branchId)
          (branch: b, places: rooms)
        else if (features.reservations && b.isActive && b.isReservationsEnabled)
          if (ref.watch(placesProvider(b.id)).value case final List<Place> list when list.isNotEmpty) (branch: b, places: list),
    ];
    final multi = groups.length > 1;
    final here = ref.watch(locationProvider).here;
    final anyPoint = groups.any((g) => g.branch.point != null);
    // There are branches to measure: a position the phone already gives; nothing asks on opening the tab
    if (multi && anyPoint) WidgetsBinding.instance.addPostFrameCallback((_) => ref.read(locationProvider.notifier).readQuietly());
    final ordered = [
      for (final (:item, :meters) in branchesByDistance([for (final g in groups) g.branch], branchId, here))
        (branch: item, places: groups.firstWhere((g) => g.branch.id == item.id).places, meters: meters),
    ];
    // A branch not taking bookings now: its places are there to read, never counted as free
    bool paused(Branch b) => !b.isReservationsEnabled;
    // One branch at a time, chosen on the dial (client_web's places.tsx): the one picked, else the one
    // the customer is at while it takes bookings, else the nearest that does, else the nearest
    final viewed = ordered.where((g) => g.branch.id == _viewId).firstOrNull ??
        ordered.where((g) => g.branch.id == branchId && !paused(g.branch)).firstOrNull ??
        ordered.where((g) => !paused(g.branch)).firstOrNull ??
        ordered.firstOrNull;
    // The branch the page is about: the one on the dial, or the customer's own
    final shownBranch = multi && viewed != null ? viewed.branch : ref.watch(branchProvider).selectedBranch;
    // Another branch's places book only while the customer is at none (a bill, a scanned table)
    bool canReserveAt(Branch b) =>
        reservedSession == null && stay == null && features.reservations && b.isReservationsEnabled && (b.id == branchId || !atBranch);

    // A hold open: the tab is the reservation, one slab between the top bar and the dock, while they walk over
    if (reservedSession != null && stay == null) {
      return Padding(
        padding: EdgeInsets.fromLTRB(8, 8, 8, MediaQuery.paddingOf(context).bottom + 8),
        child: ReservationPanel(key: ValueKey(reservedSession.id), reservation: reservedSession),
      );
    }

    // Across branches, every branch on the dial: the heading said this one's alone, under a dial of them all
    // A paused branch's places are not free to book, whatever their state
    final freeShown = multi
        ? ordered.where((g) => !paused(g.branch)).fold(0, (sum, g) => sum + g.places.where((p) => p.canBookNow).length)
        : free;
    return NinjaPage(
      title: l10n.rooms,
      // In a room the heading says where; otherwise how many places are free
      subtitle: stay != null
          ? AppText(l10n.ninjaYoureIn(stay.placeName.localized(context)))
          : reservedSession == null && rooms.isNotEmpty && reservationsEnabled
              ? AppText(l10n.bookFreeNow(freeShown))
              : null,
      action: HeaderAction(icon: const Icon(LucideIcons.history), onPress: () => context.push('/stays')),
      gap: 16,
      controller: _scrollController,
      onRefresh: () async {
        ref.invalidate(placesProvider);
        await ref.read(myStaysProvider.notifier).refresh();
      },
      children: [
        // In a room whose card is not on this list (another branch's): the slim card stands in for it
        if (stay != null && !rooms.any((r) => r.id == stay.placeId)) StayBanner(stay: stay),
        // Not taking bookings for now: the same notice as the menu's, for the branch looked at only
        if (shownBranch != null && paused(shownBranch))
          PausedNotice(title: l10n.reservationsPausedTitle, margin: EdgeInsets.zero),
        if (allBusy && reservedSession == null) const NotifyMeBanner(),
        // Booking across branches: the dial, nearest first once the customer's position is known, the way
        // to a branch on its own chip once it is chosen; under it, while the position is unknown, the way
        // to give it (the distances and the order come with it)
        if (multi && viewed != null)
          Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              BranchDial(
                branches: ordered,
                selectedId: viewed.branch.id,
                onSelect: (id) => setState(() {
                  _viewId = id;
                  _openId = null;
                }),
              ),
              if (anyPoint && here == null) ...[
                const SizedBox(height: 4),
                const Align(alignment: AlignmentDirectional.centerStart, child: UseMyLocationButton()),
              ],
            ],
          ),
        // One branch taking bookings: the branch changed by hand
        if (!multi && branches.length > 1 && !atBranch)
          Row(
            children: [
              const Spacer(),
              if (branches.length > 1 && !atBranch)
                Pressable(
                  onTap: () => showBranchSheet(context),
                  child: SizedBox(
                    height: 36,
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(LucideIcons.mapPin, size: 14, color: c.mutedForeground),
                        const SizedBox(width: 6),
                        AppText(
                          l10n.ninjaChangeBranch,
                          style: context.localeText(context.theme.typography.caption.copyWith(fontWeight: FontWeight.w600, color: c.mutedForeground)),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        ...roomsAsync.when(
          skipLoadingOnRefresh: true,
          // The skeletons take the shape the places will
          loading: () => [PlacesSkeleton(layout: layout)],
          // A stale socket after a resume: the places known stay up while the poll catches up
          error: (_, _) => roomsAsync.hasValue
              ? (multi && viewed != null ? _byBranch([viewed], stay, canReserveAt, layout) : _cards(rooms, stay, canReserve, layout))
              : [
                  EmptyState(
                    icon: LucideIcons.circleAlert,
                    title: l10n.failedToLoadRooms,
                    action: NinjaButton(
                      variant: NinjaButtonVariant.outline,
                      mainAxisSize: MainAxisSize.min,
                      onPress: () => ref.invalidate(placesProvider(branchId)),
                      child: AppText(l10n.retry),
                    ),
                  ),
                ],
          data: (rooms) => multi && viewed != null ? _byBranch([viewed], stay, canReserveAt, layout) : _cards(rooms, stay, canReserve, layout),
        ),
      ],
    );
  }

  /// Opens a place's booking, or closes it. Another branch's place moves the app to that branch first
  /// (the order comes along), then the booking opens as it would at home
  void _toggle(int placeId, int placeBranchId) {
    if (_openId == placeId) {
      setState(() => _openId = null);
      return;
    }
    requestBranchSwitch(context, ref, placeBranchId, then: () {
      if (mounted) setState(() => _openId = placeId);
    });
  }

  /// Booking across branches: the branch chosen on the dial, its places straight under it (the dial names
  /// it, how many are free and how far); in a room, that room leads as the hero and every other place
  /// follows quieter
  List<Widget> _byBranch(
    List<({Branch branch, List<Place> places, double? meters})> ordered,
    Stay? stay,
    bool Function(Branch) canReserveAt,
    PlacesLayout layout,
  ) {
    final branchId = ref.read(selectedBranchIdProvider);
    final mine = stay == null
        ? null
        : ordered.where((g) => g.branch.id == branchId).firstOrNull?.places.where((r) => r.id == stay.placeId).firstOrNull;
    final quiet = mine != null;
    return [
      if (stay != null && mine != null) YourRoomCard(stay: stay, place: mine),
      for (final group in ordered) ...[
        ..._laidOut(
          [for (final p in group.places) if (p != mine) p],
          !quiet && canReserveAt(group.branch),
          layout,
          quiet: quiet,
          placeBranchId: group.branch.id,
        ),
      ],
    ];
  }

  /// The places; in a room, that room first as the hero and the others after it, quieter: while the
  /// clock runs another place cannot be booked, so they are there to read rather than to tap
  List<Widget> _cards(List<Place> rooms, Stay? stay, bool canReserve, PlacesLayout layout) {
    final mine = stay == null ? null : rooms.where((r) => r.id == stay.placeId).firstOrNull;
    if (stay == null || mine == null) return _laidOut(rooms, canReserve, layout);
    final others = rooms.where((r) => r.id != mine.id).toList();
    return [
      YourRoomCard(stay: stay, place: mine),
      if (others.isNotEmpty) ...[
        SectionLabel(AppLocalizations.of(context)!.ninjaOtherPlaces),
        ..._laidOut(others, false, layout, quiet: true),
      ],
    ];
  }

  /// The places the way the business chose: a big card each, or the slim
  /// rows or tiles (those grouped by kind when there is more than one)
  List<Widget> _laidOut(List<Place> rooms, bool canReserve, PlacesLayout layout, {bool quiet = false, int? placeBranchId}) {
    final at = placeBranchId ?? ref.read(selectedBranchIdProvider) ?? 0;
    if (layout == PlacesLayout.cards) {
      return [
        for (final room in rooms) quiet ? Opacity(opacity: 0.6, child: _card(room, canReserve, at)) : _card(room, canReserve, at),
      ];
    }
    return [
      PlacesLaidOut(
        places: rooms,
        layout: layout,
        canReserve: canReserve,
        openId: _openId,
        quiet: quiet,
        onToggle: (id) => _toggle(id, at),
        onDone: (_) => setState(() => _openId = null),
      ),
    ];
  }

  Widget _card(Place room, bool canReserve, int placeBranchId) => PlaceListItem(
        key: ValueKey('$placeBranchId-${room.id}'),
        room: room,
        canReserve: canReserve,
        open: _openId == room.id && canReserve,
        onToggle: () => _toggle(room.id, placeBranchId),
        // Booked or turned down, the form goes; booked, the hold shows over the places
        onDone: (_) => setState(() => _openId = null),
      );
}
