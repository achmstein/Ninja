import type { Message } from '../i18n.gen'

// The auth feature's strings, as the web alone has them (lib/i18n/index.ts)
export const authMessages = {
  // The guest sheet's other ways in, side by side under the details
  google: { en: 'Google', ar: 'جوجل' },
  apple: { en: 'Apple', ar: 'أبل' },
  createNewAccount: { en: 'Create an account', ar: 'اعمل حساب جديد' },
  continueWithEmail: { en: 'Continue with email', ar: 'الإيميل' },
  phoneGateTitle: { en: 'Your mobile number?', ar: 'رقم موبايلك؟' },
  phoneGateHint: {
    en: "We'll text you a code. No password, no email.",
    ar: 'هنبعتلك كود في رسالة. من غير باسورد ولا إيميل.',
  },
  phoneGateSend: { en: 'Send the code', ar: 'ابعت الكود' },
  guestDetailsHint: {
    en: 'So the business can reach you about this order. Or sign in below to keep your orders and points.',
    ar: 'عشان المحل يقدر يكلمك بخصوص الطلب ده. أو سجّل دخول تحت عشان تحتفظ بطلباتك ونقاطك.',
  },
} satisfies Record<string, Message>
