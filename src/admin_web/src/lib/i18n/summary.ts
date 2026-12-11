import type { Message } from '../i18n.gen'

// The last look before money or stock is posted: the form's figures said back in plain words
export const summaryMessages = {
  summaryReceiveTitle: { en: 'Receive this delivery?', ar: 'استلام هذه التوريدة؟' },
  summaryReceiveLines: { en: '{count} lines, {amount} in all', ar: '{count} بند، بإجمالي {amount}' },
  summaryOwedTo: { en: '{name} is owed {amount} for it', ar: 'يُستحق لـ {name} مبلغ {amount} عنها' },
  summaryReceiveConfirm: { en: 'Receive', ar: 'استلام' },
  summaryTransferTitle: { en: 'Send this stock to {branch}?', ar: 'إرسال هذا المخزون إلى {branch}؟' },
  summaryTransferLines: { en: '{count} items leave this branch now', ar: '{count} صنف يخرج من هذا الفرع الآن' },
  summaryTransferConfirm: { en: 'Send', ar: 'إرسال' },
  summaryCountTitle: { en: 'Save this count?', ar: 'حفظ هذا الجرد؟' },
  summaryCounted: { en: '{count} items counted', ar: 'تم جرد {count} صنف' },
  summaryCountDiffers: {
    en: '{count} differ from what was on hand: their stock is set to what you counted',
    ar: '{count} يختلف عن الرصيد: يُضبط رصيدها على ما جردته',
  },
  summaryCountMatches: { en: 'Every one matches what was on hand', ar: 'كلها تطابق الرصيد' },
  summaryCountConfirm: { en: 'Save count', ar: 'حفظ الجرد' },
  summaryFixTitle: { en: 'Post this?', ar: 'تسجيل هذا؟' },
  summaryFixLine: { en: '{what}: {quantity} of {name}', ar: '{what}: {quantity} من {name}' },
  summaryFixLevel: { en: 'On hand goes from {from} to {to}', ar: 'يتغير الرصيد من {from} إلى {to}' },
  summaryFixConfirm: { en: 'Post', ar: 'تسجيل' },
  summaryLedgerTitle: { en: "Add this to {name}'s account?", ar: 'إضافة هذا إلى حساب {name}؟' },
  summaryLedgerLine: { en: '{what} of {amount}, dated {date}', ar: '{what} بمبلغ {amount}، بتاريخ {date}' },
  summaryLedgerConfirm: { en: 'Add', ar: 'إضافة' },
  summaryCourierTitle: { en: 'Record this payment?', ar: 'تسجيل هذه الدفعة؟' },
  summaryCourierIn: { en: '{name} paid the business {amount}', ar: 'دفعت {name} للنشاط مبلغ {amount}' },
  summaryCourierOut: { en: 'The business paid {name} {amount}', ar: 'دفع النشاط لـ {name} مبلغ {amount}' },
  summaryCourierConfirm: { en: 'Record', ar: 'تسجيل' },
} satisfies Record<string, Message>
