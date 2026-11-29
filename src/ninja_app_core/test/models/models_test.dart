import 'package:flutter_test/flutter_test.dart';
import 'package:ninja_app_core/models/branch.dart';
import 'package:ninja_app_core/models/localized_text.dart';

void main() {
  const zamalek = Branch(id: 4, name: LocalizedText(en: 'Zamalek', ar: 'الزمالك'), displayOrder: 1, deliveryFee: 20);

  test('two branches the server describes alike are equal, and one changed is not', () {
    final again = Branch.fromJson(zamalek.toJson());
    expect(again, zamalek);
    expect(again.hashCode, zamalek.hashCode);
    expect(zamalek.copyWith(deliveryFee: 25), isNot(zamalek));
    expect(zamalek.copyWith(deliveryFee: 25).deliveryFee, 25);
    expect(zamalek.copyWith(deliveryFee: 25).name, zamalek.name);
  });

  test('a branch reads numbers sent as strings, and its defaults when fields are missing', () {
    final branch = Branch.fromJson({'id': 2, 'name': {'en': 'Maadi'}, 'deliveryFee': '15.5', 'latitude': '30.1'});
    expect(branch.deliveryFee, 15.5);
    expect(branch.latitude, 30.1);
    expect((branch.dayStartTime, branch.isActive, branch.isOrderingEnabled), ('17:00', true, true));
  });

  test('a text equals another with the same two sides, and prints its primary side', () {
    expect(const LocalizedText(en: 'Tea', ar: 'شاي'), const LocalizedText(en: 'Tea', ar: 'شاي'));
    expect(const LocalizedText(en: 'Tea'), isNot(const LocalizedText(en: 'Tea', ar: 'شاي')));
    expect(const LocalizedText(ar: 'شاي').copyWith(en: 'Tea').inLanguage('en'), 'Tea');
    expect('${const LocalizedText(ar: 'شاي')}', 'شاي');
  });
}
