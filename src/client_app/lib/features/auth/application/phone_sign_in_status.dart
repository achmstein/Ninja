import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/config/app_config.dart';

/// Whether the sign-in screen offers the phone and its code: the business's
/// sign-in says so (GET {realm}/phone-sign-in/status, src/keycloak-phone), true
/// while the platform's WhatsApp is switched on, so the control panel shows
/// or hides the phone with no new build. A build made with PHONE_SIGN_IN
/// always offers it, to try a test number; unreachable, the phone waits.
final phoneSignInAvailableProvider = FutureProvider<bool>((ref) async {
  if (AppConfig.phoneSignIn) return true;
  final dio = Dio(BaseOptions(connectTimeout: const Duration(seconds: 5), receiveTimeout: const Duration(seconds: 5)));
  try {
    final response = await dio.get<dynamic>('${AppConfig.identityUrl}/phone-sign-in/status');
    final data = response.data;
    return data is Map && data['available'] == true;
  } catch (_) {
    return false;
  } finally {
    dio.close();
  }
});
