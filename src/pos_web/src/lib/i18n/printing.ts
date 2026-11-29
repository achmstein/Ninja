// The printing feature's strings, as the web alone has them (lib/i18n/index.ts)
export const printingMessages = {
  printingSettingsHint: {
    en: "Receipts print straight to this PC's printers through the print connector, with no print dialog, and the drawer opens for cash.",
    ar: 'تُطبع الإيصالات مباشرةً على طابعات هذا الجهاز عبر برنامج الطباعة، دون نافذة الطباعة، ويُفتح الدرج عند الدفع نقدًا.',
  },
  printConnectorFound: {
    en: 'Print connector on {name} · version {version}',
    ar: 'برنامج الطباعة على {name} · إصدار {version}',
  },
  printConnectorMissing: {
    en: 'No print connector answers on this PC, so receipts open the print dialog.',
    ar: 'لا يستجيب أي برنامج طباعة على هذا الجهاز، لذا تفتح الإيصالات نافذة الطباعة.',
  },
  printConnectorInstall: { en: 'Download the print connector', ar: 'تنزيل برنامج الطباعة' },
  printConnectorInstallHint: {
    en: "Install it on this PC and pair it from the branch's kitchen in admin.",
    ar: 'ثبّته على هذا الجهاز واربطه من إعدادات مطبخ الفرع في تطبيق الإدارة.',
  },
  printConnectorAllowHint: {
    en: 'The first time, Edge may ask to let this page reach devices on your network: press Allow.',
    ar: 'في المرة الأولى قد يسأل Edge عن السماح لهذه الصفحة بالوصول إلى الأجهزة على شبكتك: اضغط «سماح».',
  },
  printConnectorFailed: {
    en: "Couldn't print through the print connector, so the print dialog opens instead.",
    ar: 'تعذّرت الطباعة عبر برنامج الطباعة، لذا ستُفتح نافذة الطباعة بدلًا منها.',
  },
  receiptPrinter: { en: 'Receipt printer', ar: 'طابعة الإيصالات' },
  kitchenChitPrinter: { en: 'Kitchen chit printer (offline)', ar: 'طابعة المطبخ (دون اتصال)' },
  sameAsReceiptPrinter: { en: 'Same as the receipt printer', ar: 'طابعة الإيصالات نفسها' },
  noReceiptPrinter: { en: 'None: use the print dialog', ar: 'لا شيء: استخدم نافذة الطباعة' },
  openDrawerOnCash: { en: 'Open the drawer for cash', ar: 'افتح الدرج عند الدفع نقدًا' },
  testPrint: { en: 'Test print', ar: 'طباعة تجريبية' },
  testPrintBody: { en: 'If you can read this, receipts print here.', ar: 'إذا كنت تقرأ هذا، فالإيصالات ستُطبع هنا.' },
  testPrintSent: { en: 'Sent to the printer', ar: 'أُرسل إلى الطابعة' },
  openDrawer: { en: 'Open drawer', ar: 'افتح الدرج' },
}
