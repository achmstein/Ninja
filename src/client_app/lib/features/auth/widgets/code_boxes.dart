import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../core/ui/ui.dart';

/// A code typed into boxes, one digit each (client_web's CodeBoxes): one
/// field under them takes the typing, so the phone's own suggestion fills all
/// of it at once. [onChange] hears every change; the one who listens sends the
/// code once it is whole. A new [shakes] shakes the row: the code was wrong.
class CodeBoxes extends StatefulWidget {
  const CodeBoxes({
    super.key,
    required this.controller,
    required this.onChange,
    this.digits = 6,
    this.shakes = 0,
    this.enabled = true,
    this.autofocus = true,
    this.label,
  });

  final TextEditingController controller;
  final ValueChanged<String> onChange;
  final int digits;
  final int shakes;
  final bool enabled;
  final bool autofocus;
  final String? label;

  @override
  State<CodeBoxes> createState() => _CodeBoxesState();
}

class _CodeBoxesState extends State<CodeBoxes> with SingleTickerProviderStateMixin {
  late final _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 420));
  final _focus = FocusNode();

  @override
  void initState() {
    super.initState();
    widget.controller.addListener(_typed);
    _focus.addListener(_typed);
  }

  @override
  void didUpdateWidget(CodeBoxes old) {
    super.didUpdateWidget(old);
    if (old.controller != widget.controller) {
      old.controller.removeListener(_typed);
      widget.controller.addListener(_typed);
    }
    if (widget.shakes != old.shakes) {
      // Whoever asked for less motion is told by the words alone
      if (!MediaQuery.of(context).disableAnimations) _shake.forward(from: 0);
      _focus.requestFocus();
    }
  }

  @override
  void dispose() {
    widget.controller.removeListener(_typed);
    _shake.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _typed() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final colors = theme.colors;
    final code = widget.controller.text;
    final digit = theme.typography.headline.copyWith(
      fontWeight: FontWeight.w800,
      color: colors.foreground,
      fontFeatures: const [FontFeature.tabularFigures()],
    );

    return Semantics(
      label: widget.label,
      textField: true,
      value: code,
      child: AnimatedBuilder(
        animation: _shake,
        builder: (context, child) {
          final t = _shake.value;
          // A few quick swings that die away
          return Transform.translate(offset: Offset(math.sin(t * math.pi * 6) * 9 * (1 - t), 0), child: child);
        },
        // A code reads left to right in Arabic too
        child: Directionality(
          textDirection: TextDirection.ltr,
          child: Stack(
            children: [
              Row(
                children: [
                  for (var i = 0; i < widget.digits; i++) ...[
                    if (i > 0) const SizedBox(width: 8),
                    Expanded(
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 120),
                        height: 58,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: colors.muted,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(
                            // The box the next digit lands in
                            color: _focus.hasFocus && i == math.min(code.length, widget.digits - 1)
                                ? colors.primary.withValues(alpha: 0.4)
                                : Colors.transparent,
                            width: 2,
                          ),
                        ),
                        child: Text(i < code.length ? code[i] : '', style: digit),
                      ),
                    ),
                  ],
                ],
              ),
              // The field itself, over the boxes and unseen: a tap anywhere on them types
              Positioned.fill(
                child: AutofillGroup(
                  child: ExcludeSemantics(
                    child: TextField(
                      controller: widget.controller,
                      focusNode: _focus,
                      enabled: widget.enabled,
                      autofocus: widget.autofocus,
                      keyboardType: TextInputType.number,
                      textInputAction: TextInputAction.done,
                      autofillHints: const [AutofillHints.oneTimeCode],
                      inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(widget.digits)],
                      enableInteractiveSelection: false,
                      showCursor: false,
                      style: const TextStyle(color: Colors.transparent, height: 1),
                      decoration: const InputDecoration(
                        border: InputBorder.none,
                        enabledBorder: InputBorder.none,
                        focusedBorder: InputBorder.none,
                        disabledBorder: InputBorder.none,
                        filled: false,
                        counterText: '',
                        contentPadding: EdgeInsets.zero,
                        isCollapsed: true,
                      ),
                      expands: true,
                      maxLines: null,
                      onChanged: widget.onChange,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
