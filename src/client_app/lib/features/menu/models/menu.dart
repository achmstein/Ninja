import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/brand/brand_provider.dart';
import 'menu_item.dart';

/// The items the customer is shown: all of them, the sold out ones greyed and
/// marked, or only what can be ordered when the business hides sold out items
/// (the Brand page's switch, as the customer's web reads it). Watched, so the
/// menu follows the switch the next time the brand is read.
List<MenuItem> shownItems(Ref ref, List<MenuItem> items) =>
    ref.watch(brandProvider.select((brand) => brand.hideSoldOutItems))
        ? items.where((item) => item.isAvailable).toList()
        : items;
