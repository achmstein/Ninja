import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../l10n/app_localizations.dart';
import '../../../core/ui/ui.dart';
import '../../../core/widgets/app_text.dart';
import '../providers/settings_provider.dart';
import '../../../core/brand/brand_provider.dart';

/// Bottom sheet for updating profile (name + phone)
class UpdateProfileSheet extends StatefulWidget {
  final WidgetRef ref;
  final AppLocalizations l10n;
  final (String, String) currentName;
  final VoidCallback onSuccess;

  const UpdateProfileSheet({super.key, 
    required this.ref,
    required this.l10n,
    required this.currentName,
    required this.onSuccess,
  });

  @override
  State<UpdateProfileSheet> createState() => _UpdateProfileSheetStateImpl();
}

class _UpdateProfileSheetStateImpl extends State<UpdateProfileSheet> {
  final _firstNameController = TextEditingController();
  final _lastNameController = TextEditingController();
  final _phoneController = TextEditingController();
  bool _isLoading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _firstNameController.text = widget.currentName.$1;
    _lastNameController.text = widget.currentName.$2;
    _loadCurrentPhone();
  }

  Future<void> _loadCurrentPhone() async {
    final phone = await widget.ref.read(settingsProvider.notifier).getPhoneNumber();
    if (phone != null && mounted) {
      // Shown the local way; kept and sent in the international form
      _phoneController.text = widget.ref.read(brandProvider).locale.editablePhone(phone);
    }
  }

  @override
  void dispose() {
    _firstNameController.dispose();
    _lastNameController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  Future<void> _handleUpdate() async {
    final firstName = _firstNameController.text.trim();
    final lastName = _lastNameController.text.trim();
    // In the one international form, however it was typed or autofilled
    final phone = widget.ref.read(brandProvider).locale.normalizePhone(_phoneController.text);

    if (firstName.isEmpty || lastName.isEmpty || phone.isEmpty) {
      setState(() => _error = widget.l10n.fillAllFields);
      return;
    }

    if (!widget.ref.read(brandProvider).locale.isValidPhone(phone)) {
      setState(() => _error = widget.l10n.invalidPhone);
      return;
    }

    setState(() {
      _isLoading = true;
      _error = null;
    });

    try {
      final success = await widget.ref.read(settingsProvider.notifier).updateProfile(firstName, lastName, phone);
      if (mounted) {
        if (success) {
          widget.onSuccess();
        } else {
          setState(() {
            _error = widget.l10n.failedToUpdateProfile;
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
                        widget.l10n.updateProfile,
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

                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: NinjaField(
                            controller: _firstNameController,
                            label: AppText(widget.l10n.firstName),
                            enabled: !_isLoading,
                            textCapitalization: TextCapitalization.words,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: NinjaField(
                            controller: _lastNameController,
                            label: AppText(widget.l10n.lastName),
                            enabled: !_isLoading,
                            textCapitalization: TextCapitalization.words,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    NinjaField(
                      controller: _phoneController,
                      label: AppText(widget.l10n.phoneNumber),
                      hint: widget.ref.watch(brandProvider).locale.phonePlaceholder.isNotEmpty
                          ? widget.ref.watch(brandProvider).locale.phonePlaceholder
                          : widget.l10n.enterPhoneNumber,
                      enabled: !_isLoading,
                      keyboardType: TextInputType.phone,
                      autofillHints: const [AutofillHints.telephoneNumber],
                    ),
                    const SizedBox(height: 24),

                    SizedBox(
                      width: double.infinity,
                      child: NinjaButton(
                        onPress: _isLoading ? null : _handleUpdate,
                        child: _isLoading
                            ? SizedBox(
                                height: 20,
                                width: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: context.theme.colors.primaryForeground,
                                ),
                              )
                            : AppText(widget.l10n.updateProfile),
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
