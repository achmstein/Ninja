// The sending feature's strings, as the web alone has them (lib/i18n/index.ts)
export const sendingMessages = {
  newTicket: { en: 'New ticket', ar: 'فاتورة جديدة' },
  ticketNotReadyYet: {
    en: 'Order sent — the ticket will show on the floor in a moment',
    ar: 'أُرسل الطلب — ستظهر الفاتورة في الصالة بعد قليل',
  },
  // Charges shown on the bill before the server has them
  sending: { en: 'Sending', ar: 'جارٍ الإرسال' },
  notSent: { en: 'Not sent', ar: 'لم يُرسل' },
  sendNoConnection: { en: 'No connection to the server.', ar: 'لا يوجد اتصال بالخادم.' },
  backToSale: { en: 'Back to the sale', ar: 'العودة إلى البيع' },
  sellOffline: { en: 'Sell offline', ar: 'البيع دون اتصال' },
  sendsFailed: {
    plural: 'count',
    en: { '=1': '1 not sent', other: '{count} not sent' },
    ar: {
      one: 'طلب واحد لم يُرسل',
      two: 'طلبان لم يُرسلا',
      few: '{count} طلبات لم تُرسل',
      many: '{count} طلبًا لم يُرسل',
      other: '{count} طلب لم يُرسل',
    },
  },
  sendsFailedHint: {
    en: "These never reached the server, so the kitchen doesn't have them. Try again, or remove them.",
    ar: 'لم تصل هذه الطلبات إلى الخادم، لذا لا يعلم بها المطبخ. أعد المحاولة أو احذفها.',
  },
}
