import type { Message } from '../i18n.gen'

// The places feature's strings, as the web alone has them (lib/i18n/index.ts)
export const placesMessages = {
  // Starts a stay for someone who walked in, as against one who booked
  startWalkIn: { en: 'Walk-in', ar: 'زيارة مباشرة' },
  // The place form
  chargedByTheHour: { en: 'Charged by the hour', ar: 'يُحاسب بالساعة' },
  takesReservations: { en: 'Takes reservations', ar: 'تقبل الحجز' },
  takesReservationsHint: {
    en: 'Customers can reserve it from the app, with or without a clock',
    ar: 'يمكن للعميل حجزها من التطبيق، بالوقت أو بدونه',
  },
  seatParty: { en: 'Seat them', ar: 'أجلِسهم' },
  partySeated: { en: 'Seated', ar: 'تم إجلاسهم' },
  noReservationHistory: { en: 'No reservations for this range.', ar: 'لا توجد حجوزات في هذه الفترة.' },
  noReservationsYet: { en: 'No reservations yet', ar: 'لا توجد حجوزات بعد' },
  reservedFor: { en: 'For', ar: 'موعد الحجز' },
  outcome: { en: 'Outcome', ar: 'النتيجة' },
  seated: { en: 'Seated', ar: 'تم الإجلاس' },
  // The party came and went: the table was theirs from Seated until the staff cleared it
  completed: { en: 'Completed', ar: 'اكتمل' },
  seatedSince: { en: 'Since {time}', ar: 'منذ الساعة {time}' },
  partyLeft: { en: 'Party left', ar: 'غادر العملاء' },
  partyLeftQuestion: { en: 'Has the party left?', ar: 'هل غادر العملاء؟' },
  partyLeftConsequence: {
    en: 'The booking is closed and the place is free again.',
    ar: 'يُغلق الحجز ويصبح المكان متاحًا من جديد.',
  },
  tableCleared: { en: 'Table cleared', ar: 'تم إخلاء الطاولة' },
  failedToClearTable: { en: 'Failed to clear the table', ar: 'تعذّر إخلاء الطاولة' },
  partyBackAtTable: { en: 'The party is back at the table', ar: 'عاد الضيوف إلى الطاولة' },
  failedToPutPartyBack: { en: 'Could not put the party back', ar: 'تعذّرت إعادة الضيوف' },
  putPartyBack: { en: 'Put back', ar: 'إعادة' },
  putPartyBackQuestion: { en: 'Put this party back at the table?', ar: 'إعادة هؤلاء الضيوف إلى الطاولة؟' },
  putPartyBackConsequence: {
    en: 'For "Party left" pressed by mistake. The table is theirs again until they really leave.',
    ar: 'إذا ضُغط "غادر الضيوف" بالخطأ. تعود الطاولة لهم حتى يغادروا فعلًا.',
  },
  noShow: { en: 'No-show', ar: 'لم يحضر' },
  partyOf: {
    plural: 'count',
    en: { other: 'Party of {count}' },
    ar: { one: 'فرد واحد', two: 'فردان', few: '{count} أفراد', many: '{count} فردًا', other: '{count} فرد' },
  },
  roundTimeTo: { en: 'Round time to', ar: 'تقريب الوقت' },
  keepIt: { en: 'Keep it', ar: 'الإبقاء عليه' },
  memberRemove: { en: 'Remove member', ar: 'إزالة العضو' },
  failedToAddCustomer: { en: 'Failed to add customer', ar: 'تعذّرت إضافة العميل' },
  loading: { en: 'Loading…', ar: 'جارٍ التحميل…' },
  started: { en: 'Started', ar: 'بدأت' },
  timeAtListPrice: { en: 'Time at list price', ar: 'الوقت بسعر القائمة' },
  clearCustomer: { en: 'Clear customer', ar: 'إزالة العميل' },
  holdName: { en: 'Name', ar: 'الاسم' },
  holdNamePlaceholder: { en: 'For someone without an account', ar: 'لعميل ليس له حساب' },
  noOrdersForTable: { en: 'No orders waiting on this table', ar: 'لا توجد طلبات منتظرة على هذه الطاولة' },
} satisfies Record<string, Message>
