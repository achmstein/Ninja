import type { Message } from '../i18n.gen'

// The strings more than one area uses, as the web alone has them (lib/i18n/index.ts)
export const sharedMessages = {
  // The tenant's brand (Administration → Brand)
  brandNav: { en: 'Brand', ar: 'الهوية' },
  // The owner's AI assistant (Administration → AI assistant): the business's MCP server in Claude or ChatGPT
  assistantNav: { en: 'Ninja assistant', ar: 'مساعد نينجا' },
  // The native apps (Administration → Apps)
  appsNav: { en: 'Apps', ar: 'التطبيقات' },
  appsAddressCopied: { en: 'Address copied', ar: 'تم نسخ العنوان' },
  copy: { en: 'Copy', ar: 'نسخ' },
  adminName: { en: 'Admin', ar: 'الإدارة' },
  notInPlan: { en: 'Not in your plan', ar: 'غير مشمول في باقتك' },
  featureOffDescription: {
    en: 'This module is not in your plan, or is switched off on the Brand page.',
    ar: 'هذه الوحدة غير مشمولة في باقتك، أو معطّلة من صفحة الهوية.',
  },
  defaultOption: { en: 'Default', ar: 'الافتراضي' },
  previewLive: { en: 'Live', ar: 'مباشر' },
  language: { en: 'Language', ar: 'اللغة' },
  theme: { en: 'Theme', ar: 'المظهر' },
  light: { en: 'Light', ar: 'فاتح' },
  dark: { en: 'Dark', ar: 'داكن' },
  nobodyAtTheTable: { en: 'Nobody at the table', ar: 'لا أحد على الطاولة' },
  nobodyAtTheTableQuestion: { en: 'Nobody at the table?', ar: 'لا أحد على الطاولة؟' },
  nobodyAtTheTableDesc: {
    en: "The order is cancelled and this phone can't order here until tomorrow.",
    ar: 'سيُلغى الطلب ولن يتمكن هذا الهاتف من الطلب هنا حتى الغد.',
  },
  // Reservation history
  reservationHistory: { en: 'Reservations', ar: 'الحجوزات' },
  minutesShort: { en: '{count} min', ar: '{count} د' },
  stats: { en: 'Stats', ar: 'إحصائيات' },
  result: { en: 'Result', ar: 'النتيجة' },
  owing: { en: 'Owing', ar: 'مستحق عليهم' },
  tab: { en: 'Tab', ar: 'الحساب' },
  searchCustomersPlaceholder: { en: 'Name or phone…', ar: 'الاسم أو رقم الهاتف…' },
  deleteItemTitle: { en: 'Delete this item?', ar: 'حذف هذا الصنف؟' },
  details: { en: 'Details', ar: 'التفاصيل' },
  stock: { en: 'Stock', ar: 'المخزون' },
  inventoryHistory: { en: 'History', ar: 'السجل' },
  firstName: { en: 'First name', ar: 'الاسم الأول' },
  lastName: { en: 'Last name', ar: 'اسم العائلة' },
  // Orders board (KDS-style aging)
  delayed: { en: 'Delayed', ar: 'متأخر' },
  menuItems: { en: 'Menu', ar: 'المنيو' },
  announcements: { en: 'Announcements', ar: 'الإعلانات' },

  // Page subtitles
  // Tables (seating customers order from - no sessions, no billing)
  tables: { en: 'Tables', ar: 'الطاولات' },
  printQrSheet: { en: 'Print QR sheet', ar: 'اطبع ورقة الرموز' },

  // Dashboard
  restore: { en: 'Restore', ar: 'استعادة' },
  restored: { en: 'Restored', ar: 'تمت الاستعادة' },
  failedToRestore: { en: 'Could not restore', ar: 'تعذّرت الاستعادة' },
  deletedList: { en: 'Deleted', ar: 'المحذوفة' },
  deletedListHint: {
    en: 'What you delete waits here until you remove it for good.',
    ar: 'ما تحذفه يبقى هنا إلى أن تحذفه نهائيًا.',
  },
  nothingDeleted: { en: 'Nothing deleted', ar: 'لا يوجد شيء محذوف' },
  deleteForGood: { en: 'Delete for good', ar: 'حذف نهائي' },
  deleteForGoodQuestion: { en: 'Delete "{name}" for good?', ar: 'حذف "{name}" نهائيًا؟' },
  deletedForGood: { en: 'Deleted for good', ar: 'تم الحذف نهائيًا' },
  deletedPromoCodes: { en: 'Deleted codes', ar: 'الأكواد المحذوفة' },
  deletedPromotions: { en: 'Deleted popups', ar: 'الإعلانات المحذوفة' },
  promoUsedTimes: {
    plural: 'count',
    en: { '=0': 'Never used', '=1': 'Used once', other: 'Used {count} times' },
    ar: { '=0': 'لم يُستخدم', '=1': 'استُخدم مرة واحدة', other: 'استُخدم {count} مرة' },
  },
  deletedItems: { en: 'Deleted items', ar: 'الأصناف المحذوفة' },
  bringBackPreviousPhoto: { en: 'Bring back previous photo', ar: 'استعادة الصورة السابقة' },
  previousPhotoBack: { en: 'Previous photo is back', ar: 'عادت الصورة السابقة' },
  undoLastScan: { en: 'Undo last scan', ar: 'التراجع عن آخر مسح' },
  undoLastScanQuestion: { en: 'Undo the last menu scan?', ar: 'التراجع عن آخر مسح للقائمة؟' },
  undoLastScanConsequence: {
    plural: 'count',
    en: {
      '=1': 'The 1 item it added moves to the Deleted list, where it can be restored. Categories it made go with it.',
      other:
        'The {count} items it added move to the Deleted list, where each can be restored. Categories it made go with them.',
    },
    ar: {
      '=1': 'الصنف الذي أضافه يُنقل إلى قائمة المحذوفة ويمكن استعادته منها، ومعه الأقسام التي أنشأها.',
      other: 'الأصناف الـ{count} التي أضافها تُنقل إلى قائمة المحذوفة ويمكن استعادة كل منها، ومعها الأقسام التي أنشأها.',
    },
  },
  scanUndone: {
    plural: 'count',
    en: { '=1': 'Scan undone: 1 item moved to Deleted', other: 'Scan undone: {count} items moved to Deleted' },
    ar: { '=1': 'تم التراجع: نُقل صنف واحد إلى المحذوفة', other: 'تم التراجع: نُقل {count} صنفًا إلى المحذوفة' },
  },
  failedToUndoScan: { en: 'Could not undo the scan', ar: 'تعذّر التراجع عن المسح' },
  bringBackPrevious: { en: 'Bring back previous', ar: 'استعادة السابق' },
  bringBackPreviousLook: { en: 'Bring back previous look', ar: 'استعادة الشكل السابق' },
  previousLookBack: { en: 'Previous look is back', ar: 'عاد الشكل السابق' },
  resetLookToDefault: { en: 'Reset look to default', ar: 'إعادة الشكل للوضع الافتراضي' },
  trackingUndone: { en: 'Tracking undone for {count} items', ar: 'تم التراجع عن تتبع {count} صنف' },
  trackingPartlyUndone: {
    en: 'Undone for {count} of {total}. The rest have stock history by now and were kept.',
    ar: 'تم التراجع عن {count} من {total}. الباقي له حركة مخزون الآن فتم الإبقاء عليه.',
  },
  editReservation: { en: 'Edit reservation', ar: 'تعديل الحجز' },
  editReservationHint: {
    en: 'Its place, time, party size, note or customer, until the party sits down.',
    ar: 'المكان أو الوقت أو عدد الأفراد أو الملاحظة أو العميل، إلى أن يجلس الحضور.',
  },
  reservationChanged: { en: 'Reservation changed', ar: 'تم تعديل الحجز' },
  failedToChangeReservation: { en: 'Could not change the reservation', ar: 'تعذر تعديل الحجز' },
  partySizeAtLeastOne: { en: 'A party has at least one person', ar: 'عدد الأفراد واحد على الأقل' },
  partySize: { en: 'Party size', ar: 'عدد الأفراد' },
  reservationTime: { en: 'Time', ar: 'الوقت' },
  changeCustomer: { en: 'Change', ar: 'تغيير' },
  removedStations: { en: 'Removed stations', ar: 'محطات محذوفة' },
  removedAreas: { en: 'Removed areas', ar: 'مناطق محذوفة' },
  priceHistory: { en: 'Price changes', ar: 'تغييرات السعر' },
  putItBack: { en: 'Put it back', ar: 'إرجاعه' },
  pricePutBack: { en: 'Price put back', ar: 'تم إرجاع السعر' },
  noOffer: { en: 'no offer', ar: 'بدون عرض' },
  keptInDeletedList: {
    en: 'It moves to the Deleted list and can be restored from there.',
    ar: 'يُنقل إلى قائمة المحذوفة ويمكن استعادته منها.',
  },
  undo: { en: 'Undo', ar: 'تراجع' },
  voidAction: { en: 'Void', ar: 'إلغاء القيد' },
  voidedLabel: { en: 'Voided', ar: 'ملغى' },
  adjustmentVoided: { en: 'Adjustment voided', ar: 'تم إلغاء التعديل' },
  voidAdjustmentQuestion: { en: 'Void this adjustment?', ar: 'إلغاء هذا التعديل؟' },
  voidAdjustmentConsequence: {
    en: 'It stays in the history, struck through. The balance, lifetime points and tier are as they were before it.',
    ar: 'يبقى في السجل مشطوبًا، ويعود الرصيد والنقاط الإجمالية والمستوى كما كانت قبله.',
  },
  voidedBecause: { en: 'Voided: {reason}', ar: 'ملغى: {reason}' },
  voidTabLineQuestion: { en: 'Void this line?', ar: 'إلغاء هذا القيد؟' },
  voidTabLineConsequence: {
    en: 'It stays on the tab for the back office, struck through, and the balance goes back to what it was without it. The customer no longer sees it.',
    ar: 'يبقى في الحساب للإدارة مشطوبًا ويعود الرصيد كما كان بدونه. لن يراه العميل بعد الآن.',
  },
  tabLineVoided: { en: 'Line voided', ar: 'تم إلغاء القيد' },
  failedToVoidTabLine: { en: 'Could not void the line', ar: 'تعذّر إلغاء القيد' },
  voidedByName: { en: 'Voided by {name}', ar: 'ألغاه {name}' },
  cannotBeUndone: { en: 'This action cannot be undone.', ar: 'لا يمكن التراجع عن هذا الإجراء.' },
  billedHoursFormat: {
    plural: 'hours',
    en: { other: '{hours}h' },
    ar: { one: 'ساعة', two: 'ساعتان', few: '{hours} ساعات', other: '{hours} ساعة' },
  },
  customerAdded: { en: 'Customer added', ar: 'تمت إضافة العميل' },
  allTime: { en: 'All time', ar: 'كل الأوقات' },
  last7Days: { en: 'Last 7 days', ar: 'آخر 7 أيام' },
  last30Days: { en: 'Last 30 days', ar: 'آخر 30 يومًا' },
  last90Days: { en: 'Last 90 days', ar: 'آخر 90 يومًا' },
  averageBill: { en: 'Average bill', ar: 'متوسط الفاتورة' },
  liveNav: { en: 'Live', ar: 'مباشر' },
  liveDescription: {
    en: 'What needs someone right now: orders to confirm and tables calling.',
    ar: 'ما يحتاج أحدًا الآن: طلبات للتأكيد وطاولات تنادي.',
  },
  waiterCalls: { en: 'Waiter calls', ar: 'نداءات الويتر' },
  accountsNav: { en: 'Suppliers & partners', ar: 'الموردون والشركاء' },
  offersTab: { en: 'Offers & codes', ar: 'العروض والأكواد' },
  // Promotions: the popup the customer app opens with, a picture designed from the owner's real photo
  promotionsTab: { en: 'Promotions', ar: 'الإعلانات' },
  studioNoImageModel: {
    en: 'Menu photos are not set up yet: the platform has no image model.',
    ar: 'صور الأصناف غير مفعّلة بعد: لا يوجد نموذج صور على المنصة.',
  },
  netSales: { en: 'Net sales', ar: 'صافي المبيعات' },
  discountsTotal: { en: 'Discounts', ar: 'الخصومات' },
  posTicketsCount: {
    plural: 'count',
    en: { '=1': '1 ticket', other: '{count} tickets' },
    ar: {
      zero: '{count} فاتورة',
      one: 'فاتورة واحدة',
      two: 'فاتورتان',
      few: '{count} فواتير',
      other: '{count} فاتورة',
    },
  },
  netSalesExVat: { en: 'Net sales ex VAT', ar: 'صافي المبيعات دون ضريبة القيمة المضافة' },
  goodsWasteShrinkage: { en: 'Goods, waste and shrinkage', ar: 'البضاعة والهدر وعجز المخزون' },
  findRegisteredCustomer: { en: 'Find registered customer', ar: 'ابحث عن عميل مسجّل' },
  notesOptional: { en: 'Notes (optional)', ar: 'ملاحظات (اختياري)' },
  start: { en: 'Start', ar: 'ابدأ' },

  // Menu extras
  category: { en: 'Category', ar: 'القسم' },

  // Menu component dialogs/sheets
  nameIsRequired: { en: 'A name is required', ar: 'الاسم مطلوب' },
  offerFrom: { en: 'From', ar: 'من' },
  offerTo: { en: 'To', ar: 'إلى' },
  quantity: { en: 'Quantity', ar: 'الكمية' },
  failedToUpdateAccount: { en: 'Failed to update account', ar: 'تعذّر تحديث الحساب' },
  roles: { en: 'Roles', ar: 'الأدوار' },
  development: { en: 'Development', ar: 'تطوير' },

  // Auth
  signInFailed: { en: "Sign-in didn't go through", ar: 'تعذّر تسجيل الدخول' },

  // Error pages
  goBack: { en: 'Go Back', ar: 'رجوع' },
  noResults: { en: 'No results.', ar: 'لا توجد نتائج.' },
  clearFilters: { en: 'Clear filters', ar: 'مسح عوامل التصفية' },
  view: { en: 'View', ar: 'عرض' },
  clearSelection: { en: 'Clear selection', ar: 'إلغاء التحديد' },
  type: { en: 'Type', ar: 'النوع' },
  recordPayment: { en: 'Record Payment', ar: 'تسجيل دفعة' },
  settled: { en: 'settled', ar: 'مسدَّد' },
  toastWarning: { en: 'Warning', ar: 'تحذير' },

  // Till back office (read-only views over Sales.API)
  navTill: { en: 'Till', ar: 'الكاشير' },
  net: { en: 'Net', ar: 'الصافي' },
  refundsTotal: { en: 'Refunds', ar: 'المرتجعات' },
  refundsCount: {
    plural: 'count',
    en: { '=1': '1 credit note', other: '{count} credit notes' },
    ar: { zero: '{count} إشعارات', one: 'إشعار واحد', two: 'إشعاران', few: '{count} إشعارات', other: '{count} إشعار' },
  },
  place: { en: 'Place', ar: 'المكان' },
  serviceChargeRate: { en: 'Service {rate}%', ar: 'خدمة {rate}%' },
  vatRate: { en: 'VAT {rate}%', ar: 'ضريبة {rate}%' },
  discount: { en: 'Discount', ar: 'الخصم' },
  expected: { en: 'Expected', ar: 'المتوقع' },
  counted: { en: 'Counted', ar: 'المعدود' },

  // Generic UI
  actions: { en: 'Actions', ar: 'إجراءات' },
  search: { en: 'Search', ar: 'بحث' },
  retry: { en: 'Retry', ar: 'إعادة المحاولة' },
  optional: { en: 'Optional', ar: 'اختياري' },
  somethingWentWrong: { en: 'Something went wrong!', ar: 'حدث خطأ ما!' },

  // Inventory: stock levels, items, recipes, purchases, counts, movements, transfers, reports
  inventoryStock: { en: 'Stock', ar: 'المخزون الحالي' },
  unit: { en: 'Unit', ar: 'الوحدة' },
  clear: { en: 'Clear', ar: 'مسح' },
  packSize: { en: 'Pack size', ar: 'حجم العبوة' },
  packName: { en: 'Pack name', ar: 'اسم العبوة' },
  packNameHint: { en: 'e.g. Box, Bag', ar: 'مثلًا: كرتونة، كيس' },
  showRetired: { en: 'Show retired', ar: 'عرض الموقوف' },
  // Recipes
  editRecipe: { en: 'Edit recipe', ar: 'تعديل الوصفة' },
  removeLine: { en: 'Remove line', ar: 'إزالة السطر' },
  pickStockItem: { en: 'Pick a stock item', ar: 'اختر صنف مخزون' },
  failedToTrack: { en: 'Failed to track item', ar: 'تعذّر تتبع الصنف' },
  // Stock unit codes stay as stored (pcs/g/ml/kg/l); only the label is localized
  stockItem: { en: 'Item', ar: 'الصنف' },
  // Inventory: usage report, transfers between branches, level rebuild
  inventoryReports: { en: 'Reports', ar: 'التقارير' },
  waste: { en: 'Waste', ar: 'الهالك' },
  unknownBranch: { en: 'Unknown branch', ar: 'فرع غير معروف' },
  moreActions: { en: 'More actions', ar: 'إجراءات أخرى' },
  reloadPage: { en: 'Reload', ar: 'إعادة التحميل' },
  // The owner's Talabat page
  talabatNav: { en: 'Talabat', ar: 'طلبات' },
  counter: { en: 'Counter', ar: 'الكاونتر' },
  keepOrder: { en: 'Keep order', ar: 'الإبقاء على الطلب' },
  cancelledOrderStaysCancelled: {
    en: 'A cancelled order cannot be brought back; the customer would have to order again.',
    ar: 'الطلب الملغى لا يمكن استرجاعه، وعلى العميل أن يطلب من جديد.',
  },
  notes: { en: 'Notes', ar: 'ملاحظات' },
  remove: { en: 'Remove', ar: 'إزالة' },
  selectAll: { en: 'Select all', ar: 'تحديد الكل' },
  source: { en: 'Source', ar: 'المصدر' },
  // Payroll
  navPayrollEmployees: { en: 'Employees', ar: 'الموظفون' },
  navPayrollAttendance: { en: 'Attendance', ar: 'الحضور' },
  navPayrollPayslips: { en: 'Payslips', ar: 'كشوف الرواتب' },
  staffAccounts: { en: 'Login accounts', ar: 'حسابات الدخول' },
  phone: { en: 'Phone', ar: 'الهاتف' },
  // A negative balance is money the person was given ahead of earning it
  owes: { en: 'Owes', ar: 'عليه' },
  ledgerEmpty: { en: 'Nothing on the account yet', ar: 'لا يوجد شيء على الحساب بعد' },
  addLedgerEntry: { en: 'Add line', ar: 'أضف سطرًا' },
  post: { en: 'Post', ar: 'سجّل' },
  ledgerEntryPosted: { en: 'Line posted', ar: 'تم تسجيل السطر' },
  draft: { en: 'Draft', ar: 'مسودة' },
  fromTill: { en: 'from the till', ar: 'من الدرج' },

  // Finance
  navFinanceExpenses: { en: 'Expenses', ar: 'المصروفات' },
  navFinancePartners: { en: 'Partners', ar: 'الشركاء' },
  account: { en: 'Account', ar: 'الحساب' },
  navFinanceProfit: { en: 'Profit & loss', ar: 'الأرباح والخسائر' },
  profitLabel: { en: 'Profit', ar: 'الربح' },
  labourCost: { en: 'Wages', ar: 'الأجور' },
  operatingExpenses: { en: 'Expenses', ar: 'المصروفات' },
  receiptTooLarge: {
    en: 'The file is over 5 MB; take a smaller photo',
    ar: 'حجم الملف أكبر من 5 ميجابايت؛ التقط صورة أصغر',
  },
  // Export
  exportCsv: { en: 'Export', ar: 'تصدير' },
  voided: { en: 'voided', ar: 'ملغى' },
  // AI assistant: the one button on the item form
  assistFillIn: { en: 'Fill in with Ninja', ar: 'أكمل بنينجا' },
  assistNothingMissing: { en: 'Nothing is missing', ar: 'لا يوجد شيء ناقص' },
  scanImageOnly: { en: 'Pick a photo (JPEG, PNG or WebP)', ar: 'اختر صورة (JPEG أو PNG أو WebP)' },
  includeLine: { en: 'Include this line', ar: 'تضمين هذا السطر' },
  creatingItems: { en: 'Creating {done} of {total}…', ar: 'جارٍ إنشاء {done} من {total}…' },
  always: { en: 'Always', ar: 'دائمًا' },
  nothing: { en: 'nothing', ar: 'لا شيء' },
  riderRole: { en: 'Rider', ar: 'مندوب توصيل' },
  deliveryFee: { en: 'Delivery fee', ar: 'رسوم التوصيل' },
  // Riders: who is working now, each one's deliveries, and every step of one
  ridersNav: { en: 'Riders', ar: 'المندوبون' },
  couriersNav: { en: 'Courier companies', ar: 'شركات التوصيل' },
  // Cost control: what a sale costs, what a receipt changed, what the period lost
  menuCost: { en: 'Menu cost', ar: 'تكلفة المنيو' },
  margin: { en: 'Margin', ar: 'الهامش' },
  foodCostPercent: { en: 'Food cost', ar: 'نسبة التكلفة' },
  howCostAddsUp: { en: 'How it adds up', ar: 'طريقة الاحتساب' },
  costIncomplete: {
    plural: 'count',
    en: { '=1': '1 ingredient not received yet', other: '{count} ingredients not received yet' },
    ar: {
      one: 'خامة واحدة لم تُستلم بعد',
      two: 'خامتان لم تُستلما بعد',
      few: '{count} خامات لم تُستلم بعد',
      many: '{count} خامة لم تُستلم بعد',
      other: '{count} خامة لم تُستلم بعد',
    },
  },
  // Counts said as people say them, one form per number (owner: plurals everywhere)
  pointsCount: {
    plural: 'count',
    en: { '=1': '1 point', other: '{points} points' },
    ar: { one: 'نقطة واحدة', two: 'نقطتان', few: '{points} نقاط', other: '{points} نقطة' },
  },
  linesCount: {
    plural: 'count',
    en: { '=1': '1 item', other: '{count} items' },
    ar: {
      zero: 'لا أصناف',
      one: 'صنف واحد',
      two: 'صنفان',
      few: '{count} أصناف',
      many: '{count} صنفًا',
      other: '{count} صنف',
    },
  },
} satisfies Record<string, Message>
