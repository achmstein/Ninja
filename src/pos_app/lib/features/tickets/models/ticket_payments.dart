import 'package:ninja_app_core/models/localized_text.dart';
import '../../../core/models/money.dart';
import 'enums.dart';

/// Money the till took for part of an open bill (Sales `PartPaymentView`):
/// one of a group paying for what they had, or an amount on account of it.
class PartPayment {
  final int id;
  final PaymentTender tender;
  final double amount;
  final String? payerName;

  /// The lines it paid for; empty for an amount on account of the bill
  final List<int> lineIds;
  final String recordedBy;
  final DateTime? recordedAt;

  const PartPayment({
    required this.id,
    required this.tender,
    required this.amount,
    this.payerName,
    this.lineIds = const [],
    this.recordedBy = '',
    this.recordedAt,
  });

  factory PartPayment.fromJson(Map<String, dynamic> json) => PartPayment(
        id: toInt(json['id']),
        tender: PaymentTender.fromName(json['tender'] as String?),
        amount: toNumber(json['amount']),
        payerName: json['payerName'] as String?,
        lineIds: ((json['lineIds'] as List<dynamic>?) ?? []).map(toInt).toList(),
        recordedBy: json['recordedBy'] as String? ?? '',
        recordedAt: json['recordedAt'] == null ? null : DateTime.tryParse(json['recordedAt'] as String),
      );
}

/// What Sales answers a part payment taken or given back with (Sales
/// `PartPaymentResult`). [partPaymentIds] is empty when a repeated request
/// was answered from what already stands.
class PartPaymentResult {
  /// The part payments this request made (or gave back)
  final List<int> partPaymentIds;

  /// Every part payment the bill counts now
  final double paid;

  /// What is left to pay: the total less the part payments and what guests
  /// paid or are paying online
  final double remaining;

  const PartPaymentResult({this.partPaymentIds = const [], this.paid = 0, this.remaining = 0});

  factory PartPaymentResult.fromJson(Map<String, dynamic> json) => PartPaymentResult(
        partPaymentIds: ((json['partPaymentIds'] as List<dynamic>?) ?? []).map(toInt).toList(),
        paid: toNumber(json['paid']),
        remaining: toNumber(json['remaining']),
      );
}

/// A payment taken against a bill (Sales `PaymentView`).
class PaymentView {
  final int id;
  final PaymentTender tender;
  final double amount;

  /// The tab an Account payment was put on — the only tab a refund can go back to
  final String? customerId;
  final String? customerName;
  final DateTime? recordedAt;

  /// The tender it was first recorded as, once a cashier has put it right
  /// (Cash, Card or InstaPay); null when it was never changed
  final PaymentTender? tenderChangedFrom;
  final String? tenderChangedBy;
  final DateTime? tenderChangedAt;

  /// Set when this was taken earlier as a part payment, before the bill
  /// closed; its method cannot be changed
  final int? partPaymentId;

  const PaymentView({
    required this.id,
    required this.tender,
    required this.amount,
    this.customerId,
    this.customerName,
    this.recordedAt,
    this.tenderChangedFrom,
    this.tenderChangedBy,
    this.tenderChangedAt,
    this.partPaymentId,
  });

  /// Only the till's own tenders can be swapped for one another, and never
  /// one taken as a part payment (the server refuses it)
  bool get canChangeTender =>
      partPaymentId == null &&
      (tender == PaymentTender.cash || tender == PaymentTender.card || tender == PaymentTender.instaPay);

  factory PaymentView.fromJson(Map<String, dynamic> json) {
    return PaymentView(
      id: toInt(json['id']),
      tender: PaymentTender.fromName(json['tender'] as String?),
      amount: toNumber(json['amount']),
      customerId: json['customerId'] as String?,
      customerName: json['customerName'] as String?,
      recordedAt: json['recordedAt'] == null ? null : DateTime.tryParse(json['recordedAt'] as String),
      tenderChangedFrom: json['tenderChangedFrom'] == null ? null : PaymentTender.fromName(json['tenderChangedFrom'] as String?),
      tenderChangedBy: json['tenderChangedBy'] as String?,
      tenderChangedAt: json['tenderChangedAt'] == null ? null : DateTime.tryParse(json['tenderChangedAt'] as String),
      partPaymentId: json['partPaymentId'] == null ? null : toInt(json['partPaymentId']),
    );
  }
}

/// One line of a credit note (Sales `RefundLineView`).
class RefundLineView {
  final int ticketLineId;
  final LocalizedText? description;
  final double qty;
  final double amount;

  const RefundLineView({required this.ticketLineId, this.description, this.qty = 0, this.amount = 0});

  factory RefundLineView.fromJson(Map<String, dynamic> json) => RefundLineView(
        ticketLineId: toInt(json['ticketLineId']),
        description: LocalizedText.parseNullable(json['description']),
        qty: toNumber(json['qty']),
        amount: toNumber(json['amount']),
      );
}

/// Money that went back on a settled bill, with its reason (Sales `RefundView`).
class RefundView {
  final int id;
  final int number;
  final double amount;
  final String reason;
  final PaymentTender tender;
  final String? customerName;
  final String refundedBy;
  final DateTime? refundedAt;
  final List<RefundLineView> lines;

  const RefundView({
    required this.id,
    required this.number,
    required this.amount,
    required this.reason,
    required this.tender,
    this.customerName,
    this.refundedBy = '',
    this.refundedAt,
    this.lines = const [],
  });

  factory RefundView.fromJson(Map<String, dynamic> json) => RefundView(
        id: toInt(json['id']),
        number: toInt(json['number']),
        amount: toNumber(json['amount']),
        reason: json['reason'] as String? ?? '',
        tender: PaymentTender.fromName(json['tender'] as String?),
        customerName: json['customerName'] as String?,
        refundedBy: json['refundedBy'] as String? ?? '',
        refundedAt: json['refundedAt'] == null ? null : DateTime.tryParse(json['refundedAt'] as String),
        lines: ((json['lines'] as List<dynamic>?) ?? [])
            .map((e) => RefundLineView.fromJson(e as Map<String, dynamic>))
            .toList(),
      );
}
