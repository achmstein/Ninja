import type { Message } from '../i18n.gen'

// The talabat feature's strings, as the web alone has them (lib/i18n/index.ts)
export const talabatMessages = {
  talabatDescription: {
    en: 'Sell on Talabat: which branches take its orders, and the menu Talabat shows',
    ar: 'البيع على طلبات: أي الفروع تستقبل طلباتها، والمنيو الذي تعرضه طلبات',
  },
  talabatConnected: { en: 'Connected', ar: 'متصل' },
  talabatNotConnected: { en: 'Not connected', ar: 'غير متصل' },
  talabatNotConnectedTitle: {
    en: "Talabat isn't set up for this business yet",
    ar: 'طلبات غير مُعدّة لهذا النشاط بعد',
  },
  talabatNotConnectedBody: {
    en: "Ninja's Talabat connection isn't set up for this business yet — contact Ninja. You can still choose your branches; the menu goes once it is.",
    ar: 'اتصال نينجا بطلبات غير مُعدّ لهذا النشاط بعد — تواصل مع نينجا. يمكنك اختيار فروعك الآن، ويُرسل المنيو فور الإعداد.',
  },
  talabatBranches: { en: 'Branches on Talabat', ar: 'الفروع على طلبات' },
  talabatBranchesHint: {
    en: 'A branch you turn on gets its menu sent to Talabat.',
    ar: 'الفرع الذي تفعّله تُرسل قائمته إلى طلبات.',
  },
  talabatSyncOpenClose: { en: 'Close on Talabat when a branch is paused', ar: 'إغلاق الفرع على طلبات عند إيقافه هنا' },
  talabatSyncOpenCloseHint: {
    en: 'Pausing orders here, or closing the shift, closes the branch on Talabat; opening it opens it there.',
    ar: 'إيقاف الطلبات هنا أو إغلاق الوردية يغلق الفرع على طلبات، وفتحه يفتحه هناك.',
  },
  talabatMenu: { en: 'Menu', ar: 'المنيو' },
  talabatMenuHint: {
    en: 'Your menu goes to Talabat by itself shortly after you change it, and sold-out items right away.',
    ar: 'تُرسل قائمتك إلى طلبات تلقائيًا بعد تعديلها بقليل، والأصناف النافدة فورًا.',
  },
  talabatMenuSent: { en: 'Last sent {time}', ar: 'آخر إرسال {time}' },
  talabatMenuNeverSent: { en: 'Not sent yet', ar: 'لم تُرسل بعد' },
  talabatMenuResult: { en: 'Talabat said: {result}', ar: 'رد طلبات: {result}' },
  talabatMenuWaiting: { en: 'Changed since — going shortly', ar: 'تغيّرت منذ ذلك — تُرسل قريبًا' },
  talabatSendNow: { en: 'Send menu now', ar: 'أرسل المنيو الآن' },
  talabatSendQueued: { en: 'The menu is on its way to Talabat', ar: 'المنيو في طريقه إلى طلبات' },
  talabatSendFailed: { en: "Couldn't send the menu", ar: 'تعذّر إرسال المنيو' },
  talabatPending: {
    plural: 'count',
    en: { one: '{count} change on its way', other: '{count} changes on their way' },
    ar: {
      one: 'تغيير واحد في الطريق',
      two: 'تغييران في الطريق',
      few: '{count} تغييرات في الطريق',
      other: '{count} تغييرًا في الطريق',
    },
  },
  talabatRefusals: { en: 'Refused by Talabat today', ar: 'رفضتها طلبات اليوم' },
  talabatRefusalMenu: { en: 'Menu', ar: 'المنيو' },
  talabatRefusalAvailability: { en: 'Availability', ar: 'التوفر' },
  talabatRefusalStore: { en: 'Open/closed', ar: 'فتح/إغلاق' },
  talabatSaved: { en: 'Talabat settings saved', ar: 'تم حفظ إعدادات طلبات' },
  talabatSaveFailed: { en: "Couldn't save Talabat settings", ar: 'تعذّر حفظ إعدادات طلبات' },
  talabatPreview: { en: 'What Talabat sees', ar: 'ما تراه طلبات' },
  talabatPreviewCounts: { en: '{items}, {options} in {categories}', ar: '{items}، {options} في {categories}' },
  talabatPreviewShow: { en: 'Show what is sent', ar: 'عرض ما يُرسل' },
  talabatPreviewHide: { en: 'Hide', ar: 'إخفاء' },
  itemsCount: {
    plural: 'count',
    en: { '=1': '1 item', other: '{count} items' },
    ar: {
      zero: 'لا أصناف',
      one: 'صنف واحد',
      two: 'صنفان',
      few: '{count} أصناف',
      many: '{count} صنفًا',
      other: '{count} صنف',
    },
  },
  menuOptionsCount: {
    plural: 'count',
    en: { '=1': '1 option', other: '{count} options' },
    ar: {
      zero: 'لا خيارات',
      one: 'خيار واحد',
      two: 'خياران',
      few: '{count} خيارات',
      many: '{count} خيارًا',
      other: '{count} خيار',
    },
  },
  categoriesCount: {
    plural: 'count',
    en: { '=1': '1 category', other: '{count} categories' },
    ar: {
      zero: 'لا فئات',
      one: 'فئة واحدة',
      two: 'فئتان',
      few: '{count} فئات',
      many: '{count} فئة',
      other: '{count} فئة',
    },
  },
} satisfies Record<string, Message>
