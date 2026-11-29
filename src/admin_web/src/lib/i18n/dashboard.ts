import type { Message } from '../i18n.gen'

// The dashboard feature's strings, as the web alone has them (lib/i18n/index.ts)
export const dashboardMessages = {
  fromSuggestions: { en: 'From suggestions', ar: 'من الاقتراحات' },
  suggestedLinesCount: {
    plural: 'count',
    en: { '=1': '1 item', other: '{count} items' },
    ar: { zero: '{count} أصناف', one: 'صنف واحد', two: 'صنفان', few: '{count} أصناف', other: '{count} صنف' },
  },
  topItemsTitle: { en: 'Top Items', ar: 'الأصناف الأكثر مبيعًا' },
  unitsLabel: { en: 'units', ar: 'وحدة' },
  noAnalyticsData: { en: 'No data for this range yet', ar: 'لا توجد بيانات لهذه الفترة بعد' },
  salesTitle: { en: 'Sales', ar: 'المبيعات' },
  salesThisPeriod: { en: 'This period', ar: 'هذه الفترة' },
  salesPreviousPeriod: { en: 'Period before', ar: 'الفترة السابقة' },
  vsPeriodBefore: { en: '{change} vs the period before', ar: '{change} عن الفترة السابقة' },
  trendNew: { en: 'New', ar: 'جديد' },
  vsSameTimeLastWeek: { en: 'Against the same time last week', ar: 'مقارنة بنفس الوقت الأسبوع الماضي' },
  ordersWaitingNone: { en: 'Nothing waiting', ar: 'لا شيء في الانتظار' },
  lowStockTitle: { en: 'Running low', ar: 'أصناف ناقصة' },
  netSalesByDay: { en: 'Net sales by business day', ar: 'صافي المبيعات حسب يوم العمل' },
  ordersWaitingLine: {
    plural: 'count',
    en: { one: '{count} order waiting', other: '{count} orders waiting' },
    ar: { one: 'طلب واحد ينتظر', two: 'طلبان ينتظران', few: '{count} طلبات تنتظر', other: '{count} طلبًا ينتظر' },
  },
  oldestAge: { en: 'oldest {age}', ar: 'أقدمها {age}' },
  requestsWaitingLine: {
    plural: 'count',
    en: { one: '{count} service request', other: '{count} service requests' },
    ar: { one: 'طلب خدمة واحد', two: 'طلبا خدمة', few: '{count} طلبات خدمة', other: '{count} طلب خدمة' },
  },
  lowStockLine: {
    plural: 'count',
    en: { one: '{count} item running low', other: '{count} items running low' },
    ar: { one: 'صنف واحد ناقص', two: 'صنفان ناقصان', few: '{count} أصناف ناقصة', other: '{count} صنفًا ناقصًا' },
  },
  tablesInUse: { en: 'Tables with orders', ar: 'طاولات عليها طلبات' },
  ofTotal: { en: '{count} of {total}', ar: '{count} من {total}' },
  todaysTill: { en: "Today's till", ar: 'كاشير اليوم' },
  monthMoney: { en: '{month} in money', ar: 'أموال {month}' },
  ofSales: { en: '{share} of sales', ar: '{share} من المبيعات' },
  marginOfSales: { en: 'Margin {share}', ar: 'هامش {share}' },
  viewAllOrdersCount: {
    plural: 'count',
    en: { '=1': 'View the order', other: 'View all {count} orders' },
    ar: { one: 'عرض الطلب', two: 'عرض الطلبين', other: 'عرض جميع الطلبات ({count})' },
  },
} satisfies Record<string, Message>
