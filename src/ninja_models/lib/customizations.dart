import 'localized_text.dart';

double _number(Object? v) => v is num ? v.toDouble() : double.tryParse('${v ?? ''}') ?? 0;
int _int(Object? v) => _number(v).round();

/// A customization group on an item ("Size", "Milk"), as the till's catalog and the customer's menu read it
class ItemCustomization {
  final int id;
  final LocalizedText name;
  final bool isRequired;
  final bool allowMultiple;
  final int displayOrder;
  final List<CustomizationOption> options;

  const ItemCustomization({
    required this.id,
    required this.name,
    this.isRequired = false,
    this.allowMultiple = false,
    this.displayOrder = 0,
    this.options = const [],
  });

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
class CustomizationOption {
  final int id;
  final LocalizedText name;
  final double priceAdjustment;
  final bool isDefault;
  final int displayOrder;

  /// Inventory marked this option sold out at the branch; it is shown but cannot be picked
  final bool isOutOfStock;

  const CustomizationOption({
    required this.id,
    required this.name,
    this.priceAdjustment = 0,
    this.isDefault = false,
    this.displayOrder = 0,
    this.isOutOfStock = false,
  });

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
