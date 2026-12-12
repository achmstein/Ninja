import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/brand/brand_provider.dart';
import 'package:ninja_app_core/network/app_failure.dart';
import 'package:ninja_app_core/network/server_clock.dart';
import 'package:ninja_app_core/providers/branch_provider.dart';
import 'package:ninja_app_core/storage/key_value_store.dart';
import 'package:ninja_app_core/sync/outbox.dart';
import 'package:uuid/uuid.dart';
import '../../../core/config/app_config.dart';
import '../data/kitchen_repository.dart';
import '../models/kitchen_order.dart';
import 'station_provider.dart';

/// A Ready or Bring back, as the outbox keeps it
const _readyKind = 'ready';

/// What the kitchen pressed, kept on the tablet and delivered in order (ninja_app_core's [Outbox]):
/// the board never waits for the server, and an outage changes nothing on it
final kitchenOutboxProvider = Provider<Outbox>((ref) {
  final outbox = Outbox(
    storageKey: 'kds.outbox',
    store: ref.read(keyValueStoreProvider),
    send: (entry) => ref
        .read(kitchenRepositoryProvider)
        .setReady(
          entry.data['order'] as int,
          entry.data['ready'] as bool,
          stationId: entry.data['station'] as int?,
          requestId: entry.id,
          at: entry.at,
        ),
  );
  ref.onDispose(outbox.dispose);
  return outbox;
});

/// A press the server turned down (an order since voided, a station since removed): the card is back
/// where the server has it, and the board says why
class KitchenRefusal {
  const KitchenRefusal(this.orderNumber, this.failure);
  final int orderNumber;
  final AppFailure failure;
}

class KitchenRefusalNotifier extends Notifier<KitchenRefusal?> {
  @override
  KitchenRefusal? build() => null;

  void say(KitchenRefusal refusal) => state = refusal;
}

final kitchenRefusalProvider =
    NotifierProvider<KitchenRefusalNotifier, KitchenRefusal?>(
      KitchenRefusalNotifier.new,
    );

/// The kitchen's day: every confirmed order of the last 24 hours, oldest
/// first, for the active branch (the X-Branch-Id header every request
/// carries) — on a station's display, that station's part of each. The
/// board shows the open ones, the history the ready ones.
///
/// What it shows is the server's board with this tablet's presses laid over it: those still in the
/// outbox, and those the server took after the last fetch began (that fetch answered with the board
/// from before them). A press shows at once, stays through any outage, and never comes back.
/// SignalR is the primary update path; the poll is only a fallback, as in kds_web's use-kitchen-orders.
class KitchenOrdersNotifier extends AsyncNotifier<List<KitchenOrder>> {
  Timer? _poll;

  /// The board as the server last answered it
  List<KitchenOrder> _server = const [];

  /// Board fetches are numbered as they are asked. Answers can arrive in any order (two connections,
  /// a slow line): only one asked after the newest already shown is shown, so an older answer never
  /// puts the board back to what it was.
  int _asked = 0;
  int _shown = 0;

  /// Presses the server has taken, each with the number of the last fetch asked before it was taken:
  /// laid over until a fetch asked after that answers (only such a fetch is sure to have the press)
  final Map<String, (OutboxEntry, int)> _taken = {};

  Outbox get _outbox => ref.read(kitchenOutboxProvider);

  @override
  Future<List<KitchenOrder>> build() async {
    ref.watch(selectedBranchIdProvider);
    ref.watch(selectedStationIdProvider);
    _poll?.cancel();
    // Not in the plan: the board says so, and nothing is asked for
    if (!ref.watch(featuresProvider.select((f) => f.kds))) return const [];
    final outbox = ref.watch(kitchenOutboxProvider);
    void onPress() {
      if (state.hasValue) state = AsyncData(_board());
    }

    outbox.entries.addListener(onPress);
    final outcomes = outbox.outcomes.listen(_settled);
    _poll = Timer.periodic(AppConfig.kitchenPoll, (_) => refresh());
    ref.onDispose(() {
      _poll?.cancel();
      outbox.entries.removeListener(onPress);
      unawaited(outcomes.cancel());
    });
    unawaited(outbox.deliver());
    // Another branch or station: whatever was asked for the one before is not shown
    final asked = _shown = ++_asked;
    final fetched = await _fetch();
    if (asked >= _shown) _show(asked, fetched);
    return _board();
  }

  Future<List<KitchenOrder>> _fetch() async => _sorted(
    await ref
        .read(kitchenRepositoryProvider)
        .getKitchenOrders(stationId: ref.read(selectedStationIdProvider)),
  );

  /// Refetch in place, and send whatever is still waiting. A failed poll keeps the last good board
  /// on screen rather than blanking it.
  Future<void> refresh() async {
    if (!ref.read(featuresProvider).kds) return;
    unawaited(_outbox.deliver());
    final asked = ++_asked;
    final result = await AsyncValue.guard(_fetch);
    // Overtaken by a newer answer: this one is the board from before it
    if (!ref.mounted || !result.hasValue || asked < _shown) return;
    _show(asked, result.requireValue);
    state = AsyncData(_board());
  }

  /// The answer to fetch number [asked] becomes the server's board, and the presses it is sure to
  /// have (taken before it was asked) stop being laid over
  void _show(int asked, List<KitchenOrder> orders) {
    _shown = asked;
    _server = orders;
    _taken.removeWhere((_, taken) => taken.$2 < asked);
  }

  /// Ready / Bring back: kept on the tablet and shown at once, sent when the server can be reached.
  /// Nothing to wait for and nothing thrown; a refusal comes back through [kitchenRefusalProvider].
  Future<void> setReady(int orderNumber, bool ready) => _outbox.add(
    OutboxEntry(
      id: const Uuid().v4(),
      kind: _readyKind,
      data: {
        'order': orderNumber,
        'ready': ready,
        'station': ref.read(selectedStationIdProvider),
      },
      at: serverClock.now().toUtc(),
    ),
  );

  /// A press left the outbox: taken (laid over until a fresh fetch has it), or turned down (said, and
  /// the card goes back to where the server has it)
  void _settled(OutboxOutcome outcome) {
    final failure = outcome.failure;
    if (failure == null) {
      _taken[outcome.entry.id] = (outcome.entry, _asked);
      // Laid over at once, before it leaves the outbox: the card stays where the press put it
      if (state.hasValue) state = AsyncData(_board());
    } else {
      ref
          .read(kitchenRefusalProvider.notifier)
          .say(KitchenRefusal(outcome.entry.data['order'] as int, failure));
    }
    unawaited(refresh());
  }

  /// The server's board with this screen's presses over it, oldest press first so the last one wins
  List<KitchenOrder> _board() {
    final station = ref.read(selectedStationIdProvider);
    final pressed = <int, OutboxEntry>{};
    for (final entry in [
      for (final taken in _taken.values) taken.$1,
      ..._outbox.entries.value,
    ]) {
      if (entry.kind == _readyKind && entry.data['station'] == station) {
        pressed[entry.data['order'] as int] = entry;
      }
    }
    if (pressed.isEmpty) return _server;
    return [
      for (final order in _server)
        switch (pressed[order.orderNumber]) {
          final OutboxEntry press
              when press.data['ready'] == true && !order.isReady =>
            order.withReadyAt(press.at),
          final OutboxEntry press
              when press.data['ready'] == false && order.isReady =>
            order.withReadyAt(null),
          _ => order,
        },
    ];
  }

  static List<KitchenOrder> _sorted(List<KitchenOrder> orders) =>
      [...orders]..sort((a, b) => a.since.compareTo(b.since));
}

final kitchenOrdersProvider =
    AsyncNotifierProvider<KitchenOrdersNotifier, List<KitchenOrder>>(
      KitchenOrdersNotifier.new,
    );

/// How many presses the server has not had yet: the board says so while the line is down
final kitchenWaitingProvider = Provider<int>((ref) {
  final outbox = ref.watch(kitchenOutboxProvider);
  void changed() => ref.invalidateSelf();
  outbox.entries.addListener(changed);
  ref.onDispose(() => outbox.entries.removeListener(changed));
  return outbox.entries.value.length;
});

/// The board: what is still to be made, oldest first
List<KitchenOrder> openOrders(List<KitchenOrder> orders) => [
  for (final order in orders)
    if (!order.isReady) order,
];

/// The history: what was finished today, newest first
List<KitchenOrder> finishedOrders(List<KitchenOrder> orders) => [
  for (final order in orders)
    if (order.isReady) order,
]..sort((a, b) => b.readyAt!.compareTo(a.readyAt!));
