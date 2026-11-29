import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/pay_view.dart';
import '../pay_math.dart';
import '../data/pay_repository.dart';

/// A bill as a guest pays it, for the bills tab: re-read now and then so a
/// friend's share lands without a pull. Null when there is nothing to show
/// (nothing open, or the business does not take payments at the table).
final payViewProvider = FutureProvider.autoDispose.family<PayView?, PaySource>((ref, source) async {
  final timer = Timer(tileRefresh, ref.invalidateSelf);
  ref.onDispose(timer.cancel);
  try {
    final view = await ref.read(payRepositoryProvider).getBill(source);
    return offersPay(view.why) ? view : null;
  } on NothingToPay {
    return null;
  }
});
