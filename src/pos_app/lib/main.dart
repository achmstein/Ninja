import 'dart:async';
import 'dart:ui' show PlatformDispatcher;

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_crashlytics/firebase_crashlytics.dart';
import 'package:flutter/material.dart';
import 'package:flutter_native_splash/flutter_native_splash.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:wakelock_plus/wakelock_plus.dart';
import 'package:ninja_app_core/storage/key_value_store.dart';
import 'package:ninja_app_core/config.dart';
import 'app.dart';
import 'core/config/app_config.dart';
import 'package:ninja_app_core/tenant_connection.dart';
import 'app/demo/demo.dart';
import 'features/offline/offline_queue.dart';
import 'features/sending/sending.dart';
import 'features/printing/printer_settings.dart';
import 'package:ninja_app_core/providers/locale_provider.dart';
import 'core/layout/device_mode.dart';
import 'features/connect/connect_screen.dart';
import 'features/call_centre/call_centre_mode.dart';
import 'features/sale/providers/sale_provider.dart';

void main() async {
  // Preserve the native splash screen
  WidgetsBinding widgetsBinding = WidgetsFlutterBinding.ensureInitialized();
  FlutterNativeSplash.preserve(widgetsBinding: widgetsBinding);

  // The shared core learns which app it runs in before anything reads it
  NinjaCore.configure(AppConfig.core);

  // A till is a landscape tablet with nothing but the till on it: no
  // rotation, no system bars, and a screen that never dims mid-shift.
  // A phone is the till in a waiter's hand: upright, as a phone is held, with
  // its status bar and its back gesture left alone; the screens fold for its
  // width (core/layout/breakpoints.dart).
  // Which it is comes from the screen, or from the till's own settings
  // (core/layout/device_mode.dart); the app asks again once the screen has
  // reported its size, which at this point it often has not.
  await initializeDeviceMode();
  await applyDeviceMode(widgetsBinding.platformDispatcher.views.first);
  unawaited(WakelockPlus.enable());

  // Initialize locale and branch before app starts
  await initializeLocale(override: kDemoMode ? kDemoLocale : null);
  // What the device kept between runs: the branch and the brand start from it
  await KeyValueStore.load();
  await initializePrinterSettings();
  await initializeSale();
  await initializeCallCentre();
  await initializeOfflineQueue();
  await initializeSending();
  // Which business this tablet serves; the connect screen asks when none is known
  await TenantConnection.initialize();

  // A till that crashes costs money: every Flutter and async error goes to
  // Crashlytics. Without google-services.json (the app not yet registered
  // in the Firebase console) initializeApp throws and the app runs
  // without crash reporting, as it always did.
  try {
    await Firebase.initializeApp();
    FlutterError.onError = FirebaseCrashlytics.instance.recordFlutterFatalError;
    PlatformDispatcher.instance.onError = (error, stack) {
      FirebaseCrashlytics.instance.recordError(error, stack, fatal: true);
      return true;
    };
  } catch (_) {
    // Not configured yet
  }

  runApp(
    // Until the tablet is connected to a business the connect screen is the app;
    // the demo has its samples and never asks
    ConnectGate(
      skip: kDemoMode,
      child: () => ProviderScope(
        // Design-time mode swaps auth, branches and tickets for samples
        overrides: kDemoMode ? demoOverrides : const [],
        child: const NinjaPosApp(),
      ),
    ),
  );
}
