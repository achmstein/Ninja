import 'package:freezed_annotation/freezed_annotation.dart';
import 'localized_text.dart';

part 'delivery_line.freezed.dart';

/// One line of a delivery as the rider and the till read it: the item, how many, its options and
/// the customer's instructions for it
@Freezed(fromJson: false, toJson: false)
abstract class DeliveryLine with _$DeliveryLine {
  const DeliveryLine._();

  const factory DeliveryLine({
    required LocalizedText name,
    required int units,
    LocalizedText? options,
    String? instructions,
  }) = _DeliveryLine;

  factory DeliveryLine.fromJson(Map<String, dynamic> json) => DeliveryLine(
        name: LocalizedText.parse(json['productName']),
        units: _number(json['units']).round(),
        options: LocalizedText.parseNullable(json['customizationsDescription']),
        instructions: _text(json['specialInstructions']),
      );
}

double _number(Object? value) => value is num ? value.toDouble() : double.tryParse('${value ?? ''}') ?? 0;

String? _text(Object? value) {
  final text = value is String ? value.trim() : null;
  return text == null || text.isEmpty ? null : text;
}
