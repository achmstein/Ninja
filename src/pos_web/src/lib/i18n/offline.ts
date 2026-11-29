// The offline feature's strings, as the web alone has them (lib/i18n/index.ts)
export const offlineMessages = {
  offlineSalesWaiting: { en: 'Sending sales', ar: 'مبيعات بانتظار الإرسال' },
  offlineSales: { en: 'Sales taken offline', ar: 'مبيعات دون اتصال' },
  offlineSalesOfflineHint: {
    en: 'No internet. Counter sales are kept on this till and sent when it is back.',
    ar: 'لا يوجد اتصال بالإنترنت. تُحفظ مبيعات الكاونتر على هذا الكاشير وتُرسل عند عودة الاتصال.',
  },
  offlineSalesOnlineHint: {
    en: 'Back online. These sales are being sent.',
    ar: 'عاد الاتصال. جارٍ إرسال هذه المبيعات.',
  },
  offlineSalesNone: { en: 'Nothing waiting', ar: 'لا شيء بانتظار الإرسال' },
  offlineSendNow: { en: 'Send now', ar: 'أرسل الآن' },
  offlineQueued: { en: 'Waiting to be sent', ar: 'بانتظار الإرسال' },
  offlineDiscard: { en: 'Discard', ar: 'احذف' },
  offlineDiscardTitle: { en: 'Discard sale {number}?', ar: 'حذف البيع {number}؟' },
  offlineDiscardHint: {
    en: 'It will never reach the books. Ring it up again if it was paid.',
    ar: 'لن يُسجَّل في الحسابات أبدًا. سجّله من جديد إن كان قد دُفع.',
  },
  offlineAlreadyPlaced: {
    en: 'The order went in already. Settle its bill from the floor.',
    ar: 'أُرسل الطلب من قبل. أغلق فاتورته من الصالة.',
  },
  offlineTicketNotReady: {
    en: "The order went in but its bill isn't there yet. Try again in a moment.",
    ar: 'أُرسل الطلب لكن فاتورته لم تظهر بعد. أعد المحاولة بعد قليل.',
  },
}
