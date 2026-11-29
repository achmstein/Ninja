import type { Message } from '../i18n.gen'

// The install feature's strings, as the web alone has them (lib/i18n/index.ts)
export const installMessages = {
  installAppTitle: {
    en: 'Get the {name} app',
    ar: 'نزّل ابلكيشن {name}',
  },
  install: { en: 'Install', ar: 'تنزيل' },
  installBrand: { en: 'Install {name}', ar: 'نزّل {name}' },
  installIosStepShare: {
    en: 'Tap Share in Safari (on newer iPhones it is under ⋯ in the address bar)',
    ar: 'دوس على زرار المشاركة (Share) في سفاري (في الأيفونات الجديدة هتلاقيه تحت ⋯ جنب العنوان)',
  },
  installIosStepAdd: {
    en: 'Choose “Add to Home Screen” (scroll down if you do not see it)',
    ar: 'اختار «Add to Home Screen» (إضافة إلى الشاشة الرئيسية)، ولو مش ظاهر انزل لتحت',
  },
  installIosStepConfirm: {
    en: 'Tap “Add” at the top: the app is on your home screen',
    ar: 'دوس «Add» فوق، والتطبيق هيبقى على الشاشة الرئيسية',
  },
} satisfies Record<string, Message>
