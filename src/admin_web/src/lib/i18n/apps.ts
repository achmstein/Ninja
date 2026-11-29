import type { Message } from '../i18n.gen'

// The apps feature's strings, as the web alone has them (lib/i18n/index.ts)
export const appsMessages = {
  appsDescription: {
    en: 'The till and the kitchen display for Android tablets. One app for every business: install it, then connect it to yours with the code below.',
    ar: 'الكاشير وشاشة المطبخ لأجهزة أندرويد اللوحية. تطبيق واحد لكل الأنشطة: ثبّته، ثم اربطه بنشاطك باستخدام الرمز أدناه.',
  },
  appsPosTitle: { en: 'ninja POS', ar: 'ninja POS' },
  appsPosAbout: {
    en: 'The till: the floor, tickets, payments and shifts, on a landscape tablet by the counter.',
    ar: 'الكاشير: الصالة والفواتير والدفع والورديات، على جهاز لوحي أفقي بجوار الكاونتر.',
  },
  appsKdsTitle: { en: 'ninja KDS', ar: 'ninja KDS' },
  appsKdsAbout: {
    en: 'The kitchen display: every order as it comes in, bumped when it is done.',
    ar: 'شاشة المطبخ: كل طلب فور وصوله، ويُزال عند الانتهاء منه.',
  },
  appsRiderTitle: { en: 'ninja Rider', ar: 'ninja Rider' },
  appsRiderAbout: {
    en: 'For your own riders, on their phones: each delivery given to them, the way to the door, and the cash to collect. They sign in with a Rider account from Staff.',
    ar: 'لمندوبي التوصيل لديك، على هواتفهم: كل توصيلة تُسند إليهم، والطريق إلى الباب، والكاش المطلوب تحصيله. يسجّلون الدخول بحساب مندوب من صفحة الموظفين.',
  },
  appsDownloadAndroid: { en: 'Download for Android', ar: 'تنزيل لأندرويد' },
  appsScanToDownload: {
    en: 'On the tablet, scan this with the camera to download the app.',
    ar: 'امسح هذا الرمز بكاميرا الجهاز اللوحي لتنزيل التطبيق مباشرةً.',
  },
  appsNotPublishedHere: { en: 'Downloads are not published in this environment', ar: 'التنزيل غير متاح في هذه البيئة' },
  appsOpenWeb: { en: 'Open the web version', ar: 'افتح نسخة الويب' },
  appsConnectTitle: { en: 'Connect a tablet', ar: 'اربط جهازًا لوحيًا' },
  appsConnectHint: {
    en: 'When the app first opens it asks which business it belongs to. Scan this code from the app, or type the address.',
    ar: 'عند فتح التطبيق أول مرة يسأل عن النشاط الذي يتبعه. امسح هذا الرمز من التطبيق، أو اكتب العنوان.',
  },
  appsIosHint: {
    en: 'iPhones and iPads use the web version, added to the home screen.',
    ar: 'يستخدم iPhone وiPad نسخة الويب، مضافةً إلى الشاشة الرئيسية.',
  },
  // The apps page: one app at a time
  appsStepInstall: { en: 'Install the app', ar: 'ثبّت التطبيق' },
  appsScanToConnect: { en: 'Open the app and scan this to connect it', ar: 'افتح التطبيق وامسح هذا الرمز لربطه' },
  appsConnectorShort: { en: 'Prints kitchen tickets from a Windows PC', ar: 'يطبع تذاكر المطبخ من كمبيوتر بويندوز' },
  appsConnectorInstall: { en: 'Install it on the PC next to the printer', ar: 'ثبّته على الكمبيوتر المجاور للطابعة' },
  appsConnectorPairStep: { en: "Pair it with the branch's kitchen", ar: 'اربطه بمطبخ الفرع' },
} satisfies Record<string, Message>
