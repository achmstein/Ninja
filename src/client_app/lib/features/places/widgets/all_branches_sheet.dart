import 'dart:async';
import 'package:flutter/material.dart';
import '../../../core/ui/ui.dart';
import '../../../core/theme/theme_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/widgets/app_text.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/services/location_service.dart';
import 'branch_dial.dart';

/// Every branch taking bookings, as a sheet: searched by name in either language, nearest first, each with how
/// many places are free there and how far it is. A tap shows that branch's places under the dial
Future<void> showAllBranches(
  BuildContext context, {
  required List<DialBranch> branches,
  required int? selectedId,
  required ValueChanged<int> onSelect,
}) =>
    showNinjaSheet<void>(
      context: context,
      padding: const EdgeInsets.fromLTRB(12, 0, 12, 16),
      builder: (sheetContext) => _AllBranchesSheet(branches: branches, selectedId: selectedId, onSelect: onSelect),
    );

class _AllBranchesSheet extends StatefulWidget {
  final List<DialBranch> branches;
  final int? selectedId;
  final ValueChanged<int> onSelect;

  const _AllBranchesSheet({required this.branches, required this.selectedId, required this.onSelect});

  @override
  State<_AllBranchesSheet> createState() => _AllBranchesSheetState();
}

class _AllBranchesSheetState extends State<_AllBranchesSheet> {
  final _search = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final c = theme.colors;
    final l10n = AppLocalizations.of(context)!;
    final q = _query.trim().toLowerCase();
    // Either language's name answers, whichever the customer types in
    final found = [
      for (final b in widget.branches)
        if (q.isEmpty || '${b.branch.name.en ?? ''} ${b.branch.name.ar ?? ''}'.toLowerCase().contains(q)) b,
    ];
    final caption = context.localeText(theme.typography.caption.copyWith(color: c.mutedForeground));
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(8, 4, 8, 12),
          child: AppText(l10n.bookAllBranches, style: context.localeText(theme.typography.title.copyWith(color: c.foreground))),
        ),
        NinjaField(
          controller: _search,
          hint: l10n.bookSearchBranches,
          textInputAction: TextInputAction.search,
          onChange: (v) => setState(() => _query = v),
        ),
        const SizedBox(height: 8),
        ConstrainedBox(
          constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.5),
          child: found.isEmpty
              ? Padding(
                  padding: const EdgeInsets.symmetric(vertical: 24),
                  child: AppText(l10n.bookNoBranchFound, textAlign: TextAlign.center, style: caption),
                )
              : ListView.builder(
                  shrinkWrap: true,
                  itemCount: found.length,
                  itemBuilder: (context, i) {
                    final b = found[i];
                    final chosen = b.branch.id == widget.selectedId;
                    final free = b.places.where((p) => p.canBookNow).length;
                    return Pressable(
                      onTap: () {
                        widget.onSelect(b.branch.id);
                        Navigator.of(context).pop();
                      },
                      scale: 0.98,
                      child: Container(
                        constraints: const BoxConstraints(minHeight: 56),
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        decoration: BoxDecoration(color: chosen ? c.muted : null, borderRadius: BorderRadius.circular(14)),
                        child: Row(
                          children: [
                            // Free there now, at a glance
                            Container(
                              width: 8,
                              height: 8,
                              decoration: BoxDecoration(color: free > 0 ? NinjaColors.success : c.border, shape: BoxShape.circle),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  AppText(
                                    b.branch.name.localized(context),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: context.localeText(theme.typography.body.copyWith(fontWeight: FontWeight.w600, color: c.foreground)),
                                  ),
                                  AppText(l10n.bookFreeShort(free), maxLines: 1, style: caption),
                                ],
                              ),
                            ),
                            if (b.meters != null) ...[
                              const SizedBox(width: 12),
                              Text(distanceText(context, b.meters!),
                                  textDirection: TextDirection.ltr, style: caption.copyWith(fontFeatures: NinjaTypography.tabular)),
                            ],
                            if (chosen) ...[
                              const SizedBox(width: 12),
                              Icon(LucideIcons.check, size: 18, color: c.foreground),
                            ],
                          ],
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}
