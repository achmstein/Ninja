import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:ninja_app_core/storage/key_value_store.dart';

const _hostKey = 'pos.printer.host';
const _portKey = 'pos.printer.port';
const _kitchenHostKey = 'pos.printer.kitchen.host';
const _kitchenPortKey = 'pos.printer.kitchen.port';

/// Where this till's receipt printer lives. Per device, not per branch:
/// the tablet sits next to its printer.
class PrinterSettings {
  static const defaultPort = 9100;

  final String host;
  final int port;

  /// Where a sale rung up offline sends its kitchen chit — the server's
  /// kitchen tickets cannot reach the shop then. Empty: the receipt printer.
  final String kitchenHost;
  final int kitchenPort;

  const PrinterSettings({
    this.host = '',
    this.port = defaultPort,
    this.kitchenHost = '',
    this.kitchenPort = defaultPort,
  });

  bool get isConfigured => host.isNotEmpty;

  /// The offline kitchen chit's printer: its own when set, else the receipt's
  (String, int)? get offlineKitchenPrinter => kitchenHost.isNotEmpty
      ? (kitchenHost, kitchenPort)
      : isConfigured
          ? (host, port)
          : null;
}

/// What the till kept, from the store read before `runApp`, so the first settle can print
class PrinterSettingsNotifier extends Notifier<PrinterSettings> {
  @override
  PrinterSettings build() {
    final store = ref.read(keyValueStoreProvider);
    return PrinterSettings(
      host: store.getString(_hostKey) ?? '',
      port: store.getInt(_portKey) ?? PrinterSettings.defaultPort,
      kitchenHost: store.getString(_kitchenHostKey) ?? '',
      kitchenPort: store.getInt(_kitchenPortKey) ?? PrinterSettings.defaultPort,
    );
  }

  Future<void> save(PrinterSettings settings) async {
    state = settings;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_hostKey, settings.host);
    await prefs.setInt(_portKey, settings.port);
    await prefs.setString(_kitchenHostKey, settings.kitchenHost);
    await prefs.setInt(_kitchenPortKey, settings.kitchenPort);
  }
}

final printerSettingsProvider =
    NotifierProvider<PrinterSettingsNotifier, PrinterSettings>(PrinterSettingsNotifier.new);
