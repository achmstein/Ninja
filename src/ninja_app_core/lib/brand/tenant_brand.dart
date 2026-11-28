import 'dart:ui' show Brightness, Color, Locale;
import '../models/localized_text.dart';
import 'tenant_features.dart';
import 'tenant_wordmark.dart';
import 'tenant_theme.dart';
export 'tenant_features.dart';
export 'tenant_wordmark.dart';
export 'tenant_theme.dart';

/// The tenant this build runs for: name, brand color, logo, wordmark, theme
/// tokens, locale and the feature switches (`GET /api/tenant`). Cached
/// between runs, so the app paints the right brand before the network answers.
class TenantBrand {
  final LocalizedText name;

  /// `#rrggbb`, or null when the tenant keeps the neutral palette
  final String? primaryColorHex;

  /// Absolute URL of the uploaded mark, or null when there is none
  final String? logoUrl;

  /// The mark for dark pages, or null to use [logoUrl]
  final String? logoDarkUrl;

  /// The wide logos; the mark and the name stand in for a missing one
  final TenantWordmarks wordmarks;

  /// The business's cover photo, for the banner header; null when there is none
  final TenantCover? cover;
  final TenantTheme theme;
  final TenantLocale locale;

  /// `light` or `dark` for someone who has not chosen; null follows the device
  final String? defaultThemeMode;
  final TenantFeatures features;
  final int version;

  /// The customer site ("https://business.example.com"), or null when the stack
  /// was not told
  final String? customerUrl;

  /// The providers customers may sign in with ("google", "apple"); null when
  /// the stack does not say (an older one, or a brand cached before it did),
  /// which keeps both, as the app always offered them
  final Set<String>? socialProviders;

  /// "cafe", "restaurant", "cloud_kitchen" or "game_station"; null when the stack does not say
  final String? businessType;

  /// Whether the business has address search (Google Maps on, with the
  /// platform's key): the address form shows a search field above the map
  final bool addressSearch;

  /// The menu leaves out an item that is off or sold out; false shows it greyed
  /// and marked, as the customer's web does (the Brand page's switch)
  final bool hideSoldOutItems;

  /// How the till's sale pad shows the items, as the owner chose in admin:
  /// `photos` (a tile with each item's picture) or `compact` (text tiles,
  /// many more to a row, for a long menu). Photos when the stack does not say
  final String tillItems;

  /// The plan includes online payments, switched on or not: what guests paid
  /// stays readable on a bill after the owner switches them off (outside the
  /// plan the gateway refuses the module's calls)
  final bool onlinePaymentsInPlan;

  const TenantBrand({
    required this.name,
    this.primaryColorHex,
    this.logoUrl,
    this.logoDarkUrl,
    this.wordmarks = TenantWordmarks.none,
    this.cover,
    this.theme = TenantTheme.neutral,
    this.locale = TenantLocale.egypt,
    this.defaultThemeMode,
    this.features = TenantFeatures.all,
    this.version = 0,
    this.customerUrl,
    this.socialProviders,
    this.businessType,
    this.addressSearch = false,
    this.hideSoldOutItems = false,
    this.tillItems = 'photos',
    this.onlinePaymentsInPlan = false,
  });

  /// The sale pad shows text tiles instead of photos
  bool get compactTillItems => tillItems == 'compact';

  /// ISO 4217: what the business's money is counted in
  String get currency => locale.currency;

  /// Absolute URL of the English wide logo, the one paper prints
  String? get wordmarkUrl => wordmarks.en?.url;

  /// What a receipt prints at the top: the wide logo, else the mark, else nothing (the name stands in)
  String? get receiptImageUrl => wordmarkUrl ?? logoUrl;

  /// A cloud kitchen has no tables: an order is collected or brought, never eaten in
  bool get isCloudKitchen => businessType == 'cloud_kitchen';

  /// What a staff app shows until anything is known: no name, no color, no
  /// logo, every feature on. The customer app has its own, named Ninja.
  static const neutral = TenantBrand(name: LocalizedText(en: ''));

  /// The API's shape; relative URLs are relative to [baseUrl]; a feature the
  /// brand does not name takes its value from [unsaid]
  factory TenantBrand.fromApi(Map<String, dynamic> json,
      {required String baseUrl, TenantFeatures unsaid = TenantFeatures.all}) {
    final logo = json['logoUrl'] as String?;
    final logoDark = json['logoDarkUrl'] as String?;
    return TenantBrand(
      name: LocalizedText.parse(json['name']),
      primaryColorHex: brandHex(json['primaryColor'] as String?),
      logoUrl: logo == null ? null : brandAbsolute(logo, baseUrl),
      logoDarkUrl: logoDark == null ? null : brandAbsolute(logoDark, baseUrl),
      wordmarks: TenantWordmarks.parse(json['wordmarks'], baseUrl: baseUrl),
      cover: TenantCover.parse(json['cover'], baseUrl: baseUrl),
      theme: TenantTheme.parse(json['theme']),
      locale: TenantLocale.parse(json['locale']),

      defaultThemeMode: _mode(json['theme'] is Map ? (json['theme'] as Map)['mode'] : null),
      features: json['features'] is Map<String, dynamic>
          ? TenantFeatures.fromJson(json['features'] as Map<String, dynamic>, unsaid: unsaid)
          : unsaid,
      version: (json['version'] as num?)?.toInt() ?? 0,
      customerUrl: brandOrigin(json['customerUrl']),
      socialProviders: _social(json['auth'] is Map ? (json['auth'] as Map)['social'] : null),
      businessType: json['businessType'] as String?,
      addressSearch: json['maps'] is Map && (json['maps'] as Map)['search'] == true,
      hideSoldOutItems: json['hideSoldOutItems'] == true,
      tillItems: _tillItems(json['tillItems']),
      onlinePaymentsInPlan: _inPlan(json, 'onlinePayments'),
    );
  }

  /// A module in the plan: entitled to it, or switched on (a stack from before entitlements were sent)
  static bool _inPlan(Map<String, dynamic> json, String key) =>
      (json['entitlements'] is Map && (json['entitlements'] as Map)[key] == true) ||
      (json['features'] is Map && (json['features'] as Map)[key] == true);

  /// The API's auth.social ([{provider, hint}]) as the names the app offers
  static Set<String>? _social(Object? value) => value is List
      ? {for (final p in value) if (p is Map && p['provider'] is String) p['provider'] as String}
      : null;

  /// The cached shape (what [toJson] wrote); a cache from an older build
  /// simply lacks the newer keys, and one from before the locale was kept
  /// whole says only `currency`
  factory TenantBrand.fromJson(Map<String, dynamic> json, {TenantFeatures unsaid = TenantFeatures.all}) => TenantBrand(
        name: LocalizedText.parse(json['name']),
        primaryColorHex: brandHex(json['primaryColor'] as String?),
        logoUrl: json['logoUrl'] as String?,
        logoDarkUrl: json['logoDarkUrl'] as String?,
        wordmarks: TenantWordmarks.parse(json['wordmarks']),
        cover: TenantCover.parse(json['cover']),
        theme: TenantTheme.parse(json['theme']),
        locale: json['locale'] is Map<String, dynamic>
            ? TenantLocale.parse(json['locale'])
            : TenantLocale(currency: _currency(json['currency'])),
        // The cache keeps it at the top (toJson); the API's shape has it in the theme
        defaultThemeMode: _mode(json['defaultThemeMode'] ?? (json['theme'] is Map ? (json['theme'] as Map)['mode'] : null)),
        features: json['features'] is Map<String, dynamic>
            ? TenantFeatures.fromJson(json['features'] as Map<String, dynamic>, unsaid: unsaid)
            : unsaid,
        version: (json['version'] as num?)?.toInt() ?? 0,
        customerUrl: brandOrigin(json['customerUrl']),
        socialProviders: json['social'] is List ? {for (final p in json['social'] as List) if (p is String) p} : null,
        businessType: json['businessType'] as String?,
        addressSearch: json['addressSearch'] == true,
        hideSoldOutItems: json['hideSoldOutItems'] == true,
        tillItems: _tillItems(json['tillItems']),
        onlinePaymentsInPlan: json['onlinePaymentsInPlan'] == true,
      );

  Map<String, dynamic> toJson() => {
        'name': name.toJson(),
        'primaryColor': primaryColorHex,
        'logoUrl': logoUrl,
        'logoDarkUrl': logoDarkUrl,
        'wordmarks': wordmarks.toJson(),
        'cover': cover?.toJson(),
        'theme': theme.toJson(),
        'locale': locale.toJson(),
        'defaultThemeMode': defaultThemeMode,
        'features': features.toJson(),
        'version': version,
        'customerUrl': customerUrl,
        'social': socialProviders?.toList(),
        'businessType': businessType,
        'addressSearch': addressSearch,
        'hideSoldOutItems': hideSoldOutItems,
        'tillItems': tillItems,
        'onlinePaymentsInPlan': onlinePaymentsInPlan,
      };

  Color? get primaryColor => brandColor(primaryColorHex);

  /// The mark for a page of [brightness]; the dark one falls back to the light one
  String? logoFor(Brightness brightness) => (brightness == Brightness.dark ? logoDarkUrl : null) ?? logoUrl;

  /// The wide logo for [locale] on a page of [brightness], or null
  TenantWordmark? wordmarkFor(Locale locale, Brightness brightness) => wordmarks.resolve(locale, brightness);

  String displayName(Locale locale) => name.getText(locale);

  /// The first letter of the name, for the tile that stands in for a logo
  String initial(Locale locale) {
    final text = displayName(locale).trim();
    return text.isEmpty ? '' : text.substring(0, 1).toUpperCase();
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TenantBrand &&
          other.name == name &&
          other.primaryColorHex == primaryColorHex &&
          other.logoUrl == logoUrl &&
          other.logoDarkUrl == logoDarkUrl &&
          other.wordmarks == wordmarks &&
          other.cover == cover &&
          other.theme == theme &&
          other.locale == locale &&
          other.features == features &&
          other.version == version &&
          other.customerUrl == customerUrl &&
          other.businessType == businessType &&
          other.addressSearch == addressSearch &&
          other.hideSoldOutItems == hideSoldOutItems &&
          other.tillItems == tillItems &&
          other.onlinePaymentsInPlan == onlinePaymentsInPlan;

  @override
  int get hashCode => Object.hash(name, primaryColorHex, logoUrl, logoDarkUrl, wordmarks, cover, theme, locale, features, version, customerUrl, businessType, addressSearch, hideSoldOutItems, tillItems, onlinePaymentsInPlan);
}

String brandAbsolute(String url, String? baseUrl) => url.startsWith('http') || baseUrl == null ? url : '$baseUrl$url';

String? brandHex(String? value) {
  if (value == null) return null;
  final v = value.trim().toLowerCase();
  return RegExp(r'^#[0-9a-f]{6}$').hasMatch(v) ? v : null;
}

Color? brandColor(String? hex) => hex == null ? null : Color(0xFF000000 | int.parse(hex.substring(1), radix: 16));

/// `light` or `dark`, anything else follows the device
String? _mode(Object? value) => value == 'light' || value == 'dark' ? value as String : null;

/// An absolute http(s) origin without its trailing slash, else null
String? brandOrigin(Object? value) {
  if (value is! String) return null;
  final v = value.trim();
  if (!v.startsWith('http://') && !v.startsWith('https://')) return null;
  return v.endsWith('/') ? v.substring(0, v.length - 1) : v;
}

/// `compact` when the brand says so; anything else (none yet, an older stack) is `photos`
String _tillItems(Object? value) => value == 'compact' ? 'compact' : 'photos';

/// A currency code, or the platform's first market's when none is said
String _currency(Object? value) => value is String && value.trim().length == 3 ? value.trim().toUpperCase() : 'EGP';
