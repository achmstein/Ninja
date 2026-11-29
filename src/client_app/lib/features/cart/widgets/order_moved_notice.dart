import 'package:flutter/material.dart';
import 'package:ninja_app_core/models/branch.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/ui/ui.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../application/order_move.dart';

/// What the customer is told of an order that moved: only what changed in it
void sayOrderMoved(BuildContext context, List<Branch> branches, OrderMoveNotice notice) {
  final l10n = AppLocalizations.of(context)!;
  final name = branches.where((b) => b.id == notice.branchId).firstOrNull?.name.localized(context) ?? '';
  final move = notice.move;
  if (move.dropped.isNotEmpty) {
    final items = move.dropped.map((l) => l.productName.localized(context)).join(' · ');
    showIsland(
      title: AppText(l10n.orderMovedDropped(name, items)),
      icon: const Icon(LucideIcons.circleAlert),
      duration: const Duration(seconds: 5),
    );
  } else if (move.repriced.isNotEmpty) {
    showIsland(title: AppText(l10n.orderMovedRepriced(name)), icon: const Icon(LucideIcons.tag));
  }
}
