import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import 'package:ninja_app_core/network/api_client.dart';
import '../../../core/auth/auth_service.dart';
import '../../../core/config/app_config.dart';

/// The storeroom's kitchen side: a line's recipe, and nothing else of the stock
final kitchenRecipesApiProvider = Provider<ApiClient>((ref) {
  final authService = ref.read(authServiceProvider.notifier);
  return ApiClient(authService, baseUrl: AppConfig.recipesApiUrl, branchIdGetter: branchIdGetter(ref));
});

/// One ingredient of a line, in its own unit, already for the line's choices and count
class RecipeIngredient {
  final LocalizedText name;
  final String unit;
  final double quantity;

  const RecipeIngredient({required this.name, required this.unit, required this.quantity});

  factory RecipeIngredient.fromJson(Map<String, dynamic> json) => RecipeIngredient(
    name: LocalizedText.parse(json['name']),
    unit: json['unit']?.toString() ?? '',
    quantity: (json['quantity'] as num?)?.toDouble() ?? 0,
  );
}

/// What a line asks a recipe for: the item, its choices and how many
typedef RecipeAsk = ({int itemId, String options, int units});

/// The menu items with a recipe to show: asked once when the board opens, and again every so often
/// as recipes are added in the back office. Empty when the storeroom cannot be reached: no button then
final recipeItemsProvider = FutureProvider<Set<int>>((ref) async {
  try {
    final response = await ref.read(kitchenRecipesApiProvider).get<List<dynamic>>('recipes');
    return {for (final id in response.data ?? const []) (id as num).toInt()};
  } catch (_) {
    return const <int>{};
  }
});

/// A line's recipe, worked out by the server for its choices and count
final lineRecipeProvider = FutureProvider.autoDispose.family<List<RecipeIngredient>, RecipeAsk>((ref, ask) async {
  final response = await ref
      .read(kitchenRecipesApiProvider)
      .get<Map<String, dynamic>>(
        'recipes/${ask.itemId}',
        queryParameters: {'units': ask.units, if (ask.options.isNotEmpty) 'options': ask.options},
      );
  return [
    for (final line in (response.data?['lines'] as List<dynamic>? ?? const [])) RecipeIngredient.fromJson(line as Map<String, dynamic>),
  ];
});

/// A quantity as a cook reads it: whole where it is whole, a kilo or a litre past a thousand
(String, String) cookAmount(double quantity, String unit, {required bool arabic}) {
  var q = quantity;
  var u = unit.toLowerCase();
  if ((u == 'g' || u == 'ml') && q >= 1000) {
    q = q / 1000;
    u = u == 'g' ? 'kg' : 'l';
  }
  final text = q == q.roundToDouble() ? q.toStringAsFixed(0) : q.toStringAsFixed(q < 10 ? 2 : 1).replaceFirst(RegExp(r'\.?0+$'), '');
  const ar = {'g': 'جم', 'kg': 'كجم', 'ml': 'مل', 'l': 'لتر', 'pcs': 'قطعة'};
  return (text, arabic ? (ar[u] ?? unit) : (u == 'pcs' ? 'pcs' : u));
}
