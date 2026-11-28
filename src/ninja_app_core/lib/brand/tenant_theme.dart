import 'dart:ui' show Color;
import 'package:flutter/foundation.dart' show mapEquals;
import 'package:ninja_app_core/utils/phone.dart' as phones;
import 'tenant_brand.dart';

/// Where the tenant trades: what its prices are counted in, what its
/// clock says and which language its customers read first. Tenant one's
/// values stand in until the brand is known.
class TenantLocale {
  /// ISO 3166-1 alpha-2
  final String country;

  /// ISO 4217
  final String currency;

  /// IANA
  final String timeZone;

  /// `ar` or `en`
  final String language;

  /// `standard` or `egyptian`: which Arabic the app speaks
  final String arabicStyle;

  /// `both`, `ar` or `en`: the languages the business writes its menu, places
  /// and names in. A one-language business's app speaks that language and offers
  /// no switch.
  final String contentLanguages;

  /// The loose shape the tenant's sign-in page holds a number to. The app
  /// itself reads a number against the country ([isValidPhone]); this is only
  /// carried as the tenant sends it.
  final String phonePattern;

  /// A mobile as the country writes one, to show in a phone field: `010 01234567`
  final String phonePlaceholder;

  const TenantLocale({
    this.country = 'EG',
    this.currency = 'EGP',
    this.timeZone = 'Africa/Cairo',
    this.language = 'ar',
    this.arabicStyle = 'egyptian',
    this.contentLanguages = 'both',
    this.phonePattern = r'^\+?[0-9]{7,15}$',
    this.phonePlaceholder = '',
  });

  /// Whether this is a customer's number here: a mobile of the business's
  /// country, however it is typed or a phone's autofill hands it over.
  bool isValidPhone(String phone) => phones.isValidPhone(phone, country);

  /// The number in the one international form it is sent and kept in
  /// (+201012345678); what was typed, without its separators, when it is not
  /// a number here.
  String normalizePhone(String phone) => phones.normalizePhone(phone, country);

  /// A kept number as people here write it (010 12345678), for showing: inside
  /// a left-to-right isolate, so in an Arabic line its groups keep their order.
  String showPhone(String? phone) {
    final shown = phones.formatPhone(phone, country);
    return shown.isEmpty ? shown : '\u2066$shown\u2069';
  }

  /// The same number bare, for a field someone types in.
  String editablePhone(String? phone) => phones.formatPhone(phone, country);

  /// The app's Arabic: Modern Standard is the `ar_001` locale, Egyptian the plain `ar`
  bool get speaksStandardArabic => arabicStyle == 'standard';

  /// The business writes one language only: the app speaks it, with no switch
  bool get writesOneLanguage => contentLanguages != 'both';

  static const egypt = TenantLocale();

  static TenantLocale parse(Object? json) {
    if (json is! Map<String, dynamic>) return egypt;
    String read(String key, String fallback) {
      final value = (json[key] as String?)?.trim();
      return value == null || value.isEmpty ? fallback : value;
    }

    return TenantLocale(
      country: read('country', egypt.country).toUpperCase(),
      currency: read('currency', egypt.currency).toUpperCase(),
      timeZone: read('timeZone', egypt.timeZone),
      language: read('language', egypt.language).toLowerCase(),
      // Older stacks do not say: Egyptian for Egypt, Standard anywhere else
      arabicStyle: read('arabicStyle', read('country', egypt.country).toUpperCase() == 'EG' ? 'egyptian' : 'standard')
          .toLowerCase(),
      // Older stacks do not say: both
      contentLanguages: switch (read('contentLanguages', 'both').toLowerCase()) {
        'ar' => 'ar',
        'en' => 'en',
        _ => 'both',
      },
      phonePattern: read('phonePattern', egypt.phonePattern),
      phonePlaceholder: read('phonePlaceholder', egypt.phonePlaceholder),
    );
  }

  Map<String, dynamic> toJson() => {
        'country': country,
        'currency': currency,
        'timeZone': timeZone,
        'language': language,
        'arabicStyle': arabicStyle,
        'contentLanguages': contentLanguages,
        'phonePattern': phonePattern,
        'phonePlaceholder': phonePlaceholder,
      };

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TenantLocale &&
          other.country == country &&
          other.currency == currency &&
          other.timeZone == timeZone &&
          other.language == language &&
          other.arabicStyle == arabicStyle &&
          other.contentLanguages == contentLanguages &&
          other.phonePattern == phonePattern;

  @override
  int get hashCode => Object.hash(country, currency, timeZone, language, arabicStyle, contentLanguages, phonePattern);
}

/// The dark scheme's own seeds, for a brand whose lifted colours do not
/// suit it; null derives everything from the light seeds.
class TenantThemeDark {
  final String? primaryHex;
  final String? accentHex;
  final String? surfaceHex;

  const TenantThemeDark({this.primaryHex, this.accentHex, this.surfaceHex});

  static TenantThemeDark? parse(Object? json) {
    if (json is! Map<String, dynamic>) return null;
    final dark = TenantThemeDark(
      primaryHex: brandHex(json['primary'] as String?),
      accentHex: brandHex(json['accent'] as String?),
      surfaceHex: brandHex(json['surface'] as String?),
    );
    return dark.primaryHex == null && dark.accentHex == null && dark.surfaceHex == null ? null : dark;
  }

  Map<String, dynamic> toJson() => {'primary': primaryHex, 'accent': accentHex, 'surface': surfaceHex};

  Color? get primary => brandColor(primaryHex);
  Color? get accent => brandColor(accentHex);
  Color? get surface => brandColor(surfaceHex);

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TenantThemeDark && other.primaryHex == primaryHex && other.accentHex == accentHex && other.surfaceHex == surfaceHex;

  @override
  int get hashCode => Object.hash(primaryHex, accentHex, surfaceHex);
}

/// The seeds of the tenant's design on top of the neutral palette: every
/// field is optional; null keeps the platform default. The colours are
/// derived for both schemes by [brandedColors], the same way the web apps do.
class TenantTheme {
  static const radii = {'none', 'sm', 'md', 'lg', 'xl'};

  /// `#rrggbb`: chips, badges and secondary buttons
  final String? accentHex;

  /// `#rrggbb`: the page, light scheme; its hue tints the neutrals of both schemes
  final String? surfaceHex;

  /// One of [radii]
  final String? radius;

  /// "sm", "md" or "lg": the room the web app's header gives the wordmark. The
  /// app shows its wordmark hero-sized (login, profile) rather than in a
  /// header, so it only carries the seed through the cached document.
  final String? headerSize;

  /// Google Fonts family names, one per script
  final String? fontLatin;
  final String? fontArabic;

  /// The dark scheme's own seeds, when derived ones do not suit the brand
  final TenantThemeDark? dark;

  /// The style the business chose. The customer app wears one style now,
  /// Ninja (see styles.dart), whatever this says; kept for the cached document
  final String? style;

  /// The parts the business dressed its own way, as sent; the app reads
  /// `menuItem` (how the menu shows its items) and `places` (how the Book tab
  /// lists its places). Resolved by `resolveLayout`.
  final Map<String, String>? layout;

  /// The dock's colour: null a deep shade of the brand colour, "neutral" near-black
  final String? slab;

  const TenantTheme({
    this.accentHex,
    this.surfaceHex,
    this.radius,
    this.headerSize,
    this.fontLatin,
    this.fontArabic,
    this.dark,
    this.style,
    this.layout,
    this.slab,
  });

  TenantTheme copyWith({String? radius, String? headerSize, String? fontLatin, String? fontArabic}) => TenantTheme(
        accentHex: accentHex,
        surfaceHex: surfaceHex,
        radius: radius ?? this.radius,
        headerSize: headerSize ?? this.headerSize,
        fontLatin: fontLatin ?? this.fontLatin,
        fontArabic: fontArabic ?? this.fontArabic,
        dark: dark,
        style: style,
        layout: layout,
        slab: slab,
      );

  static const headerSizes = ['sm', 'md', 'lg'];

  static const neutral = TenantTheme();

  factory TenantTheme.fromJson(Map<String, dynamic> json) {
    final radius = (json['radius'] as String?)?.trim().toLowerCase();
    final headerSize = (json['headerSize'] as String?)?.trim().toLowerCase();
    String? font(String key) {
      final value = (json[key] as String?)?.trim();
      return value == null || value.isEmpty ? null : value;
    }

    return TenantTheme(
      accentHex: brandHex(json['accent'] as String?),
      surfaceHex: brandHex(json['surface'] as String?),
      radius: radius != null && radii.contains(radius) ? radius : null,
      headerSize: headerSize != null && headerSizes.contains(headerSize) ? headerSize : null,
      fontLatin: font('fontLatin'),
      fontArabic: font('fontArabic'),
      dark: TenantThemeDark.parse(json['dark']),
      style: font('style')?.toLowerCase(),
      layout: _layout(json['layout']),
      slab: font('slab')?.toLowerCase(),
    );
  }

  /// The string parts of a layout object; anything else is no layout
  static Map<String, String>? _layout(Object? json) {
    if (json is! Map) return null;
    final parts = <String, String>{
      for (final entry in json.entries)
        if (entry.key is String && entry.value is String && (entry.value as String).isNotEmpty)
          entry.key as String: entry.value as String,
    };
    return parts.isEmpty ? null : parts;
  }

  static TenantTheme parse(Object? json) => json is Map<String, dynamic> ? TenantTheme.fromJson(json) : neutral;

  Map<String, dynamic> toJson() => {
        'accent': accentHex,
        'surface': surfaceHex,
        'radius': radius,
        'headerSize': headerSize,
        'fontLatin': fontLatin,
        'fontArabic': fontArabic,
        'dark': dark?.toJson(),
        'style': style,
        'layout': layout,
        'slab': slab,
      };

  Color? get accent => brandColor(accentHex);
  Color? get surface => brandColor(surfaceHex);

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TenantTheme &&
          other.accentHex == accentHex &&
          other.surfaceHex == surfaceHex &&
          other.radius == radius &&
          other.fontLatin == fontLatin &&
          other.fontArabic == fontArabic &&
          other.headerSize == headerSize &&
          other.dark == dark &&
          other.style == style &&
          other.slab == slab &&
          mapEquals(other.layout, layout);

  @override
  int get hashCode => Object.hash(
      accentHex, surfaceHex, radius, fontLatin, fontArabic, headerSize, dark, style, slab, Object.hashAllUnordered(layout?.entries.map((e) => '${e.key}=${e.value}') ?? const []));
}
