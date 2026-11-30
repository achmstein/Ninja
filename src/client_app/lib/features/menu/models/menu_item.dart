import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_models/customizations.dart';
export 'package:ninja_models/customizations.dart';

/// Menu item model
class MenuItem {
  final int id;
  final LocalizedText name;
  final LocalizedText description;
  final double price;
  final String? pictureUri;
  final int catalogTypeId;
  final LocalizedText catalogTypeName;
  final bool isAvailable;

  /// Inventory ran out of what it needs at the branch the menu was fetched for
  final bool isOutOfStock;
  final bool isOnOffer;
  final double? offerPrice;
  final bool isPopular;
  final int? preparationTimeMinutes;
  final int displayOrder;
  final List<ItemCustomization> customizations;

  /// What the business suggests with this item ("goes well with"), in its order
  final List<int> pairedItemIds;

  MenuItem({
    required this.id,
    required this.name,
    required this.description,
    required this.price,
    this.pictureUri,
    required this.catalogTypeId,
    required this.catalogTypeName,
    this.isAvailable = true,
    this.isOutOfStock = false,
    this.isOnOffer = false,
    this.offerPrice,
    this.isPopular = false,
    this.preparationTimeMinutes,
    this.displayOrder = 0,
    this.customizations = const [],
    this.pairedItemIds = const [],
  });

  /// Returns the effective price: offerPrice when on offer, otherwise regular price
  double get effectivePrice => isOnOffer && offerPrice != null ? offerPrice! : price;

  factory MenuItem.fromJson(Map<String, dynamic> json) {
    return MenuItem(
      id: json['id'] as int,
      name: _parseLocalizedText(json['name'], json['nameAr'] as String?),
      description: _parseLocalizedText(json['description'] ?? '', json['descriptionAr'] as String?),
      price: (json['price'] as num).toDouble(),
      pictureUri: json['pictureUri'] as String?,
      catalogTypeId: json['catalogTypeId'] as int,
      catalogTypeName: _parseLocalizedText(json['catalogTypeName'] ?? '', json['catalogTypeNameAr'] as String?),
      isAvailable: json['isAvailable'] as bool? ?? true,
      isOutOfStock: json['isOutOfStock'] as bool? ?? false,
      isOnOffer: json['isOnOffer'] as bool? ?? false,
      offerPrice: (json['offerPrice'] as num?)?.toDouble(),
      isPopular: json['isPopular'] as bool? ?? false,
      preparationTimeMinutes: json['preparationTimeMinutes'] as int?,
      displayOrder: json['displayOrder'] as int? ?? 0,
      customizations: (json['customizations'] as List<dynamic>?)
              ?.map((e) => ItemCustomization.fromJson(e as Map<String, dynamic>))
              .toList() ??
          [],
      pairedItemIds: (json['pairedItemIds'] as List<dynamic>?)
              ?.map((e) => (e as num).toInt())
              .toList() ??
          const [],
    );
  }

  /// Parse LocalizedText from JSON - handles both object and separate fields
  static LocalizedText _parseLocalizedText(dynamic value, [String? arValue]) =>
      LocalizedText.parse(value, arValue);
}

/// Category model
class MenuCategory {
  final int id;
  final LocalizedText name;
  final int displayOrder;

  MenuCategory({
    required this.id,
    required this.name,
    this.displayOrder = 0,
  });

  factory MenuCategory.fromJson(Map<String, dynamic> json) {
    return MenuCategory(
      id: json['id'] as int,
      // New format: { "name": { "en": "...", "ar": "..." } }
      // Old format: { "type": "...", "typeAr": "..." }
      name: MenuItem._parseLocalizedText(
        json['name'] ?? json['type'] ?? '',
        (json['typeAr'] ?? json['nameAr']) as String?,
      ),
      displayOrder: json['displayOrder'] as int? ?? 0,
    );
  }
}
