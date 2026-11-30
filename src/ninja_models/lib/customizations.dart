import 'package:freezed_annotation/freezed_annotation.dart';
import 'localized_text.dart';

part 'customizations.freezed.dart';

double _number(Object? v) => v is num ? v.toDouble() : double.tryParse('${v ?? ''}') ?? 0;
int _int(Object? v) => _number(v).round();

/// A customization group on an item ("Size", "Milk"), as the till's catalog and the customer's menu read it
@Freezed(fromJson: false, toJson: false)
abstract class ItemCustomization with _$ItemCustomization {
  const ItemCustomization._();

  const factory ItemCustomization({
    required int id,
    required LocalizedText name,
    @Default(false) bool isRequired,
    @Default(false) bool allowMultiple,
    @Default(0) int displayOrder,
    @Default([]) List<CustomizationOption> options,
  }) = _ItemCustomization;

  factory ItemCustomization.fromJson(Map<String, dynamic> json) => ItemCustomization(
        id: _int(json['id']),
        name: LocalizedText.parse(json['name'], json['nameAr'] as String?),
        isRequired: json['isRequired'] as bool? ?? false,
        allowMultiple: json['allowMultiple'] as bool? ?? false,
        displayOrder: _int(json['displayOrder']),
        options: ((json['options'] as List<dynamic>?) ?? [])
            .map((e) => CustomizationOption.fromJson(e as Map<String, dynamic>))
            .toList(),
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name.toJson(),
        'isRequired': isRequired,
        'allowMultiple': allowMultiple,
        'displayOrder': displayOrder,
        'options': [for (final o in options) o.toJson()],
      };
}

/// One choice in a customization group ("Light Roast", "Oat milk")
@Freezed(fromJson: false, toJson: false)
abstract class CustomizationOption with _$CustomizationOption {
  const CustomizationOption._();

  const factory CustomizationOption({
    required int id,
    required LocalizedText name,
    @Default(0) double priceAdjustment,
    @Default(false) bool isDefault,
    @Default(0) int displayOrder,
    /// Inventory marked this option sold out at the branch; it is shown but cannot be picked
    @Default(false) bool isOutOfStock,
  }) = _CustomizationOption;

  factory CustomizationOption.fromJson(Map<String, dynamic> json) => CustomizationOption(
        id: _int(json['id']),
        name: LocalizedText.parse(json['name'], json['nameAr'] as String?),
        priceAdjustment: _number(json['priceAdjustment']),
        isDefault: json['isDefault'] as bool? ?? false,
        displayOrder: _int(json['displayOrder']),
        isOutOfStock: json['isOutOfStock'] as bool? ?? false,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name.toJson(),
        'priceAdjustment': priceAdjustment,
        'isDefault': isDefault,
        'displayOrder': displayOrder,
        'isOutOfStock': isOutOfStock,
      };
}
