import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_app_core/network/app_failure.dart';
import 'package:ninja_app_core/network/network_status.dart';
import 'package:ninja_app_core/storage/key_value_store.dart';
import 'package:ninja_app_core/sync/outbox.dart';
import 'package:shared_preferences/shared_preferences.dart';

DioException _offline() => DioException(
  requestOptions: RequestOptions(path: 'x'),
  type: DioExceptionType.connectionError,
);

DioException _refused() => DioException(
  requestOptions: RequestOptions(path: 'x'),
  response: Response(
    requestOptions: RequestOptions(path: 'x'),
    statusCode: 400,
    data: 'No',
  ),
  type: DioExceptionType.badResponse,
);

OutboxEntry _entry(String id) =>
    OutboxEntry(id: id, kind: 'ready', data: {'order': id}, at: DateTime.utc(2026, 12, 12, 20));

void main() {
  late KeyValueStore store;
  late List<String> sent;
  late Object? failWith;
  final refused = <String>[];

  Outbox make() => Outbox(
    storageKey: 'test.outbox',
    store: store,
    send: (entry) async {
      if (failWith != null) throw failWith!;
      sent.add(entry.id);
    },
  )..outcomes.listen((o) => o.failure == null ? null : refused.add('${o.entry.id}:${o.failure.runtimeType}'));

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    store = await KeyValueStore.load();
    sent = [];
    failWith = null;
    refused.clear();
    networkStatus.online.value = true;
  });

  test('delivers in order, and is empty once the server has everything', () async {
    final outbox = make();
    await outbox.add(_entry('a'));
    await outbox.add(_entry('b'));
    await outbox.deliver();
    expect(sent, ['a', 'b']);
    expect(outbox.entries.value, isEmpty);
    expect(store.getString('test.outbox'), isNull);
  });

  test('waits while the server cannot be reached, keeps the order, and sends when the line is back', () async {
    final outbox = make();
    failWith = _offline();
    await outbox.add(_entry('a'));
    await outbox.add(_entry('b'));
    await outbox.deliver();
    expect(sent, isEmpty);
    expect([for (final e in outbox.entries.value) e.id], ['a', 'b']);

    failWith = null;
    networkStatus.online.value = false;
    networkStatus.online.value = true; // the line is back
    await outbox.deliver();
    expect(sent, ['a', 'b']);
  });

  test('an entry is reported while still listed, so a screen never sees it missing from both', () async {
    final outbox = make();
    final listedWhenSaid = <bool>[];
    outbox.outcomes.listen((o) => listedWhenSaid.add(outbox.entries.value.any((e) => e.id == o.entry.id)));
    await outbox.add(_entry('a'));
    await outbox.deliver();
    expect(listedWhenSaid, [true]);
    expect(outbox.entries.value, isEmpty);
  });

  test('a server that cannot take it just now (restarting) is waited for, not taken as a refusal', () async {
    final outbox = make();
    failWith = DioException(
      requestOptions: RequestOptions(path: 'x'),
      response: Response(requestOptions: RequestOptions(path: 'x'), statusCode: 503),
      type: DioExceptionType.badResponse,
    );
    await outbox.add(_entry('a'));
    await outbox.deliver();
    expect(refused, isEmpty);
    expect(outbox.entries.value, hasLength(1));

    failWith = null;
    await outbox.deliver();
    expect(sent, ['a']);
  });

  test('is kept on the device: a restart while offline loses nothing', () async {
    failWith = _offline();
    final before = make();
    await before.add(_entry('a'));
    await before.deliver();
    before.dispose();

    failWith = null;
    final after = make();
    expect([for (final e in after.entries.value) e.id], ['a']);
    expect(after.entries.value.single.at, DateTime.utc(2026, 12, 12, 20));
    await after.deliver();
    expect(sent, ['a']);
  });

  test('a refusal is taken out and said, and the rest still go', () async {
    final outbox = make();
    var first = true;
    final mixed = Outbox(
      storageKey: 'test.mixed',
      store: store,
      send: (entry) async {
        if (first) {
          first = false;
          throw _refused();
        }
        sent.add(entry.id);
      },
    )..outcomes.listen((o) => o.failure == null ? null : refused.add('${o.entry.id}:${o.failure is ServerFailure}'));
    await mixed.add(_entry('a'));
    await mixed.add(_entry('b'));
    await mixed.deliver();
    expect(refused, ['a:true']);
    expect(sent, ['b']);
    expect(mixed.entries.value, isEmpty);
    outbox.dispose();
  });
}
