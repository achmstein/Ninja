import 'package:flutter/widgets.dart';
import '../../../core/ui/ui.dart';
import 'package:ninja_models/places.dart';
export 'stay.dart';
export 'place_scan.dart';
export 'package:ninja_models/places.dart';
export 'package:ninja_models/rate_option.dart';

/// The customer app's icon for each kind of place (the data is ninja_models')
extension PlaceKindIcon on PlaceKind {
  IconData get icon => switch (this) {
        PlaceKind.room => LucideIcons.gamepad2,
        PlaceKind.table => LucideIcons.armchair,
        PlaceKind.station => LucideIcons.trophy,
      };
}
