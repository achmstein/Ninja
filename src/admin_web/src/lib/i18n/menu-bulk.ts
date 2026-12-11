import type { Message } from '../i18n.gen'

// Many menu items at once: picked, then moved to the Deleted list together, and brought back together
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
} satisfies Record<string, Message>
