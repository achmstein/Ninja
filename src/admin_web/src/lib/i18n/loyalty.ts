import type { Message } from '../i18n.gen'

// The loyalty feature's strings, as the web alone has them (lib/i18n/index.ts)
export const loyaltyMessages = {
  customerEnrolled: { en: 'Enrolled in the loyalty programme', ar: 'تم التسجيل في برنامج الولاء' },
  transactionTypeEarned: { en: 'Earned', ar: 'مكتسبة' },
  pointsAmount: { en: 'Points Amount', ar: 'عدد النقاط' },
  enterPointsToAdd: { en: 'Enter points to add', ar: 'أدخل عدد النقاط' },
  selectType: { en: 'Select type', ar: 'اختر النوع' },
  other: { en: 'Other', ar: 'أخرى' },
  referenceId: { en: 'Reference ID', ar: 'الرقم المرجعي' },
  referenceIdHint: { en: 'Optional order/reference ID', ar: 'رقم الطلب أو الرقم المرجعي (اختياري)' },
  adjustPoints: { en: 'Adjust Points', ar: 'تعديل النقاط' },
  newBalance: { en: 'New Balance', ar: 'الرصيد الجديد' },
} satisfies Record<string, Message>
