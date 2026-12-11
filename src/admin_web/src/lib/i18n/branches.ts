import type { Message } from '../i18n.gen'

// The branches feature's strings, as the web alone has them (lib/i18n/index.ts)
export const branchesMessages = {
  // Receipt pricing (Sales-owned: VAT and service charge per branch)
  receiptPricing: { en: 'Receipt pricing', ar: 'تسعير الإيصال' },
  vatRatePercent: { en: 'VAT %', ar: 'الضريبة %' },
  serviceChargePercent: { en: 'Service charge %', ar: 'الخدمة %' },
  cashierDiscountCap: { en: 'Cashier discount up to %', ar: 'الحد الأقصى لخصم الكاشير %' },
  pricesIncludeVat: { en: 'Prices include VAT', ar: 'الأسعار شاملة الضريبة' },
  pricingSaved: { en: 'Receipt pricing saved', ar: 'تم حفظ تسعير الإيصال' },
  failedToSavePricing: { en: 'Failed to save receipt pricing', ar: 'تعذّر حفظ تسعير الإيصال' },
  branchesDescription: {
    en: 'How each branch works: what customers can do from the QR menu, when its day starts, its receipts and its kitchen.',
    ar: 'كيف يعمل كل فرع: ما يفعله العملاء من منيو QR، ومتى يبدأ يومه، وإيصالاته ومطبخه.',
  },
  orderingEnabledHint: {
    en: 'Customers order from their table; orders wait for staff to confirm.',
    ar: 'يطلب العملاء من طاولتهم؛ وتنتظر الطلبات تأكيد الموظفين.',
  },
  takesOrdersToCollect: { en: 'Orders to collect from anywhere', ar: 'طلبات استلام من أي مكان' },
  takesOrdersToCollectHint: {
    en: 'Signed-in customers order ahead and collect at the counter. Off: orders are taken at the tables only, from their QR code. Delivery has its own switch.',
    ar: 'العملاء المسجلين يطلبوا مسبقًا ويستلموا من الكاشير. لو مقفول: الطلبات من على الترابيزات بس، من الكود بتاعها. التوصيل ليه مفتاح لوحده.',
  },
  reservationsEnabledHint: {
    en: 'Customers can hold or book a table or room from the menu.',
    ar: 'يمكن للعملاء حجز طاولة أو غرفة من المنيو.',
  },
  kitchenStationsHint: { en: 'Where each item is prepared, and its printer.', ar: 'أين يُحضَّر كل صنف وطابعته.' },

  // Branches
  addressEnglish: { en: 'Address (English)', ar: 'العنوان (بالإنجليزية)' },
  addressArabic: { en: 'Address (Arabic)', ar: 'العنوان (بالعربية)' },
  taxNumber: { en: 'Tax number', ar: 'الرقم الضريبي' },
  receiptFooter: { en: 'Receipt footer', ar: 'تذييل الإيصال' },
  branchLocation: { en: 'Location', ar: 'الموقع' },
  branchLocationHint: {
    en: "Paste the branch's Google Maps link (Share → Copy link) or its coordinates. Customers see the nearest branch and get directions to it.",
    ar: 'الصق رابط الفرع على خرائط Google (مشاركة ← نسخ الرابط) أو إحداثياته. يرى العملاء أقرب فرع ويحصلون على الاتجاهات إليه.',
  },
  branchLocationReplace: { en: 'Paste a new link to move it', ar: 'الصق رابطًا جديدًا لتغييره' },
  // The branch put on a map rather than pasted, its delivery area drawn round it
  branchPinOnMap: { en: 'Pin it on the map', ar: 'حدّده على الخريطة' },
  branchMovePinOnMap: { en: 'Move it on the map', ar: 'حرّكه على الخريطة' },
  branchMovePin: {
    en: "Move the map until the pin is on the branch's door.",
    ar: 'حرّك الخريطة حتى يقع الدبوس على باب الفرع.',
  },
  branchRadiusDrawn: { en: 'The circle is how far it delivers ({km} km).', ar: 'الدائرة هي مدى التوصيل ({km} كم).' },
  branchSearchAddress: { en: 'Search for the street or area', ar: 'ابحث عن الشارع أو المنطقة' },
  branchSearchFailed: {
    en: "Couldn't find that place. Move the map to the branch instead.",
    ar: 'تعذّر العثور على هذا المكان. حرّك الخريطة إلى الفرع بدلًا من ذلك.',
  },
  mapNotLoaded: { en: "The map didn't load.", ar: 'لم تُحمَّل الخريطة.' },
  mapRetry: { en: 'Try again', ar: 'حاول مرة أخرى' },
  onTheMap: { en: 'On the map', ar: 'على الخريطة' },
  // A branch's own delivery: its riders, one radius, one fee
  branchSectionDelivery: { en: 'Delivery', ar: 'التوصيل' },
  deliveryEnabled: { en: 'Delivers', ar: 'يوصّل' },
  deliveryEnabledHint: {
    en: 'Customers can order to their address within the delivery area; the till assigns a rider and the bill is paid in cash at the door.',
    ar: 'يمكن للعملاء الطلب إلى عناوينهم داخل منطقة التوصيل؛ يعيّن الكاشير مندوبًا وتُدفع الفاتورة كاش عند الاستلام.',
  },
  deliveryNeedsLocation: {
    en: "Set the branch's location and how far it delivers (a distance or an area on the map) first.",
    ar: 'حدّد أولًا موقع الفرع والمسافة التي يوصّل إليها (أو منطقة على الخريطة).',
  },
  deliverySettings: { en: 'Reach and fee', ar: 'النطاق والرسوم' },
  deliveryRadiusKm: { en: 'Delivers within (km)', ar: 'يوصّل حتى (كم)' },
  deliveryRadiusInvalid: { en: 'Between 0 and 100 km', ar: 'من 0 إلى 100 كم' },
  deliveryAmountInvalid: { en: 'A number, 0 or more', ar: 'رقم، صفر أو أكثر' },
  deliveryClearRadiusConfirm: {
    en: "Without a distance or an area on the map this branch stops delivering. Customers' delivery orders stop until you set one again.",
    ar: 'من دون مسافة أو منطقة على الخريطة يتوقف هذا الفرع عن التوصيل، وتتوقف طلبات التوصيل حتى تحدد إحداهما من جديد.',
  },
  deliveryStopDelivering: { en: 'Save and stop delivering', ar: 'احفظ وأوقف التوصيل' },
  deliveryRadiusHint: {
    en: "Straight-line distance from the branch's location on the map.",
    ar: 'المسافة المباشرة من موقع الفرع على الخريطة.',
  },
  // The delivery area drawn on the map instead of the circle: it wins over the distance where it is drawn
  deliveryRadiusNotUsed: { en: 'Not used while an area is drawn', ar: 'غير مستخدمة ما دامت هناك منطقة مرسومة' },
  deliveryRadiusUnusedHint: {
    en: 'An area is drawn on the map, so the area decides where it delivers; the distance stays for reference.',
    ar: 'توجد منطقة مرسومة على الخريطة، وهي التي تحدد نطاق التوصيل؛ وتبقى المسافة للمقارنة فقط.',
  },
  deliveryAreaTitle: { en: 'Area on the map', ar: 'المنطقة على الخريطة' },
  deliveryAreaShort: { en: 'Area on the map', ar: 'منطقة على الخريطة' },
  deliveryAreaNone: {
    en: 'None drawn: it delivers within the distance.',
    ar: 'لا توجد منطقة مرسومة: يوصّل الفرع في حدود المسافة.',
  },
  deliveryAreaDrawn: {
    en: 'Drawn with {n} corners: it decides where the branch delivers.',
    ar: 'مرسومة بـ {n} أركان: وهي التي تحدد نطاق توصيل الفرع.',
  },
  deliveryAreaDraw: { en: 'Draw the area on the map', ar: 'ارسم المنطقة على الخريطة' },
  deliveryAreaEdit: { en: 'Edit the area on the map', ar: 'عدّل المنطقة على الخريطة' },
  deliveryAreaRemove: { en: 'Remove the area', ar: 'أزل المنطقة' },
  deliveryAreaClear: { en: 'Clear', ar: 'امسح' },
  deliveryAreaDrawHint: {
    en: 'Tap round the streets the riders reach, corner by corner, and tap the first corner again to close it.',
    ar: 'اضغط حول الشوارع التي يصل إليها المندوبون، ركنًا ركنًا، ثم اضغط على الركن الأول مرة أخرى لإغلاقها.',
  },
  deliveryAreaEditHint: {
    en: 'Drag a corner to move it, or the dot between two to add one; right-click a corner to take it away.',
    ar: 'اسحب أي ركن لتحريكه، أو النقطة بين ركنين لإضافة ركن؛ والنقر بالزر الأيمن على الركن يحذفه.',
  },
  deliveryAreaRadiusFaint: {
    en: 'The dashed circle is the distance, for reference.',
    ar: 'الدائرة المتقطعة هي المسافة، للمقارنة فقط.',
  },
  deliveryAreaNeedsLocation: {
    en: 'Put the branch on the map first, from its edit, to draw its area.',
    ar: 'حدّد موقع الفرع على الخريطة أولًا من تعديل الفرع، لترسم منطقته.',
  },
  deliveryAreaTooFew: { en: 'Draw at least 3 corners, or clear it.', ar: 'ارسم 3 أركان على الأقل، أو امسحها.' },
  deliveryAreaTooMany: { en: 'The area can have up to 200 corners.', ar: 'يمكن أن تضم المنطقة حتى 200 ركن.' },
  deliveryAreaCrosses: {
    en: "The area's edges cross. Draw it round without crossing.",
    ar: 'حدود المنطقة متقاطعة. ارسمها دون تقاطع.',
  },
  deliveryAreaTooFar: { en: 'Keep the area within 50 km of the branch.', ar: 'اجعل المنطقة في حدود 50 كم من الفرع.' },
  deliveryMinimumOrder: { en: 'Minimum order', ar: 'الحد الأدنى للطلب' },
  deliveryWithinKm: { en: 'Within {km} km', ar: 'حتى {km} كم' },
  deliveryFree: { en: 'Free delivery', ar: 'توصيل مجاني' },
  deliveryMinimumShort: { en: 'Min. {amount}', ar: 'أدنى {amount}' },
  // A branch's named delivery areas: each its own fee, the branch's reach and fee everywhere else
  deliveryZones: { en: 'Areas', ar: 'مناطق التوصيل' },
  deliveryZonesTitle: { en: 'Delivery areas', ar: 'مناطق التوصيل' },
  deliveryZonesHint: {
    en: "Each area has its own fee; everywhere else the branch's own applies. Where two drawn areas overlap, the higher one wins.",
    ar: 'لكل منطقة رسومها، وفي غيرها تُطبَّق رسوم الفرع. وإذا تداخلت منطقتان مرسومتان فالأعلى في القائمة هي المعتمدة.',
  },
  deliveryZonesCount: {
    plural: 'count',
    en: { '=1': '1 area', other: '{count} areas' },
    ar: { one: 'منطقة واحدة', two: 'منطقتان', few: '{count} مناطق', many: '{count} منطقة', other: '{count} منطقة' },
  },
  deliveryZonesOnMap: { en: '{n} on the map', ar: '{n} على الخريطة' },
  deliveryZonesNone: { en: 'None yet', ar: 'لا توجد بعد' },
  deliveryZonesEmpty: {
    en: 'No areas yet. Add the neighbourhoods you deliver to, each with its own fee.',
    ar: 'لا توجد مناطق بعد. أضف الأحياء التي توصّل إليها، ولكل منها رسومها.',
  },
  deliveryZoneAdd: { en: 'Add an area', ar: 'أضف منطقة' },
  deliveryZoneNew: { en: 'New area', ar: 'منطقة جديدة' },
  deliveryZoneName: { en: 'Area name', ar: 'اسم المنطقة' },
  deliveryZoneMinutes: { en: 'Delivery time (min)', ar: 'مدة التوصيل (دقيقة)' },
  deliveryZoneMinimumAsBranch: { en: 'Same as the branch', ar: 'كما في الفرع' },
  deliveryZoneOn: { en: 'Delivering to {name}', ar: 'التوصيل إلى {name}' },
  deliveryZonePaused: { en: 'Paused', ar: 'متوقفة مؤقتًا' },
  deliveryZoneDraw: { en: 'Draw on the map', ar: 'ارسم على الخريطة' },
  deliveryZoneOnMapEdit: { en: 'On the map · Edit', ar: 'على الخريطة · تعديل' },
  deliveryZoneRemoveShape: { en: 'Remove from the map', ar: 'أزل من الخريطة' },
  deliveryZoneNotDrawn: {
    en: 'Not on the map: staff pick it by name.',
    ar: 'غير مرسومة على الخريطة: يختارها الموظف بالاسم.',
  },
  deliveryZoneRemove: { en: 'Remove area', ar: 'أزل المنطقة' },
  deliveryZoneRemoveConfirm: { en: 'Remove {name}?', ar: 'إزالة {name}؟' },
  deliveryZoneRemoveHint: {
    en: 'It goes when you save. Orders already placed keep its fee.',
    ar: 'تُزال عند الحفظ. والطلبات السابقة تحتفظ برسومها.',
  },
  deliveryZoneNameDuplicate: { en: 'Another area has this name', ar: 'توجد منطقة أخرى بهذا الاسم' },
  deliveryZoneNameTooLong: { en: 'Up to 80 characters', ar: '80 حرفًا على الأكثر' },
  deliveryZoneMinutesInvalid: { en: 'Between 5 and 240 minutes', ar: 'من 5 إلى 240 دقيقة' },
  deliveryZoneNeedsFix: { en: 'Needs a fix', ar: 'تحتاج إلى تصحيح' },
  deliveryZonesTooMany: { en: 'A branch can have up to 100 areas.', ar: 'يمكن أن يضم الفرع حتى 100 منطقة.' },
  deliveryZonesSaved: { en: 'Delivery areas saved', ar: 'تم حفظ مناطق التوصيل' },
  deliveryZonesSaveFailed: { en: 'Could not save the delivery areas', ar: 'تعذّر حفظ مناطق التوصيل' },
  branchAreaTooFarToMove: {
    en: "This branch delivers inside an area drawn on the map, and the new location is more than 50 km from it. Remove the area or draw it again in the branch's delivery settings, then save the new location.",
    ar: 'هذا الفرع يوصّل داخل منطقة مرسومة على الخريطة، والموقع الجديد يبعد عنها أكثر من 50 كم. أزل المنطقة أو ارسمها من جديد في إعدادات التوصيل للفرع، ثم احفظ الموقع الجديد.',
  },
  branchDeliveryNotSet: {
    en: 'This branch delivers, so it needs its location and how far it delivers. Turn delivery off first to take either away.',
    ar: 'هذا الفرع يوصّل، فيلزمه موقعه ومدى التوصيل. أوقف التوصيل أولًا لإزالة أيٍّ منهما.',
  },
  locationNotRead: {
    en: 'That link has no location. In Google Maps, open the branch, tap Share, then Copy link.',
    ar: 'هذا الرابط بلا موقع. افتح الفرع في خرائط Google، ثم مشاركة، ثم نسخ الرابط.',
  },
  // Branches: the list, one branch's sheet
  searchBranchesPlaceholder: { en: 'Search by name, area or phone', ar: 'ابحث بالاسم أو المنطقة أو الهاتف' },
  noBranchesYet: { en: 'No branches yet', ar: 'لا توجد فروع بعد' },
  noBranchesYetHint: { en: 'Add your first branch to start selling there.', ar: 'أضف أول فرع لتبدأ البيع فيه.' },
  branchTakingOrders: { en: 'Taking orders', ar: 'يستقبل الطلبات' },
  branchOrdersPaused: { en: 'QR orders off', ar: 'طلبات QR متوقفة' },
  branchDayStartsAt: { en: 'Day starts {time}', ar: 'اليوم يبدأ {time}' },
  branchStationsCount: {
    plural: 'count',
    en: { one: '{count} station', other: '{count} stations' },
    ar: { one: 'محطة واحدة', two: 'محطتان', few: '{count} محطات', other: '{count} محطة' },
  },
  branchNoStations: { en: 'None yet', ar: 'لا شيء بعد' },
  branchSectionOrdering: { en: 'Ordering', ar: 'الطلبات' },
  branchSectionKitchen: { en: 'Kitchen', ar: 'المطبخ' },
  branchSectionReceipts: { en: 'Receipts and pricing', ar: 'الإيصالات والتسعير' },
  activateBranch: { en: 'Activate', ar: 'تفعيل' },
  deactivateBranch: { en: 'Deactivate', ar: 'إيقاف' },
  deactivateBranchConfirm: { en: 'Deactivate {name}?', ar: 'إيقاف {name}؟' },
  deleteBranch: { en: 'Delete branch', ar: 'حذف الفرع' },
  deleteBranchQuestion: { en: 'Delete {name}?', ar: 'حذف {name}؟' },
  deleteBranchConsequence: {
    en: 'It has never opened a shift, so it has no sales. Its delivery areas go with it. This cannot be undone.',
    ar: 'لم يفتح أي وردية، فلا توجد له مبيعات. مناطق التوصيل الخاصة به تُحذف معه. لا يمكن التراجع.',
  },
  branchDeleted: { en: 'Branch deleted', ar: 'تم حذف الفرع' },
  branchHasStaff: {
    en: '{count} staff work only in this branch. Give them another branch on the staff page first.',
    ar: '{count} من الموظفين يعملون في هذا الفرع فقط. أعطهم فرعًا آخر من صفحة الموظفين أولًا.',
  },
  branchHasPlaces: {
    en: 'This branch has {count} tables or rooms. Move or delete them first.',
    ar: 'هذا الفرع به {count} من الطاولات أو الغرف. انقلها أو احذفها أولًا.',
  },
  deactivateBranchHint: { en: 'You can activate it again at any time.', ar: 'يمكنك تفعيله مرة أخرى في أي وقت.' },
  branchNotSet: { en: 'Not set', ar: 'غير محدد' },
  removeConnectorQuestion: { en: 'Remove {name}?', ar: 'إزالة {name}؟' },
  removeConnectorConsequence: {
    en: 'Its key stops working at once. To print from that PC again it has to be paired again.',
    ar: 'يتوقف مفتاحه فورًا. للطباعة من هذا الحاسوب مجددًا يجب ربطه من جديد.',
  },
  branchSaveQuestion: { en: 'Save these changes?', ar: 'حفظ هذه التغييرات؟' },
  branchSaveTurnsOff: {
    en: 'The branch is switched off: customers and staff no longer see it until it is switched on again.',
    ar: 'يُوقَف الفرع: لا يراه العملاء ولا الموظفون حتى يُعاد تشغيله.',
  },
  branchSaveMovesDayStart: {
    en: 'The day starts at a new hour: from now on, sales and reports are counted by the new day.',
    ar: 'يبدأ اليوم في ساعة جديدة: من الآن تُحسب المبيعات والتقارير على اليوم الجديد.',
  },
  branchSaveMayDropArea: {
    en: 'The branch moves: if the new spot is too far from the delivery area you drew, the area is removed and delivery stops until you draw a new one.',
    ar: 'ينتقل الفرع: إذا كان المكان الجديد بعيدًا عن منطقة التوصيل المرسومة، تُحذف المنطقة ويتوقف التوصيل حتى ترسم منطقة جديدة.',
  },
} satisfies Record<string, Message>
