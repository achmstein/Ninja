import 'dart:ui' show Brightness, Locale;
import 'tenant_brand.dart' show brandAbsolute;

/// The wide logo for headers and sign-in. [width] and [height] are the
/// trimmed PNG's pixels, so a box can be reserved before it loads.
class TenantWordmark {
  /// Absolute, versioned, immutable
  final String url;
  final int width;
  final int height;

  const TenantWordmark({required this.url, required this.width, required this.height});

  double get aspectRatio => width / height;

  /// A relative `url` is resolved against [baseUrl]; anything short of a
  /// URL and two positive sides is no wordmark
  static TenantWordmark? parse(Object? json, {String? baseUrl}) {
    if (json is! Map<String, dynamic>) return null;
    final url = json['url'] as String?;
    final width = (json['width'] as num?)?.toInt() ?? 0;
    final height = (json['height'] as num?)?.toInt() ?? 0;
    if (url == null || url.isEmpty || width <= 0 || height <= 0) return null;
    return TenantWordmark(url: brandAbsolute(url, baseUrl), width: width, height: height);
  }

  Map<String, dynamic> toJson() => {'url': url, 'width': width, 'height': height};

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TenantWordmark && other.url == url && other.width == width && other.height == height;

  @override
  int get hashCode => Object.hash(url, width, height);
}

/// The cover photo: the same shape as a wordmark (an absolute, versioned
/// URL and its pixel size), so the banner can reserve its box
typedef TenantCover = TenantWordmark;

/// The wide lockups by language and scheme. A missing one falls back: the
/// dark to the light, Arabic to English, and to the mark and the name when
/// the tenant has none at all.
class TenantWordmarks {
  final TenantWordmark? en;
  final TenantWordmark? enDark;
  final TenantWordmark? ar;
  final TenantWordmark? arDark;

  const TenantWordmarks({this.en, this.enDark, this.ar, this.arDark});

  static const none = TenantWordmarks();

  static TenantWordmarks parse(Object? json, {String? baseUrl}) {
    if (json is! Map<String, dynamic>) return none;
    return TenantWordmarks(
      en: TenantWordmark.parse(json['en'], baseUrl: baseUrl),
      enDark: TenantWordmark.parse(json['enDark'], baseUrl: baseUrl),
      ar: TenantWordmark.parse(json['ar'], baseUrl: baseUrl),
      arDark: TenantWordmark.parse(json['arDark'], baseUrl: baseUrl),
    );
  }

  Map<String, dynamic> toJson() => {
        'en': en?.toJson(),
        'enDark': enDark?.toJson(),
        'ar': ar?.toJson(),
        'arDark': arDark?.toJson(),
      };

  /// The one to show for [locale] on a page of [brightness]
  TenantWordmark? resolve(Locale locale, Brightness brightness) {
    final arabic = locale.languageCode == 'ar';
    final dark = brightness == Brightness.dark;
    final order = arabic
        ? (dark ? [arDark, ar, enDark, en] : [ar, en])
        : (dark ? [enDark, en] : [en]);
    for (final candidate in order) {
      if (candidate != null) return candidate;
    }
    return null;
  }

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is TenantWordmarks && other.en == en && other.enDark == enDark && other.ar == ar && other.arDark == arDark;

  @override
  int get hashCode => Object.hash(en, enDark, ar, arDark);
}
