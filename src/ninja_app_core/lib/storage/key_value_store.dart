import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// What an app keeps on the device between runs (docs/frontend-architecture-plan.md,
/// "Persistence"): loaded once before the first frame by [KeyValueStore.load], then read
/// synchronously, so a provider starts from the saved value instead of a module-level
/// copy seeded by an initialize call. Until it is loaded (a test that does not need it)
/// it is an empty store kept in memory.
abstract interface class KeyValueStore {
  int? getInt(String key);
  String? getString(String key);
  bool? getBool(String key);
  Future<void> setInt(String key, int value);
  Future<void> setString(String key, String value);
  Future<void> setBool(String key, bool value);
  Future<void> remove(String key);

  /// Reads the device's store once; call before runApp (and in a test that seeded
  /// SharedPreferences.setMockInitialValues)
  static Future<KeyValueStore> load() async => _current = _PreferencesStore(await SharedPreferences.getInstance());

  /// The store [load] read, or an empty one in memory
  static KeyValueStore get current => _current ??= _MemoryStore();

  static KeyValueStore? _current;
}

final keyValueStoreProvider = Provider<KeyValueStore>((ref) => KeyValueStore.current);

class _PreferencesStore implements KeyValueStore {
  _PreferencesStore(this._prefs);

  final SharedPreferences _prefs;

  @override
  int? getInt(String key) => _prefs.getInt(key);
  @override
  String? getString(String key) => _prefs.getString(key);
  @override
  bool? getBool(String key) => _prefs.getBool(key);
  @override
  Future<void> setInt(String key, int value) => _prefs.setInt(key, value);
  @override
  Future<void> setString(String key, String value) => _prefs.setString(key, value);
  @override
  Future<void> setBool(String key, bool value) => _prefs.setBool(key, value);
  @override
  Future<void> remove(String key) => _prefs.remove(key);
}

class _MemoryStore implements KeyValueStore {
  final _values = <String, Object>{};

  @override
  int? getInt(String key) => _values[key] as int?;
  @override
  String? getString(String key) => _values[key] as String?;
  @override
  bool? getBool(String key) => _values[key] as bool?;
  @override
  Future<void> setInt(String key, int value) async => _values[key] = value;
  @override
  Future<void> setString(String key, String value) async => _values[key] = value;
  @override
  Future<void> setBool(String key, bool value) async => _values[key] = value;
  @override
  Future<void> remove(String key) async => _values.remove(key);
}
