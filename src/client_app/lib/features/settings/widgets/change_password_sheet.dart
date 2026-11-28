import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/ui/ui.dart';
import '../../../core/widgets/app_text.dart';
import '../providers/settings_provider.dart';

/// Bottom sheet for changing password
class ChangePasswordSheet extends StatefulWidget {
  final WidgetRef ref;
  final AppLocalizations l10n;
  final VoidCallback onSuccess;

  const ChangePasswordSheet({super.key, 
    required this.ref,
    required this.l10n,
    required this.onSuccess,
  });

  @override
  State<ChangePasswordSheet> createState() => _ChangePasswordSheetStateImpl();
}

class _ChangePasswordSheetStateImpl extends State<ChangePasswordSheet> {
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  bool _isLoading = false;
  String? _error;

  @override
  void dispose() {
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  Future<void> _handleChangePassword() async {
    final password = _newPasswordController.text;
    final confirm = _confirmPasswordController.text;

    if (password.isEmpty) {
      setState(() => _error = widget.l10n.enterNewPassword);
      return;
    }
    if (password.length < 8) {
      setState(() => _error = widget.l10n.passwordMustBe8Chars);
      return;
    }
    if (confirm.isEmpty) {
      setState(() => _error = widget.l10n.pleaseConfirmPassword);
      return;
    }
    if (password != confirm) {
      setState(() => _error = widget.l10n.passwordsDontMatch);
      return;
    }

    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final success = await widget.ref.read(settingsProvider.notifier).changePassword(password);
      if (mounted) {
        if (success) {
          widget.onSuccess();
        } else {
          setState(() {
            _error = widget.l10n.failedToChangePassword;
            _isLoading = false;
          });
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = widget.l10n.anErrorOccurred(e.toString());
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = context.theme;
    final colors = theme.colors;

    return Padding(
      padding: EdgeInsets.zero,
      child: Container(
        decoration: BoxDecoration(
          // On the slab sheet, which draws the page and the corners
          color: Colors.transparent,
        ),
        child: SafeArea(
          top: false,
          bottom: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [

              // Header
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: Row(
                  children: [
                    Expanded(
                      child: AppText(
                        widget.l10n.changePassword,
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 20,
                          color: colors.foreground,
                        ),
                      ),
                    ),
                    GestureDetector(
                      onTap: () => Navigator.pop(context),
                      child: Icon(LucideIcons.x, size: 24, color: colors.mutedForeground),
                    ),
                  ],
                ),
              ),

              Divider(height: 1, color: colors.border),

              // Content
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (_error != null) ...[
                      NinjaAlert(
                        variant: NinjaAlertVariant.destructive,
                        icon: const Icon(LucideIcons.circleAlert),
                        title: AppText(widget.l10n.error),
                        subtitle: AppText(_error!),
                      ),
                      const SizedBox(height: 16),
                    ],

                    NinjaField.password(
                      controller: _newPasswordController,
                      label: AppText(widget.l10n.newPassword),
                      hint: widget.l10n.enterNewPassword,
                      enabled: !_isLoading,
                    ),
                    const SizedBox(height: 16),

                    NinjaField.password(
                      controller: _confirmPasswordController,
                      label: AppText(widget.l10n.confirmPassword),
                      hint: widget.l10n.pleaseConfirmPassword,
                      enabled: !_isLoading,
                      onSubmit: (_) => _handleChangePassword(),
                    ),
                    const SizedBox(height: 24),

                    SizedBox(
                      width: double.infinity,
                      child: NinjaButton(
                        onPress: _isLoading ? null : _handleChangePassword,
                        child: _isLoading
                            ? SizedBox(
                                height: 20,
                                width: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: context.theme.colors.primaryForeground,
                                ),
                              )
                            : AppText(widget.l10n.changePassword),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
