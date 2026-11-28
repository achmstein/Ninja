import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../storage/key_value_store.dart';
import 'brand_repository.dart';
import 'tenant_brand.dart';

/// Same key the web apps use for their localStorage copy
const String _brandKey = 'ninja-brand';

/// The brand this device saw last time, so the first frame already carries it
/// (the store is read before the first frame)
TenantBrand? _cachedBrand(KeyValueStore store) {
  try {
    final raw = store.getString(_brandKey);
    return raw == null ? null : TenantBrand.fromJson(jsonDecode(raw) as Map<String, dynamic>);
  } catch (e) {
    debugPrint('Failed to read the cached brand: $e');
    return null;
  }
}

/// Drop the cached brand: the device is leaving this business
Future<void> forgetBrand() async {
  try {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_brandKey);
  } catch (_) {}
}

/// The tenant's brand: the cached copy first, the network's when it lands,
/// and [TenantBrand.neutral] until either is known.
class BrandNotifier extends Notifier<TenantBrand> {
  @override
  TenantBrand build() {
    refresh();
    return _cachedBrand(ref.read(keyValueStoreProvider)) ?? TenantBrand.neutral;
  }

  /// Re-read the brand; the screen follows and the cache is updated
  Future<void> refresh() async {
    try {
      final brand = await ref.read(tenantRepositoryProvider).getBrand();
      state = brand;
      await _save(brand);
    } catch (e) {
      debugPrint('Failed to load the brand: $e');
    }
  }

  Future<void> _save(TenantBrand brand) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_brandKey, jsonEncode(brand.toJson()));
    } catch (_) {
      // The next start just waits for the network
    }
  }
}

/// The business this board runs for. On screen the board is Ninja; the business's
/// switches are what the platform reads from here.
final brandProvider = NotifierProvider<BrandNotifier, TenantBrand>(BrandNotifier.new);

/// Every switch on until the brand is known
final featuresProvider = Provider<TenantFeatures>((ref) {
  return ref.watch(brandProvider).features;
});
