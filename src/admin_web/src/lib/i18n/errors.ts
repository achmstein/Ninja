import type { Message } from '../i18n.gen'

// The errors feature's strings, as the web alone has them (lib/i18n/index.ts)
export const errorsMessages = {
  forbiddenTitle: { en: 'No access', ar: 'لا توجد صلاحية' },
  generalErrorTitle: { en: 'Something went wrong', ar: 'حدث خطأ ما' },
  maintenanceTitle: { en: 'Under maintenance', ar: 'قيد الصيانة' },
  notFoundTitle: { en: 'Page not found', ar: 'الصفحة غير موجودة' },
  unauthorizedTitle: { en: 'Sign in required', ar: 'يجب تسجيل الدخول' },
} satisfies Record<string, Message>
