import 'package:ninja_app_core/models/localized_text.dart';

/// One entry of a pay-out picker: an employee, a supplier, a partner or an
/// expense category. [balance] is what the business owes the person or supplier
/// right now — a hint beside the name, never the amount itself: the cashier
/// still keys what actually changes hands. Null where it is nobody's
/// business at the counter (a monthly employee's salary) or meaningless (a
/// partner, a category).
class TillPick {
  final int id;
  final LocalizedText name;
  final double? balance;

  const TillPick({required this.id, required this.name, this.balance});

  TillPick.named(this.id, String name, {this.balance}) : name = LocalizedText.fromString(name);
}
