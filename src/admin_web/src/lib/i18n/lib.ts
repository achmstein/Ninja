import type { Message } from '../i18n.gen'

// The lib feature's strings, as the web alone has them (lib/i18n/index.ts)
export const libMessages = {
  // Override the generated single-form ARB strings with humanized plurals
  // (Arabic: دقيقة / دقيقتين / دقائق by CLDR category)
  minutesAgo: {
    plural: 'minutes',
    en: { other: '{minutes}m ago' },
    ar: { one: 'منذ دقيقة', two: 'منذ دقيقتين', few: 'منذ {minutes} دقائق', other: 'منذ {minutes} دقيقة' },
  },
  hoursAgo: {
    plural: 'hours',
    en: { other: '{hours}h ago' },
    ar: { one: 'منذ ساعة', two: 'منذ ساعتين', few: 'منذ {hours} ساعات', other: 'منذ {hours} ساعة' },
  },

  // Toast titles (the pill headline; the message expands below it)
  toastSuccess: { en: 'Success', ar: 'تم بنجاح' },
  toastError: { en: 'Something went wrong', ar: 'حدث خطأ ما' },
  toastInfo: { en: 'Heads up', ar: 'تنبيه' },
  contentNotFound: { en: 'Content not found.', ar: 'المحتوى غير موجود.' },
} satisfies Record<string, Message>
