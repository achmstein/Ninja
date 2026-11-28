import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_app_core/storage/key_value_store.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  test('reads what the device kept once loaded, and writes back to it', () async {
    SharedPreferences.setMockInitialValues({'pos_selected_branch_id': 4, 'ninja-brand': '{}'});
    final store = await KeyValueStore.load();
    expect(identical(KeyValueStore.current, store), isTrue);
    expect(store.getInt('pos_selected_branch_id'), 4);
    expect(store.getString('ninja-brand'), '{}');

    await store.setBool('kiosk', true);
    expect((await SharedPreferences.getInstance()).getBool('kiosk'), isTrue);
    await store.remove('ninja-brand');
    expect(store.getString('ninja-brand'), isNull);
  });
}
