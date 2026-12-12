import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'tenant_brand.dart';

/// A brand picture (logo, wordmark) kept on the phone once seen, so the business's own mark shows
/// with the line down instead of the first-letter tile. Its addresses are versioned, so a kept
/// copy is never out of date: a new upload is a new address. On the web the browser draws and
/// keeps it, as the web app does (shrunk by the canvas it comes out jagged).
Widget brandImage(
  String url, {
  double? width,
  double? height,
  BoxFit fit = BoxFit.contain,
  required Widget Function(BuildContext context) orElse,
}) {
  if (kIsWeb) {
    return Image.network(
      url,
      width: width,
      height: height,
      fit: fit,
      webHtmlElementStrategy: WebHtmlElementStrategy.prefer,
      filterQuality: FilterQuality.high,
      errorBuilder: (context, _, _) => orElse(context),
    );
  }
  return CachedNetworkImage(
    imageUrl: url,
    width: width,
    height: height,
    fit: fit,
    filterQuality: FilterQuality.high,
    // From the disk it is there at once: no fade, no stand-in flashing first
    fadeInDuration: Duration.zero,
    placeholder: (_, _) => SizedBox(width: width, height: height),
    errorWidget: (context, _, _) => orElse(context),
  );
}

/// Every picture the brand may show, fetched to the phone while the line is up, so each is there
/// for the next time it is down (the dark one and the other language's included)
void keepBrandImages(TenantBrand brand) {
  if (kIsWeb) return;
  final w = brand.wordmarks;
  for (final url in {
    brand.logoUrl,
    brand.logoDarkUrl,
    w.en?.url,
    w.enDark?.url,
    w.ar?.url,
    w.arDark?.url,
  }.whereType<String>()) {
    CachedNetworkImageProvider(url).resolve(ImageConfiguration.empty);
  }
}
