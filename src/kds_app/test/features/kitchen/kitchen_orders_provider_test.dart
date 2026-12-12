import 'dart:async';
import 'package:ninja_app_core/brand/brand_provider.dart';
import 'package:ninja_app_core/brand/tenant_brand.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_app_core/network/network_status.dart';
import 'package:ninja_app_core/storage/key_value_store.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:kds_app/features/kitchen/models/kitchen_order.dart';
import 'package:kds_app/features/kitchen/models/kitchen_station.dart';
import 'package:kds_app/features/kitchen/providers/kitchen_orders_provider.dart';
import 'package:kds_app/features/kitchen/providers/station_provider.dart';
import 'package:kds_app/features/kitchen/data/kitchen_repository.dart';

/// The server in memory: answers the board, records every tap, and can be
/// held open or made to refuse
class _FakeKitchen implements KitchenRepository {
  List<KitchenOrder> orders = [];
  Object? failWith;
  Completer<void>? gate;
  final List<(int, bool, String)> calls = [];
  final List<DateTime?> pressedAt = [];

  /// Holds the next board fetch open until completed
  Completer<void>? holdBoard;

  /// The station each board fetch and each tap was for; null is the pass
  final List<int?> boardsFor = [];
  final List<int?> tapsFor = [];

  @override
  Future<List<KitchenOrder>> getKitchenOrders({int? stationId}) async {
    boardsFor.add(stationId);
    // Read now, answered when let go: an answer that arrives late is the board as it was
    final asItWas = List.of(orders);
    final hold = holdBoard;
    holdBoard = null;
    if (hold != null) await hold.future;
    return asItWas;
  }

  @override
  Future<List<KitchenStation>> getStations() async => const [];

  @override
  Future<void> setReady(
    int orderNumber,
    bool ready, {
    int? stationId,
    required String requestId,
    DateTime? at,
  }) async {
    calls.add((orderNumber, ready, requestId));
    pressedAt.add(at);
    tapsFor.add(stationId);
    if (gate != null) await gate!.future;
    if (failWith != null) throw failWith!;
    orders = [
      for (final order in orders)
        if (order.orderNumber == orderNumber)
          order.withReadyAt(ready ? DateTime.now().toUtc() : null)
        else
          order,
    ];
  }
}

final _now = DateTime.utc(2026, 9, 5, 20, 0);

KitchenOrder order(
  int number, {
  required int minutesAgo,
  DateTime? confirmedAt,
  DateTime? readyAt,
}) => KitchenOrder(
  orderNumber: number,
  date: _now.subtract(Duration(minutes: minutesAgo)),
  confirmedAt: confirmedAt,
  readyAt: readyAt,
);

void main() {
  late _FakeKitchen kitchen;
  late ProviderContainer container;

  setUp(() async {
    // A fresh device store each test: the outbox is kept in it
    SharedPreferences.setMockInitialValues({});
    await KeyValueStore.load();
    networkStatus.online.value = true;
    kitchen = _FakeKitchen();
    container = ProviderContainer(
      overrides: [
        featuresProvider.overrideWithValue(const TenantFeatures()),
        kitchenRepositoryProvider.overrideWithValue(kitchen),
      ],
    );
    // Disposing cancels the poll timer, so the test does not hang on it
    addTearDown(container.dispose);
  });

  test(
    'the board is oldest first by confirmation, the history newest ready first',
    () async {
      kitchen.orders = [
        order(
          3,
          minutesAgo: 2,
          confirmedAt: _now.subtract(const Duration(minutes: 2)),
        ),
        order(
          1,
          minutesAgo: 30,
          confirmedAt: _now.subtract(const Duration(minutes: 10)),
        ),
        order(
          2,
          minutesAgo: 5,
          readyAt: _now.subtract(const Duration(minutes: 1)),
        ),
        order(
          4,
          minutesAgo: 8,
          readyAt: _now.subtract(const Duration(minutes: 4)),
        ),
      ];
      final board = await container.read(kitchenOrdersProvider.future);
      expect([for (final o in board) o.orderNumber], [1, 4, 2, 3]);
      expect([for (final o in openOrders(board)) o.orderNumber], [1, 3]);
      expect([for (final o in finishedOrders(board)) o.orderNumber], [2, 4]);
    },
  );

  Future<void> delivered(ProviderContainer c) =>
      c.read(kitchenOutboxProvider).deliver();

  DioException offline() => DioException(
    requestOptions: RequestOptions(path: '7/ready'),
    type: DioExceptionType.connectionError,
  );

  test(
    'a station display asks for its own board and readies its own part',
    () async {
      final grill = ProviderContainer(
        overrides: [
          featuresProvider.overrideWithValue(const TenantFeatures()),
          kitchenRepositoryProvider.overrideWithValue(kitchen),
          selectedStationIdProvider.overrideWithValue(12),
        ],
      );
      addTearDown(grill.dispose);
      kitchen.orders = [order(7, minutesAgo: 3)];

      await grill.read(kitchenOrdersProvider.future);
      await grill.read(kitchenOrdersProvider.notifier).setReady(7, true);
      await delivered(grill);

      expect(kitchen.boardsFor, everyElement(12));
      expect(kitchen.tapsFor, [12]);
    },
  );

  test('the pass asks for every order whole', () async {
    kitchen.orders = [order(7, minutesAgo: 3)];

    await container.read(kitchenOrdersProvider.future);
    await container.read(kitchenOrdersProvider.notifier).setReady(7, true);
    await delivered(container);

    expect(kitchen.boardsFor, everyElement(isNull));
    expect(kitchen.tapsFor, [null]);
  });

  test(
    'a press moves the card at once without waiting for the server, and each carries its own request id and time',
    () async {
      kitchen.orders = [order(7, minutesAgo: 3)];
      await container.read(kitchenOrdersProvider.future);
      final notifier = container.read(kitchenOrdersProvider.notifier);

      kitchen.gate = Completer<void>();
      await notifier.setReady(
        7,
        true,
      ); // returns with the server still holding the request
      expect(
        container.read(kitchenOrdersProvider).value!.single.isReady,
        isTrue,
      );
      kitchen.gate!.complete();
      kitchen.gate = null;
      await delivered(container);
      await notifier.refresh();
      expect(
        container.read(kitchenOrdersProvider).value!.single.isReady,
        isTrue,
      );

      // Bring back: on the board again, the ready time forgotten
      await notifier.setReady(7, false);
      expect(
        container.read(kitchenOrdersProvider).value!.single.readyAt,
        isNull,
      );
      await delivered(container);
      await notifier.refresh();
      expect(
        container.read(kitchenOrdersProvider).value!.single.isReady,
        isFalse,
      );

      final ids = [for (final call in kitchen.calls) call.$3];
      expect(ids.toSet(), hasLength(2));
      expect(
        kitchen.pressedAt,
        everyElement(isNotNull),
        reason: 'the server is told when each was pressed',
      );
    },
  );

  test(
    'with the line down a card marked Ready stays off the board, and goes once the server answers',
    () async {
      kitchen.orders = [order(7, minutesAgo: 3)];
      await container.read(kitchenOrdersProvider.future);
      final notifier = container.read(kitchenOrdersProvider.notifier);

      kitchen.failWith = offline();
      await notifier.setReady(7, true);
      await delivered(container);
      await notifier
          .refresh(); // the poll: the server's board still has it open
      expect(
        container.read(kitchenOrdersProvider).value!.single.isReady,
        isTrue,
      );
      expect(container.read(kitchenWaitingProvider), 1);

      kitchen.failWith = null;
      await notifier.refresh();
      await delivered(container);
      await notifier.refresh();
      expect(
        kitchen.orders.single.isReady,
        isTrue,
        reason: 'the server has it now',
      );
      expect(
        container.read(kitchenOrdersProvider).value!.single.isReady,
        isTrue,
      );
      expect(container.read(kitchenWaitingProvider), 0);
      expect(
        kitchen.calls.map((c) => c.$3).toSet(),
        hasLength(1),
        reason: 'every try carried the one request id',
      );
    },
  );

  test(
    'a restart while offline loses nothing: the press is on the device and is sent',
    () async {
      kitchen.orders = [order(7, minutesAgo: 3)];
      await container.read(kitchenOrdersProvider.future);
      kitchen.failWith = offline();
      await container.read(kitchenOrdersProvider.notifier).setReady(7, true);
      await delivered(container);
      container.dispose();

      kitchen.failWith = null;
      final again = ProviderContainer(
        overrides: [
          featuresProvider.overrideWithValue(const TenantFeatures()),
          kitchenRepositoryProvider.overrideWithValue(kitchen),
        ],
      );
      addTearDown(again.dispose);
      final board = await again.read(kitchenOrdersProvider.future);
      expect(board.single.isReady, isTrue);
      await delivered(again);
      expect(kitchen.orders.single.isReady, isTrue);
    },
  );

  test(
    'Bring back then Ready: once Ready is pressed the card never comes back while it is sent',
    () async {
      kitchen.orders = [
        order(7, minutesAgo: 3).withReadyAt(DateTime.now().toUtc()),
      ];
      await container.read(kitchenOrdersProvider.future);
      final notifier = container.read(kitchenOrdersProvider.notifier);

      await notifier.setReady(7, false);
      await delivered(container);
      await notifier.refresh();
      expect(
        container.read(kitchenOrdersProvider).value!.single.isReady,
        isFalse,
      );

      // Every board the screen is given from the Ready press on
      final seen = <bool>[];
      final sub = container.listen(kitchenOrdersProvider, (_, next) {
        if (next.hasValue) seen.add(next.requireValue.single.isReady);
      });
      addTearDown(sub.close);
      await notifier.setReady(7, true);
      await delivered(container);
      await notifier.refresh();

      expect(seen, isNotEmpty);
      expect(
        seen,
        everyElement(isTrue),
        reason: 'the card never flicks back onto the board',
      );
    },
  );

  test(
    'a board answer that arrives late never takes back a card brought back since',
    () async {
      kitchen.orders = [
        order(7, minutesAgo: 3).withReadyAt(DateTime.now().toUtc()),
      ];
      await container.read(kitchenOrdersProvider.future);
      final notifier = container.read(kitchenOrdersProvider.notifier);

      // A poll asked before the press, still on its way (a slow line, another connection)
      final slow = kitchen.holdBoard = Completer<void>();
      final poll = notifier.refresh();
      await Future<void>.delayed(Duration.zero);

      final seen = <bool>[];
      final sub = container.listen(kitchenOrdersProvider, (_, next) {
        if (next.hasValue) seen.add(next.requireValue.single.isReady);
      });
      addTearDown(sub.close);
      await notifier.setReady(7, false);
      await delivered(container);
      await notifier.refresh();

      // The old answer lands last, with the order still ready on it
      slow.complete();
      await poll;

      expect(seen, isNotEmpty);
      expect(
        seen,
        everyElement(isFalse),
        reason: 'the card stays on the board',
      );
      expect(
        container.read(kitchenOrdersProvider).value!.single.isReady,
        isFalse,
      );
    },
  );

  test('a refusal puts the card back and says why', () async {
    kitchen.orders = [order(9, minutesAgo: 3)];
    await container.read(kitchenOrdersProvider.future);
    final notifier = container.read(kitchenOrdersProvider.notifier);

    kitchen.failWith = DioException(
      requestOptions: RequestOptions(path: '9/ready'),
      response: Response(
        requestOptions: RequestOptions(path: '9/ready'),
        statusCode: 400,
        data: 'Voided',
      ),
      type: DioExceptionType.badResponse,
    );
    await notifier.setReady(9, true);
    await delivered(container);
    await notifier.refresh();
    expect(
      container.read(kitchenOrdersProvider).value!.single.isReady,
      isFalse,
    );
    expect(container.read(kitchenRefusalProvider)?.orderNumber, 9);
    expect(container.read(kitchenWaitingProvider), 0);
  });
}
