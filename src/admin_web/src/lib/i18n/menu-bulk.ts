import type { Message } from '../i18n.gen'

// Taking things back and clearing them: many items deleted at once and brought back together, a removed
// choice put back, a Deleted list emptied by hand
export const menuBulkMessages = {
  deleteManyItems: { en: 'Delete several items', ar: 'حذف عدة أصناف' },
  deleteManyPicked: { en: 'Delete {count} items', ar: 'حذف {count} صنف' },
  deleteManyQuestion: { en: 'Delete {count} items?', ar: 'حذف {count} صنف؟' },
  deleteManyConsequence: {
    en: 'They move to the Deleted list with their options and recipes, and can be restored from there.',
    ar: 'تنتقل إلى قائمة المحذوفات مع خياراتها ووصفاتها، ويمكن استرجاعها من هناك.',
  },
  deleteManyDone: { en: '{count} items moved to Deleted', ar: 'نُقل {count} صنف إلى المحذوفات' },
  deleteManyPartly: {
    en: '{count} of {total} moved to Deleted; the rest could not be deleted',
    ar: 'نُقل {count} من {total} إلى المحذوفات؛ تعذّر حذف الباقي',
  },
  deleteManyRestored: { en: '{count} items are back on the menu', ar: 'عاد {count} صنف إلى القائمة' },
  removedChoices: { en: 'Removed choices', ar: 'الاختيارات المحذوفة' },
  putChoiceBack: { en: 'Put back', ar: 'إرجاع' },
  emptyDeletedList: { en: 'Empty the list', ar: 'إفراغ القائمة' },
  emptyDeletedListQuestion: { en: 'Delete all {count} for good?', ar: 'حذف الـ {count} كلها نهائيًا؟' },
  deletedListEmptied: { en: '{count} deleted for good', ar: 'حُذف {count} نهائيًا' },
  deletedListPartlyEmptied: {
    en: '{count} of {total} deleted for good; the rest are still in the list',
    ar: 'حُذف {count} من {total} نهائيًا؛ الباقي ما زال في القائمة',
  },
  backToPrice: { en: 'Back to {amount}', ar: 'العودة إلى {amount}' },
  olderPriceChanges: { en: 'Older changes', ar: 'تغييرات أقدم' },
} satisfies Record<string, Message>
