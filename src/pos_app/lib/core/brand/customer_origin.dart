import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../config/app_config.dart';
import 'brand_provider.dart';

/// Where customers open the menu: the brand's customer host, else the
/// business's API host when provisioning has not said (the till has no page
/// origin of its own to fall back on, as pos_web does).
String customerOrigin(WidgetRef ref) {
  final url = ref.read(brandProvider).customerUrl;
  if (url != null) return url;
  final api = Uri.parse(AppConfig.bffBaseUrl);
  return api.origin;
}
