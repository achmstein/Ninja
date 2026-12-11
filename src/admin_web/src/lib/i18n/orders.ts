import type { Message } from '../i18n.gen'

// The orders feature's strings, as the web alone has them (lib/i18n/index.ts)
export const ordersMessages = {
  // The till's confirm as an identity check
  guestFirstOrderHere: { en: 'First order here', ar: 'أول طلب هنا' },
  guestOrdersBefore: {
    plural: 'count',
    en: { '=1': '1 order here before', other: '{count} orders here before' },
    ar: {
      one: 'طلب واحد هنا من قبل',
      two: 'طلبان هنا من قبل',
      few: '{count} طلبات هنا من قبل',
      many: '{count} طلبًا هنا من قبل',
      other: '{count} طلب هنا من قبل',
    },
  },
  guestTurnedAway: { en: 'Turned away for today', ar: 'مرفوض حتى الغد' },

  // Orders
  orderConfirmed: { en: 'Order confirmed', ar: 'تم تأكيد الطلب' },
  failedToConfirmOrder: { en: 'Failed to confirm order', ar: 'تعذّر تأكيد الطلب' },
  orderCancelled: { en: 'Order cancelled', ar: 'تم إلغاء الطلب' },
  failedToCancelOrder: { en: 'Failed to cancel order', ar: 'تعذّر إلغاء الطلب' },

  // Orders extras
  orderHash: { en: 'Order #', ar: 'طلب #' },
  placed: { en: 'Placed', ar: 'تاريخ الطلب' },
  rating: { en: 'Rating', ar: 'التقييم' },

  // Order deletion (cancelled orders only — cleanup for duplicates)
  deletedList: { en: 'Deleted', ar: 'المحذوفة' },
  deletedListEmpty: { en: 'No deleted orders', ar: 'لا توجد طلبات محذوفة' },
  deleteOrderKept: {
    en: 'It moves to the Deleted list and can be restored from there.',
    ar: 'يُنقل إلى قائمة المحذوفة ويمكن استعادته منها.',
  },
  deleteForGood: { en: 'Delete for good', ar: 'حذف نهائي' },
  deleteOrderForGoodQuestion: { en: 'Delete this order for good?', ar: 'حذف هذا الطلب نهائيًا؟' },
  deleteOrdersForGoodQuestion: { en: 'Delete the selected orders for good?', ar: 'حذف الطلبات المحددة نهائيًا؟' },
  ordersRestored: {
    plural: 'count',
    en: { '=1': 'Order restored', other: '{count} orders restored' },
    ar: { '=1': 'تمت استعادة الطلب', other: 'تمت استعادة {count} طلبات' },
  },
  failedToRestoreOrders: { en: 'Could not restore', ar: 'تعذّرت الاستعادة' },
  ordersRemovedForGood: {
    plural: 'count',
    en: { '=1': 'Order deleted for good', other: '{count} orders deleted for good' },
    ar: { '=1': 'تم حذف الطلب نهائيًا', other: 'تم حذف {count} طلبات نهائيًا' },
  },
  bringBackOrder: { en: 'Bring back', ar: 'إرجاع الطلب' },
  bringBackOrderQuestion: { en: 'Bring this order back?', ar: 'إرجاع هذا الطلب؟' },
  bringBackOrderConsequence: {
    en: 'For an order cancelled by mistake. It goes back to waiting and the till is alerted again. The customer was already told it was cancelled.',
    ar: 'لطلب أُلغي بالخطأ. يعود إلى الانتظار ويُنبَّه الكاشير مرة أخرى. العميل أُبلغ بالإلغاء من قبل.',
  },
  orderBroughtBack: { en: 'Order is waiting again', ar: 'عاد الطلب إلى الانتظار' },
  failedToBringBackOrder: { en: 'Could not bring the order back', ar: 'تعذّر إرجاع الطلب' },
  deleteOrderQuestion: { en: 'Delete Order?', ar: 'حذف الطلب؟' },
  orderDeleted: { en: 'Order deleted', ar: 'تم حذف الطلب' },
  failedToDeleteOrder: {
    en: 'Could not delete the order. Only cancelled orders can be deleted.',
    ar: 'تعذّر حذف الطلب. يمكن حذف الطلبات الملغاة فقط.',
  },
  ordersEntity: { en: 'orders', ar: 'طلبات' },
  deleteOrdersQuestion: { en: 'Delete Selected Orders?', ar: 'حذف الطلبات المحددة؟' },
  ordersDeleted: {
    plural: 'count',
    en: { '=1': '1 order deleted', other: '{count} orders deleted' },
    ar: {
      one: 'تم حذف طلب واحد',
      two: 'تم حذف طلبين',
      few: 'تم حذف {count} طلبات',
      many: 'تم حذف {count} طلبًا',
      other: 'تم حذف {count} طلب',
    },
  },
  failedToDeleteOrders: {
    en: 'Could not delete some orders. Only cancelled orders can be deleted.',
    ar: 'تعذّر حذف بعض الطلبات. يمكن حذف الطلبات الملغاة فقط.',
  },
  // Phase 1: dashboard, orders, requests, tables, rooms
  sourceCustomer: { en: 'App', ar: 'التطبيق' },
  sourceGuest: { en: 'QR guest', ar: 'ضيف QR' },
  sourcePos: { en: 'Till', ar: 'الكاشير' },
  sourceTalabat: { en: 'Talabat', ar: 'طلبات' },
  sourceDelivery: { en: 'Delivery', ar: 'توصيل' },
  sourcePhoneDelivery: { en: 'Phone delivery', ar: 'توصيل هاتفي' },
  platformRiderAt: { en: 'Rider at {time}', ar: 'المندوب {time}' },
  platformCollect: { en: 'Customer collects', ar: 'يستلمها العميل' },
  platformOwnRider: { en: 'Our rider', ar: 'مندوبنا' },
  platformCollectCash: { en: 'Collect {amount}', ar: 'تحصيل {amount}' },
  platformCancelled: { en: 'Cancelled on Talabat', ar: 'أُلغي على طلبات' },
  platformRejectReason: { en: 'Why? Talabat tells the customer', ar: 'السبب؟ طلبات تُبلغ العميل' },
  rejectTooBusy: { en: 'Too busy', ar: 'مشغولون جدًا' },
  rejectItemUnavailable: { en: 'Item sold out', ar: 'صنف غير متوفر' },
  rejectClosed: { en: 'Closed', ar: 'مغلق' },
  rejectNoCourier: { en: 'No rider available', ar: 'لا يوجد مندوب' },
  rejectOutsideArea: { en: 'Outside delivery area', ar: 'خارج منطقة التوصيل' },
  rejectPrank: { en: 'Prank order', ar: 'طلب وهمي' },
  liveOrders: { en: 'Live orders', ar: 'الطلبات المباشرة' },
  filterByPlace: { en: 'Filter by place', ar: 'تصفية حسب المكان' },
  searchOrdersPlaceholder: { en: 'Order # or customer…', ar: 'رقم الطلب أو اسم العميل…' },
  selectRow: { en: 'Select row', ar: 'تحديد الصف' },
  deliveryBuildingShort: { en: 'Bldg', ar: 'عمارة' },
  deliveryFloorShort: { en: 'Floor', ar: 'دور' },
  deliveryApartmentShort: { en: 'Apt', ar: 'شقة' },
  boardLaneDelivery: { en: 'Delivery', ar: 'توصيل' },
  deliveryFailedLabel: { en: "Couldn't be delivered", ar: 'تعذّر التسليم' },
  deliveryReturnedLabel: { en: 'Back at the branch', ar: 'عاد إلى الفرع' },
  // Who rang a till order up, and the branch whose till it was when another made it
  orderTakenBy: { en: 'Taken by {name}', ar: 'أخذه {name}' },
  orderTakenByAt: { en: 'Taken by {name} at {branch}', ar: 'أخذه {name} في {branch}' },
  deliveryEtaAbout: { en: 'About {n} min', ar: 'نحو {n} دقيقة' },
  delayedCount: {
    plural: 'count',
    en: { other: '{count} delayed' },
    ar: {
      one: 'طلب واحد متأخر',
      two: 'طلبان متأخران',
      few: '{count} طلبات متأخرة',
      many: '{count} طلبًا متأخرًا',
      other: '{count} طلب متأخر',
    },
  },
} satisfies Record<string, Message>
