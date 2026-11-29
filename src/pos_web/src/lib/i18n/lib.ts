// The lib feature's strings, as the web alone has them (lib/i18n/index.ts)
export const libMessages = {
  // Toast titles (the pill headline; the message expands below it)
  toastSuccess: { en: 'Success', ar: 'تم بنجاح' },
  toastError: { en: 'Something went wrong', ar: 'حدث خطأ' },
  toastInfo: { en: 'Heads up', ar: 'انتبه' },
  toastWarning: { en: 'Warning', ar: 'تنبيه' },
  problemAreaOff: {
    en: "The branch isn't delivering to that area right now.",
    ar: 'الفرع لا يوصّل إلى هذه المنطقة الآن.',
  },
  // What the server refused, by its code (lib/problem.ts)
  problemGeneric: { en: "That didn't go through. Try again.", ar: 'لم تتم العملية. أعد المحاولة.' },
  problemOutOfRange: { en: 'That address is outside the delivery area.', ar: 'هذا العنوان خارج منطقة التوصيل.' },
  problemBelowMinimum: { en: 'The order is under the delivery minimum.', ar: 'الطلب أقل من الحد الأدنى للتوصيل.' },
  problemPinInvalid: { en: "That location isn't a point on the map.", ar: 'هذا الموقع ليس نقطة على الخريطة.' },
  problemPlaceConflict: {
    en: 'A delivery goes on a bill of its own, not to a table or an open bill.',
    ar: 'للتوصيل فاتورة مستقلة، لا على طاولة ولا على فاتورة مفتوحة.',
  },
  problemNotConfirmed: { en: 'Confirm the order before it goes out.', ar: 'أكّد الطلب قبل خروجه.' },
  problemNoRider: { en: 'Give it to a rider first.', ar: 'سلّمه إلى مندوب أولًا.' },
  problemAlreadyOut: { en: 'It has already left with its rider.', ar: 'خرج الطلب مع المندوب بالفعل.' },
  problemNotOut: { en: "It hasn't left yet.", ar: 'لم يخرج الطلب بعد.' },
  problemNotDelivered: { en: "It hasn't been delivered yet.", ar: 'لم يُسلَّم الطلب بعد.' },
  problemAlreadySettled: { en: 'Its cash is already in.', ar: 'استُلم الكاش الخاص به بالفعل.' },
  problemConflict: {
    en: "Someone else just changed this delivery. It's been refreshed.",
    ar: 'عدّل شخص آخر هذا التوصيل للتو. تم تحديثه.',
  },
  problemNotDelivery: { en: "That order isn't a delivery.", ar: 'هذا الطلب ليس توصيلًا.' },
  problemAlreadyDelivered: { en: 'It has already been delivered.', ar: 'سُلِّم الطلب بالفعل.' },
  problemNotFailed: {
    en: "Only a delivery that couldn't be delivered can come back.",
    ar: 'لا يعود إلا التوصيل الذي تعذّر تسليمه.',
  },
  problemCashInvalid: { en: 'Enter the amount the rider handed in.', ar: 'أدخل المبلغ الذي سلّمه المندوب.' },
  problemDeliveryNotFound: { en: "That delivery isn't there any more.", ar: 'هذا التوصيل لم يعد موجودًا.' },
  problemRiderUnknown: { en: "That rider isn't one of this branch's riders.", ar: 'هذا المندوب ليس من مندوبي الفرع.' },
  problemRiderNotYours: { en: "That delivery is another rider's.", ar: 'هذا التوصيل لمندوب آخر.' },
  problemPlaceClosed: { en: "That place isn't taking orders.", ar: 'هذا المكان لا يستقبل طلبات.' },
  problemPaused: { en: "This branch isn't taking orders right now.", ar: 'هذا الفرع لا يستقبل طلبات الآن.' },
  problemOrderInvalid: {
    en: "The order couldn't be placed. Check it and try again.",
    ar: 'تعذّر تسجيل الطلب. راجعه وأعد المحاولة.',
  },
  problemSendNotDelivery: {
    en: 'Only a delivery can be sent to another branch.',
    ar: 'لا يُرسل إلى فرع آخر إلا التوصيل.',
  },
  problemSendWithTicket: {
    en: "Items on this branch's bill can't be sent to another branch.",
    ar: 'لا يمكن إرسال ما على فاتورة هذا الفرع إلى فرع آخر.',
  },
  problemSendBranchClosed: {
    en: "That branch isn't taking deliveries. Keep it here or pick another.",
    ar: 'هذا الفرع لا يستقبل طلبات توصيل. أبقِه هنا أو اختر فرعًا آخر.',
  },
}
