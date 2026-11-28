import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:forui/forui.dart';
import 'package:ninja_app_core/theme/sizes.dart';
import 'package:uuid/uuid.dart';
import '../../../core/brand/brand_provider.dart';
import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/network/api_errors.dart';
import '../../../core/widgets/pos_toast.dart';
import '../../../core/layout/breakpoints.dart';
import '../../../core/widgets/pos_dialog.dart';
import '../../../l10n/app_localizations.dart';
import '../models/shift.dart';
import '../providers/shifts_provider.dart';
import '../data/shifts_repository.dart';
import '../data/till_picks_repository.dart';
import '../widgets/amount_entry.dart';
import '../../../core/theme/type_roles.dart';
import 'movement_dialog_parts.dart';

/// Records cash put into or taken out of the drawer mid-shift. Amount comes
/// off the keypad; the reason is required — an unexplained drawer movement
/// is exactly what the Z report exists to catch. A movement says what it
/// was for and, where that names someone (an employee, a supplier, a
/// partner) or something (an expense category), which — and the reason
/// writes itself from that. Resolves to true once recorded.
Future<bool> showMovementDialog(BuildContext context, int shiftId, CashMovementType type) async {
  final recorded = await showPosDialog<bool>(
    context,
    size: DialogSize.xl,
    builder: (context) => _MovementDialog(shiftId: shiftId, type: type),
  );
  return recorded ?? false;
}

class _MovementDialog extends ConsumerStatefulWidget {
  final int shiftId;
  final CashMovementType type;
  const _MovementDialog({required this.shiftId, required this.type});

  @override
  ConsumerState<_MovementDialog> createState() => _MovementDialogState();
}

class _MovementDialogState extends ConsumerState<_MovementDialog> {
  String _amount = '';
  final _reason = TextEditingController();
  CashMovementKind _kind = CashMovementKind.other;
  TillPick? _picked;
  bool _pending = false;
  final String _requestId = const Uuid().v4();

  bool get _isOut => widget.type == CashMovementType.payOut;

  /// The kinds this tenant has somewhere to send: supplier, expense and
  /// partner reach Finance, wage and advance reach Payroll; other always
  List<CashMovementKind> get _kinds {
    final features = ref.read(featuresProvider);
    return [
      for (final kind in _isOut ? CashMovementKind.forPayOut : CashMovementKind.forPayIn)
        if (switch (kind) {
          CashMovementKind.supplier || CashMovementKind.expense || CashMovementKind.partner => features.finance,
          CashMovementKind.wage || CashMovementKind.advance => features.payroll,
          CashMovementKind.other => true,
        })
          kind,
    ];
  }
  MovementPick? get _picks => _kind.picks;

  @override
  void initState() {
    super.initState();
    _reason.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _reason.dispose();
    super.dispose();
  }

  double get _value => double.tryParse(_amount.isEmpty ? '0' : _amount) ?? 0;
  bool get _canSubmit =>
      _value > 0 && _reason.text.trim().isNotEmpty && (_picks == null || _picked != null) && !_pending;

  String _kindLabel(AppLocalizations l10n, CashMovementKind kind) => switch (kind) {
    CashMovementKind.supplier => l10n.payOutSupplier,
    CashMovementKind.wage => l10n.payOutWage,
    CashMovementKind.advance => l10n.payOutAdvance,
    CashMovementKind.expense => l10n.payOutExpense,
    CashMovementKind.partner => l10n.payOutPartner,
    CashMovementKind.other => l10n.payOutOther,
  };

  void _pickKind(CashMovementKind kind) => setState(() {
    _kind = kind;
    _picked = null;
    // A typed reason for the old kind is stale; a named kind writes its own
    _reason.text = '';
  });

  void _pick(TillPick item) {
    final l10n = AppLocalizations.of(context)!;
    final name = item.name.localized(context);
    setState(() {
      _picked = item;
      _reason.text = _picks == MovementPick.category ? name : '${_kindLabel(l10n, _kind)} $name';
    });
  }

  Future<void> _submit() async {
    if (!_canSubmit) return;
    final l10n = AppLocalizations.of(context)!;
    final picks = _picks;
    final picked = _picked;
    final pickedName = picked?.name.localized(context);
    setState(() => _pending = true);
    try {
      await ref
          .read(shiftsRepositoryProvider)
          .addMovement(
            widget.shiftId,
            CashMovementRequest(
              type: widget.type,
              amount: _value,
              reason: _reason.text.trim(),
              kind: _kind,
              employeeId: picks == MovementPick.employee ? picked?.id : null,
              employeeName: picks == MovementPick.employee ? pickedName : null,
              supplierId: picks == MovementPick.supplier ? picked?.id : null,
              supplierName: picks == MovementPick.supplier ? pickedName : null,
              partnerId: picks == MovementPick.partner ? picked?.id : null,
              partnerName: picks == MovementPick.partner ? pickedName : null,
              categoryId: picks == MovementPick.category ? picked?.id : null,
            ),
            requestId: _requestId,
          );
      unawaited(ref.read(currentShiftProvider.notifier).refresh());
      ref.invalidate(shiftProvider(widget.shiftId));
      if (!mounted) return;
      showPosToast(context, PosToastType.success, l10n.movementRecorded);
      Navigator.of(context, rootNavigator: true).pop(true);
    } catch (e) {
      if (!mounted) return;
      setState(() => _pending = false);
      showPosToast(context, PosToastType.error, describeError(e, l10n));
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final l10n = AppLocalizations.of(context)!;
    final title = _isOut ? l10n.payOut : l10n.payIn;
    final picks = _picks;
    // Two columns, like the settle dialog: what the money is for on the
    // start side (kind, whom, the reason it writes), how much on the end
    // side (the keypad). Read in that order, nothing scrolls off a
    // landscape tablet; the actions run under both. A phone has no room for
    // two columns: there they stack in the same order and the dialog scrolls.
    final what = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Label(l10n.payOutFor),
        const SizedBox(height: 6),
        ButtonGrid(
          // Three across leave a phone's cell too narrow for "Wage / salary"
          columns: _isOut && !context.isCompact ? 3 : 2,
          height: Sizes.control,
          children: [
            for (final kind in _kinds)
              CellButton(
                selected: _kind == kind,
                onPress: _pending ? null : () => _pickKind(kind),
                child: Center(
                  child: Text(
                    _kindLabel(l10n, kind),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: theme.type.buttonSmall,
                  ),
                ),
              ),
          ],
        ),
        if (picks != null) ...[
          const SizedBox(height: 16),
          Label(switch (picks) {
            MovementPick.employee => l10n.payOutWho,
            MovementPick.supplier => l10n.payOutWhichSupplier,
            MovementPick.partner => l10n.payOutWhichPartner,
            MovementPick.category => l10n.payOutWhatFor,
          }),
          const SizedBox(height: 6),
          PickList(pick: picks, picked: _picked, disabled: _pending, onPick: _pick),
        ],
        const SizedBox(height: 16),
        FTextField(
          control: FTextFieldControl.managed(controller: _reason),
          label: Text(l10n.reason),
          maxLines: 1,
          textInputAction: TextInputAction.done,
          onSubmit: (_) => _submit(),
        ),
      ],
    );
    final howMuch = AmountEntry(label: l10n.amount, value: _amount, onChange: (v) => setState(() => _amount = v));
    return ConstrainedBox(
      constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.95),
      child: DialogScroll(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(title, style: theme.type.title),
            const SizedBox(height: 16),
            if (context.isCompact) ...[
              what,
              const SizedBox(height: 16),
              howMuch,
            ] else
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: what),
                  const SizedBox(width: 16),
                  Expanded(child: howMuch),
                ],
              ),
            const SizedBox(height: 16),
            DialogActions(
              children: [
                SizedBox(
                  height: Sizes.control,
                  child: FButton(
                    variant: FButtonVariant.outline,
                    mainAxisSize: MainAxisSize.min,
                    onPress: _pending ? null : () => Navigator.of(context, rootNavigator: true).pop(false),
                    child: Text(l10n.cancel, style: theme.type.button),
                  ),
                ),
                SizedBox(
                  height: Sizes.control,
                  child: FButton(
                    mainAxisSize: MainAxisSize.min,
                    onPress: _canSubmit ? _submit : null,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      child: Text(title, style: theme.type.button),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
