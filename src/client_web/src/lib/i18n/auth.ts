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
    en: "We'll send you the code on WhatsApp",
    ar: 'هنبعتلك الكود على الواتساب',
  },
  phoneGateSend: { en: 'Send the code', ar: 'ابعت الكود' },
  phoneCodeSentTo: { en: 'We sent the code on WhatsApp to {phone}', ar: 'بعتنالك الكود على الواتساب لـ {phone}' },
  phoneCodeLabel: { en: 'The code', ar: 'الكود' },
  phoneChangeNumber: { en: 'Change the number', ar: 'غيّر الرقم' },
  phoneResend: { en: 'Send it again', ar: 'ابعت تاني' },
  phoneResendIn: { en: 'Send it again in {s}s', ar: 'ابعت تاني بعد {s} ث' },
  phoneCodeWrong: { en: 'That code is not right. Try again.', ar: 'الكود مش صح. جرّب تاني.' },
  phoneCodeGone: { en: 'That code has ended. We sent you a new one.', ar: 'الكود ده خلص. بعتنالك واحد جديد.' },
  phoneTooSoon: { en: 'A code was just sent. Give it a minute.', ar: 'لسه باعتين كود. استنى دقيقة.' },
  phoneTooMany: { en: 'Too many codes for now. Try again in an hour.', ar: 'كودات كتير دلوقتي. جرّب بعد ساعة.' },
  phoneUnavailable: {
    en: "We can't send a code right now. Use Google or Apple.",
    ar: 'مش قادرين نبعت كود دلوقتي. استخدم جوجل أو أبل.',
  },
  phoneTaken: {
    en: 'This number already has an account. Sign out and sign in with the number.',
    ar: 'الرقم ده عليه حساب تاني. اخرج وادخل بالرقم نفسه.',
  },
  phoneProveTitle: { en: 'Confirm your mobile number', ar: 'أكّد رقم موبايلك' },
  phoneProveToSend: { en: 'Confirm your number to send', ar: 'أكّد رقمك عشان تبعت' },
  phoneFailed: { en: 'Something went wrong. Try again.', ar: 'حصلت مشكلة. جرّب تاني.' },
  phoneNameAsk: { en: 'What is your name?', ar: 'اسمك إيه؟' },
  phoneNameDone: { en: 'Done', ar: 'تمام' },
  orWith: { en: 'or', ar: 'أو' },
  guestDetailsHint: {
    en: 'So the business can reach you about this order. Or sign in below to keep your orders and points.',
    ar: 'عشان المحل يقدر يكلمك بخصوص الطلب ده. أو سجّل دخول تحت عشان تحتفظ بطلباتك ونقاطك.',
  },
} satisfies Record<string, Message>
