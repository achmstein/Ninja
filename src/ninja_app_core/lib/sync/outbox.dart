import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import '../network/app_failure.dart';
import '../network/network_status.dart';
import '../storage/key_value_store.dart';

/// One thing done on the device that the server must hear of: what it was, when it was done, and the
/// request id it is sent with every time (a repeat the server already has is a no-op).
@immutable
class OutboxEntry {
  const OutboxEntry({required this.id, required this.kind, required this.data, required this.at});

  /// The request id, the same on every try
  final String id;

  /// What it is, for the sender to know which call to make
  final String kind;

  /// Its fields, as the sender needs them
  final Map<String, dynamic> data;

  /// When it was done on the device (UTC), sent with it so a late arrival keeps the real time
  final DateTime at;

  Map<String, dynamic> toJson() => {'id': id, 'kind': kind, 'data': data, 'at': at.toUtc().toIso8601String()};

  factory OutboxEntry.fromJson(Map<String, dynamic> json) => OutboxEntry(
    id: json['id'] as String,
    kind: json['kind'] as String,
    data: (json['data'] as Map).cast<String, dynamic>(),
    at: DateTime.parse(json['at'] as String).toUtc(),
  );
}

/// What became of an entry: the server has it ([failure] null), or it turned it down
@immutable
class OutboxOutcome {
  const OutboxOutcome(this.entry, [this.failure]);
  final OutboxEntry entry;

  /// Why the server said no; null when it took it
  final AppFailure? failure;
}

/// What a device did, kept on it and delivered in order, whatever the line is doing
/// (docs/frontend-architecture-plan.md, "one way to fail").
///
/// Every action goes in here first and the screen shows it as done at once: the screen never
/// waits for the network, and an outage changes nothing on it. One sender delivers the entries
/// oldest first. One that cannot reach the server (or whose sign-in is being renewed) stops the
/// run and is tried again when the line is back or [deliver] is called; one the server refuses is
/// taken out and reported on [outcomes], since sending it again would only be refused again.
/// The entries are kept on the device, so a restart while offline loses nothing.
class Outbox {
  Outbox({
    required String storageKey,
    required KeyValueStore store,
    required Future<void> Function(OutboxEntry entry) send,
  }) : _key = storageKey,
       _store = store,
       _send = send {
    entries.value = _read();
    networkStatus.online.addListener(_onNetwork);
  }

  final String _key;
  final KeyValueStore _store;
  final Future<void> Function(OutboxEntry entry) _send;

  final _outcomes = StreamController<OutboxOutcome>.broadcast(sync: true);

  /// Each entry as it leaves, while it is still in [entries]: taken by the server, or turned down with why
  Stream<OutboxOutcome> get outcomes => _outcomes.stream;

  /// What the server has not had yet, oldest first
  final ValueNotifier<List<OutboxEntry>> entries = ValueNotifier(const []);

  Future<void>? _delivering;

  /// Keeps [entry] and starts delivering. Returns once it is kept, not once it is sent: the
  /// screen has nothing to wait for.
  Future<void> add(OutboxEntry entry) async {
    await _set([...entries.value, entry]);
    unawaited(deliver());
  }

  /// Sends what is waiting, oldest first; one run at a time, and a call during a run is folded into it
  Future<void> deliver() => _delivering ??= _run().whenComplete(() => _delivering = null);

  Future<void> _run() async {
    while (entries.value.isNotEmpty) {
      final entry = entries.value.first;
      try {
        await _send(entry);
      } catch (error) {
        final failure = AppFailure.from(error);
        // Not reached, the sign-in is being renewed, or the server could not take it just now (a
        // restart, a busy gateway): it waits, and so does everything after it
        if (_waits(failure)) return;
        _outcomes.add(OutboxOutcome(entry, failure));
        await _drop(entry);
        continue;
      }
      // Said before it leaves the list: a screen that lays entries over its own state takes it
      // over first, so it is never missing from both for a moment (a card flicking back)
      _outcomes.add(OutboxOutcome(entry));
      await _drop(entry);
    }
  }

  static bool _waits(AppFailure failure) => switch (failure) {
    OfflineFailure() || SignedOutFailure() => true,
    ServerFailure(:final status) => status == null || status == 408 || status == 429 || status >= 500,
    UnknownFailure() => false,
  };

  void _onNetwork() {
    if (networkStatus.online.value) unawaited(deliver());
  }

  Future<void> _drop(OutboxEntry entry) => _set([
    for (final e in entries.value)
      if (e.id != entry.id) e,
  ]);

  Future<void> _set(List<OutboxEntry> next) async {
    entries.value = List.unmodifiable(next);
    if (next.isEmpty) {
      await _store.remove(_key);
    } else {
      await _store.setString(_key, jsonEncode([for (final e in next) e.toJson()]));
    }
  }

  List<OutboxEntry> _read() {
    final raw = _store.getString(_key);
    if (raw == null) return const [];
    try {
      return List.unmodifiable([
        for (final e in jsonDecode(raw) as List<dynamic>) OutboxEntry.fromJson((e as Map).cast<String, dynamic>()),
      ]);
    } catch (_) {
      // Unreadable (an older shape): nothing is waiting
      return const [];
    }
  }

  void dispose() {
    networkStatus.online.removeListener(_onNetwork);
    unawaited(_outcomes.close());
    entries.dispose();
  }
}
