import type { Message } from '../i18n.gen'

// The lib feature's strings, as the web alone has them (lib/i18n/index.ts)
export const libMessages = {
  locationOff: {
    en: 'Location is off for this site. Turn it on in your browser settings.',
    ar: 'اللوكيشن مقفول هنا. افتحه من إعدادات المتصفح.',
  },
  distanceKm: { en: '{value} km', ar: '{value} كم' },
  distanceM: { en: '{value} m', ar: '{value} م' },
  // What the server refused, by its code (lib/problem.ts)
  problemNotDelivering: { en: "This branch isn't delivering right now.", ar: 'الفرع ده مش بيوصّل دلوقتي.' },
  problemOutOfRange: {
    en: "This address is outside the branch's delivery area.",
    ar: 'العنوان ده برّه منطقة توصيل الفرع.',
  },
  problemBelowMinimum: { en: 'Add a little more for delivery.', ar: 'زوّد شوية عشان التوصيل.' },
  problemPinInvalid: { en: "That marker isn't a point on the map.", ar: 'العلامة دي مش نقطة على الخريطة.' },
  problemPlaceConflict: {
    en: 'An order goes to a table or to your door, not both.',
    ar: 'الطلب يا للترابيزة يا للباب، مش الاتنين.',
  },
  problemTooLong: { en: 'Part of the address is too long. Shorten it.', ar: 'جزء من العنوان طويل أوي. قصّره.' },
  problemAddressLimit: {
    en: "That's as many addresses as you can keep. Remove one first.",
    ar: 'ده آخر عدد عناوين ينفع تحفظه. شيل واحد الأول.',
  },
  problemAddressGone: { en: "That address isn't there any more.", ar: 'العنوان ده مبقاش موجود.' },
  problemGuestName: { en: 'Tell us your name to order.', ar: 'قولنا اسمك عشان تطلب.' },
  problemGuestNeedsPlace: {
    en: 'A table or room is needed to order as a guest.',
    ar: 'لازم ترابيزة أو أوضة عشان تطلب كضيف.',
  },
  problemGuestBlocked: { en: "This phone can't order here today.", ar: 'التليفون ده مش هيقدر يطلب هنا النهارده.' },
  problemSignInRequired: { en: 'Sign in to order this.', ar: 'سجّل دخول عشان تطلب ده.' },
  problemPlaceClosed: { en: "That place isn't taking orders.", ar: 'المكان ده مش بياخد طلبات.' },
  problemPaused: { en: "This branch isn't taking orders right now.", ar: 'الفرع ده مش بياخد طلبات دلوقتي.' },
} satisfies Record<string, Message>
