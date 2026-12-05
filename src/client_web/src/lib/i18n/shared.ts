import type { Message } from '../i18n.gen'

// The strings more than one area uses, as the web alone has them (lib/i18n/index.ts)
export const sharedMessages = {
  all: { en: 'All', ar: 'الكل' },
  unavailable: { en: 'Unavailable', ar: 'غير متاح' },
  items: { en: 'Items', ar: 'الأصناف' },
  loading: { en: 'Loading...', ar: 'ثواني...' },
  // Ordering again while the last order is still with the till (a guest has one at a time)
  orderStillWaiting: {
    en: 'Your last order is still waiting for the counter. It will be confirmed shortly.',
    ar: 'طلبك اللي فات لسه مستني الكاشير يأكده، ثواني ويتأكد.',
  },
  signInPrompt: {
    en: 'Sign in to see your orders and points',
    ar: 'سجل دخول عشان تشوف طلباتك ونقطك',
  },
  guestSignInPrompt: {
    en: 'Sign in to keep your orders and earn points',
    ar: 'سجل دخول عشان تحتفظ بطلباتك وتجمع نقط',
  },
  continueWithGoogle: { en: 'Continue with Google', ar: 'جوجل' },
  continueWithApple: { en: 'Continue with Apple', ar: 'أبل' },
  sent: { en: 'Sent', ar: 'اتبعت' },
  // The request answering back (phase 3): sent → on the way → done
  onTheWay: { en: 'On the way', ar: 'جايلك' },
  onTheWayBy: { en: '{name} is on the way', ar: '{name} جايلك' },
  // The clock card's members, and a shared bill's lines
  you: { en: 'You', ar: 'انت' },
  // The profile tab and page: "You", the way Reddit names it
  youTab: { en: 'You', ar: 'أنت' },
  installAppSubtitle: {
    en: 'Order faster, right from your home screen',
    ar: 'اطلب أسرع من الشاشة الرئيسية على طول',
  },
  notNow: { en: 'Not now', ar: 'مش دلوقتي' },
  payAheadHeld: {
    en: 'Your card is only charged once {name} accepts the order.',
    ar: 'الكارت مش هيتخصم منه غير لما {name} يقبل الطلب.',
  },
  ninjaAddNote: { en: 'Add a note', ar: 'ضيف ملاحظة' },
  ninjaLess: { en: 'One less', ar: 'واحد أقل' },
  ninjaMore: { en: 'One more', ar: 'واحد كمان' },
  ninjaMonthVisits: {
    plural: 'count',
    en: { '=1': '1 visit', other: '{count} visits' },
    ar: { '=1': 'زيارة واحدة', '=2': 'زيارتين', other: '{count} زيارات' },
  },
  ninjaRoomOpen: { en: 'Your room', ar: 'أوضتك' },
  ninjaYoureIn: { en: "You're in {name}", ar: 'انت في {name}' },
  useMyLocation: { en: 'Use my location', ar: 'استخدم مكاني' },
  locateMe: { en: 'Find me', ar: 'حدّد مكاني' },
  locating: { en: 'Finding you…', ar: 'بندوّر على مكانك…' },
  deliveryNeedsAccount: { en: 'Sign in to order delivery from here', ar: 'سجّل دخول عشان تطلب توصيل من هنا' },
  deliveryNeedStreet: {
    en: 'Write your area and street, or a landmark near you',
    ar: 'اكتب المنطقة والشارع، أو علامة قريبة منك',
  },
  deliveryNeedPhone: { en: 'A phone number the rider can call', ar: 'رقم يقدر المندوب يكلمه' },
  myAddresses: { en: 'My addresses', ar: 'عناويني' },
} satisfies Record<string, Message>
