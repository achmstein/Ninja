import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../models/receipt.dart';
import '../data/receipt_repository.dart';

/// One receipt, cached for the screen's life
final receiptProvider = FutureProvider.autoDispose.family<Receipt, int>(
  (ref, ticketId) => ref.read(receiptRepositoryProvider).getReceipt(ticketId),
);
