import type { Message } from '../i18n.gen'

// The routes feature's strings, as the web alone has them (lib/i18n/index.ts)
export const routesMessages = {
  // Shell, gates and shared primitives (redesign 2026-09)
  accessDenied: { en: 'Access denied', ar: 'الدخول غير مسموح' },
  accessDeniedDescription: {
    en: 'Your account does not have access to the admin panel.',
    ar: 'ليس لدى حسابك صلاحية الوصول إلى لوحة الإدارة.',
  },
  backToSignIn: { en: 'Back to sign in', ar: 'العودة إلى تسجيل الدخول' },
} satisfies Record<string, Message>
