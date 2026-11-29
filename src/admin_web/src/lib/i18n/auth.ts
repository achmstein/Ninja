import type { Message } from '../i18n.gen'

// The auth feature's strings, as the web alone has them (lib/i18n/index.ts)
export const authMessages = {
  redirectingToSignIn: { en: 'Taking you to sign in…', ar: 'جارٍ تحويلك إلى تسجيل الدخول…' },
  signedOutTitle: { en: "You've signed out", ar: 'لقد سجّلت الخروج' },
  backToDashboard: { en: 'Back to dashboard', ar: 'العودة إلى لوحة التحكم' },
  signInAgain: { en: 'Sign in again', ar: 'سجّل الدخول مجددًا' },
} satisfies Record<string, Message>
