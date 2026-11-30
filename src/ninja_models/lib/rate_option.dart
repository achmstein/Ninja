import 'package:freezed_annotation/freezed_annotation.dart';
import 'localized_text.dart';

part 'rate_option.freezed.dart';

/// One of a place's rates (a room's single or multi, a console's hour): its code, its name and its
/// price an hour
@Freezed(fromJson: false, toJson: false)
abstract class RateOption with _$RateOption {
  const RateOption._();

  const factory RateOption({
    required String code,
    required LocalizedText name,
    required double hourlyRate,
  }) = _RateOption;

  factory RateOption.fromJson(Map<String, dynamic> json) => RateOption(
        code: json['code'] as String? ?? '',
        name: LocalizedText.parse(json['name']),
        hourlyRate: (json['hourlyRate'] as num?)?.toDouble() ?? 0,
      );

  Map<String, dynamic> toJson() => {'code': code, 'name': name.toJson(), 'hourlyRate': hourlyRate};
}
