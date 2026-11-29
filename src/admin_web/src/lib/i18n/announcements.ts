import type { Message } from '../i18n.gen'

// The announcements feature's strings, as the web alone has them (lib/i18n/index.ts)
export const announcementsMessages = {
  // Announcements
  sendAnnouncement: { en: 'Send an announcement', ar: 'أرسل إعلانًا' },
  titleLabel: { en: 'Title', ar: 'العنوان' },
  announcementTitlePlaceholder: { en: 'Weekend offer ☕', ar: 'عرض نهاية الأسبوع ☕' },
  messageLabel: { en: 'Message', ar: 'الرسالة' },
  announcementBodyPlaceholder: {
    en: 'Buy one get one on all hot drinks this Friday!',
    ar: 'اشترِ واحدًا واحصل على الثاني مجانًا على جميع المشروبات الساخنة يوم الجمعة!',
  },
  titleAndMessageRequired: { en: 'Title and message are both required', ar: 'العنوان والرسالة كلاهما مطلوبان' },
  sendToAllCustomers: { en: 'Send to all customers', ar: 'أرسل إلى جميع العملاء' },
  nothingSentYet: { en: 'Nothing sent yet.', ar: 'لم يُرسَل شيء بعد.' },
  announcementSentTo: {
    plural: 'count',
    en: { '=1': 'Announcement sent to 1 device', other: 'Announcement sent to {count} devices' },
    ar: {
      zero: 'لم يصل الإعلان إلى أي جهاز',
      one: 'تم إرسال الإعلان إلى جهاز واحد',
      two: 'تم إرسال الإعلان إلى جهازين',
      few: 'تم إرسال الإعلان إلى {count} أجهزة',
      many: 'تم إرسال الإعلان إلى {count} جهازًا',
      other: 'تم إرسال الإعلان إلى {count} جهاز',
    },
  },
  failedToSendAnnouncement: { en: 'Failed to send announcement', ar: 'تعذّر إرسال الإعلان' },
  devicesCount: {
    plural: 'count',
    en: { '=1': '1 device', other: '{count} devices' },
    ar: {
      zero: 'لا أجهزة',
      one: 'جهاز واحد',
      two: 'جهازان',
      few: '{count} أجهزة',
      many: '{count} جهازًا',
      other: '{count} جهاز',
    },
  },
  newAnnouncement: { en: 'New announcement', ar: 'إعلان جديد' },
  announcementsDescription: {
    en: "Send a message to every customer's phone at once.",
    ar: 'أرسل رسالة إلى هواتف كل العملاء دفعة واحدة.',
  },
} satisfies Record<string, Message>
