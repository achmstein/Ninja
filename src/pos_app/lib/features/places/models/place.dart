import 'package:flutter/widgets.dart';
import 'package:forui/forui.dart';
import 'package:ninja_models/places.dart';
export 'stay.dart';
export 'package:ninja_models/places.dart';
export 'package:ninja_models/rate_option.dart';

/// The till's icon for each kind of place (the data is ninja_models')
extension PlaceKindIcon on PlaceKind {
  IconData get icon => switch (this) {
        PlaceKind.room => FIcons.doorOpen,
        PlaceKind.table => FIcons.armchair,
        PlaceKind.station => FIcons.trophy,
      };
}
