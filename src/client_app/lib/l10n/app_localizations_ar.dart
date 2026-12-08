// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Arabic (`ar`).
class AppLocalizationsAr extends AppLocalizations {
  AppLocalizationsAr([String locale = 'ar']) : super(locale);

  @override
  String get done => 'تم';

  @override
  String get signIn => 'دخول';

  @override
  String get register => 'تسجيل';

  @override
  String get signOut => 'خروج';

  @override
  String get email => 'الايميل';

  @override
  String get password => 'الباسورد';

  @override
  String get confirmPassword => 'تأكيد الباسورد';

  @override
  String get name => 'الاسم';

  @override
  String get firstName => 'الاسم الأول';

  @override
  String get lastName => 'اسم العيلة';

  @override
  String get enterEmail => 'دخل الايميل';

  @override
  String get enterPassword => 'دخل الباسورد';

  @override
  String get createPassword => 'اعمل باسورد';

  @override
  String get confirmYourPassword => 'أكد الباسورد';

  @override
  String get yourDisplayName => 'اسمك';

  @override
  String get orContinueWith => 'أو سجل بـ';

  @override
  String get google => 'جوجل';

  @override
  String get apple => 'أبل';

  @override
  String get dontHaveAccount => 'معندكش حساب؟ ';

  @override
  String get alreadyHaveAccount => 'عندك حساب؟ ';

  @override
  String get createAccount => 'عمل حساب';

  @override
  String get guestUser => 'زائر';

  @override
  String get enterBothEmailAndPassword => 'دخل الايميل والباسورد.';

  @override
  String get invalidCredentials => 'الايميل أو الباسورد غلط. جرب تاني.';

  @override
  String anErrorOccurred(String error) {
    return 'حصل مشكلة: $error';
  }

  @override
  String get socialSignInFailed => 'الدخول فشل. جرب تاني.';

  @override
  String get fillAllFields => 'املا كل الخانات.';

  @override
  String get passwordsDontMatch => 'الباسورد مش متطابق.';

  @override
  String get passwordTooShort => 'الباسورد لازم يكون 6 حروف على الأقل.';

  @override
  String get registrationSuccessful => 'تم التسجيل! سجل دخولك.';

  @override
  String get registrationFailed =>
      'التسجيل فشل. الايميل ممكن يكون موجود قبل كده.';

  @override
  String get success => 'تمام';

  @override
  String get error => 'خطأ';

  @override
  String get cancel => 'الغاء';

  @override
  String get delete => 'مسح';

  @override
  String get clear => 'مسح';

  @override
  String get retry => 'جرب تاني';

  @override
  String get join => 'ادخل';

  @override
  String get close => 'قفل';

  @override
  String get menu => 'المنيو';

  @override
  String get rooms => 'احجز';

  @override
  String get yourRoom => 'اوضتك';

  @override
  String get yourTable => 'ترابيزتك';

  @override
  String get yourStation => 'لعبتك';

  @override
  String optionRateFormat(String option, String rate) {
    return '$option $rate';
  }

  @override
  String get perHourShort => '/ساعة';

  @override
  String get startTimeNow => 'ابدأ الوقت دلوقتي';

  @override
  String get timeStartsOnConfirm => 'الوقت هيبدأ أول ما الحجز يتأكد';

  @override
  String switchToOption(String option) {
    return 'حوّل $option';
  }

  @override
  String get switchRequestSent => 'اتبعت طلب التحويل';

  @override
  String get orderHere => 'اطلب هنا';

  @override
  String get profile => 'البروفايل';

  @override
  String get youTab => 'أنت';

  @override
  String get cart => 'السلة';

  @override
  String get settings => 'الاعدادات';

  @override
  String get searchMenu => 'دور في المنيو...';

  @override
  String get noItemsFound => 'مفيش أصناف بالاسم ده';

  @override
  String get noItemsAvailable => 'مفيش حاجات متاحة';

  @override
  String failedToLoadMenu(String error) {
    return 'المنيو مش بيحمل: $error';
  }

  @override
  String get viewCart => 'شوف السلة';

  @override
  String get addToCart => 'أضف للسلة';

  @override
  String get yourCartIsEmpty => 'السلة فاضية';

  @override
  String get orderNoteOptional => 'ملاحظة (اختياري)';

  @override
  String get anySpecialRequests => 'أي طلبات خاصة';

  @override
  String get useLoyaltyPoints => 'استخدم النقط';

  @override
  String get pts => 'نقطة';

  @override
  String get subtotal => 'المجموع';

  @override
  String get pointsDiscount => 'خصم النقط';

  @override
  String get promoCode => 'كود خصم';

  @override
  String get apply => 'تطبيق';

  @override
  String get removePromo => 'شيل الكود';

  @override
  String get promoDiscount => 'خصم الكود';

  @override
  String get promoNotFound => 'الكود مش موجود';

  @override
  String get promoNotValidNow => 'الكود مش شغال دلوقتي';

  @override
  String get promoUsedUp => 'الكود خلص';

  @override
  String get promoAlreadyUsed => 'استخدمت الكود ده قبل كده';

  @override
  String get promoBelowMinimum => 'الطلب أقل من الحد الأدنى للكود';

  @override
  String get total => 'الإجمالي';

  @override
  String get placeOrder => 'أكد الطلب';

  @override
  String get clearCart => 'فضي السلة';

  @override
  String get orderPlacedSuccessfully => 'استلمنا طلبك!';

  @override
  String get failedToPlaceOrder => 'الطلب مش بيتأكد';

  @override
  String noteWithText(String notes) {
    return '$notes';
  }

  @override
  String get yourRating => 'تقييمك: ';

  @override
  String get rateThisOrder => 'قيّم الطلب ده';

  @override
  String get failedToLoadDetails => 'التفاصيل مش بتحمل';

  @override
  String get joinedSession => 'دخلت الاوضة!';

  @override
  String get failedToLoadRooms => 'الاوض مش بتحمل';

  @override
  String get callWaiter => 'الويتر';

  @override
  String get controller => 'دراع';

  @override
  String get getBill => 'الشيك';

  @override
  String get waiterNotified => 'الويتر عرف';

  @override
  String get controllerRequestSent => 'طلب الدراع اتبعت';

  @override
  String get billRequestSent => 'طلب الشيك اتبعت';

  @override
  String get reserved => 'محجوزة';

  @override
  String get cancelReservation => 'الغي الحجز';

  @override
  String get cancelReservationQuestion => 'تلغي الحجز؟';

  @override
  String get reservationCancelled => 'الحجز اتلغى';

  @override
  String get failedToCancelReservation => 'الحجز مش بيتلغي';

  @override
  String get allRoomsBusy => 'كل الاوض مشغولة دلوقتي';

  @override
  String get unsubscribedFromNotifications => 'الاشعارات اتلغت';

  @override
  String get youWillBeNotified => 'هنبلغك!';

  @override
  String get failedToSubscribe => 'الاشتراك فشل';

  @override
  String get fifteenMinutesToArrive => 'عندك 10 دقايق توصل';

  @override
  String reserveRoomName(String roomName) {
    return 'احجز $roomName';
  }

  @override
  String get reserveNow => 'احجز دلوقتي';

  @override
  String get roomReservedSuccess => 'الحجز تم! عندك 10 دقايق توصل.';

  @override
  String get roomReservedSuccessQr => 'تم الحجز!';

  @override
  String get failedToReserveRoom => 'الحجز فشل';

  @override
  String get available => 'متاحة';

  @override
  String get occupied => 'مشغولة';

  @override
  String get maintenance => 'صيانة';

  @override
  String get statusReserved => 'محجوزة';

  @override
  String get statusActive => 'شغال';

  @override
  String get statusCompleted => 'انتهى';

  @override
  String get statusCancelled => 'ملغي';

  @override
  String hourlyRateFormat(String rate) {
    return '$rate/ساعة';
  }

  @override
  String get sessions => 'الحجوزات';

  @override
  String get previousSessions => 'حجوزاتي السابقة';

  @override
  String get favorites => 'المفضلة';

  @override
  String get about => 'عن التطبيق';

  @override
  String get poweredBy => 'بيشتغل على';

  @override
  String version(String version) {
    return 'الاصدار $version';
  }

  @override
  String get notifications => 'الاشعارات';

  @override
  String get orderStatusUpdates => 'تحديثات الطلب';

  @override
  String get promotionsAndOffers => 'العروض';

  @override
  String get appearance => 'الشكل';

  @override
  String get theme => 'الثيم';

  @override
  String get account => 'الحساب';

  @override
  String get changePassword => 'غير الباسورد';

  @override
  String get deleteAccount => 'امسح الحساب';

  @override
  String get accountDeletedSuccessfully => 'الحساب اتمسح';

  @override
  String get failedToDeleteAccount => 'الحساب مش بيتمسح';

  @override
  String get light => 'فاتح';

  @override
  String get dark => 'غامق';

  @override
  String get systemDefault => 'تلقائي';

  @override
  String get language => 'اللغة';

  @override
  String get english => 'English';

  @override
  String get arabic => 'عربي';

  @override
  String priceAdjustmentPlus(String price) {
    return '(+$price)';
  }

  @override
  String priceAdjustmentMinus(String price) {
    return '(-$price)';
  }

  @override
  String basePrice(String price) {
    return 'السعر: $price';
  }

  @override
  String get specialInstructions => 'ملاحظات';

  @override
  String get anySpecialRequestsOptional => 'أي طلبات خاصة؟';

  @override
  String get required => 'مطلوب';

  @override
  String get outOfStock => 'خلص';

  @override
  String get loyaltyRewards => 'مكافآت الولاء';

  @override
  String get recentActivity => 'النشاط الأخير';

  @override
  String get noLoyaltyAccountYet => 'معندكش حساب ولاء لسه';

  @override
  String get noTransactionsYet => 'مفيش معاملات لسه';

  @override
  String get charge => 'رسوم';

  @override
  String get payment => 'دفع';

  @override
  String posReceipt(int number) {
    return 'إيصال كاشير #‏$number';
  }

  @override
  String posCreditNote(int number) {
    return 'مرتجع كاشير #‏$number';
  }

  @override
  String posTabPayment(int number) {
    return 'سداد حساب #‏$number';
  }

  @override
  String byPerson(String name) {
    return 'بواسطة $name';
  }

  @override
  String get today => 'النهاردة';

  @override
  String get yesterday => 'إمبارح';

  @override
  String daysAgo(int days) {
    return 'من $days يوم';
  }

  @override
  String get amountDue => 'فلوس عليك';

  @override
  String get creditBalance => 'فلوس ليك';

  @override
  String get transactions => 'المعاملات';

  @override
  String get failedToLoadTransactions => 'المعاملات مش بتحمل';

  @override
  String failedToLoadFavorites(String error) {
    return 'المفضلة مش بتحمل: $error';
  }

  @override
  String get browseMenu => 'تصفح المنيو';

  @override
  String get joinOurLoyaltyProgram => 'اشترك في برنامج الولاء';

  @override
  String get joinNow => 'اشترك دلوقتي';

  @override
  String get viewHistory => 'شوف السجل';

  @override
  String lifetimePoints(String points) {
    return '$points إجمالي';
  }

  @override
  String pointsToNextTier(String points, String tier) {
    return '$points نقطة لـ $tier';
  }

  @override
  String get rateYourOrder => 'قيّم طلبك';

  @override
  String get yourReviewOptional => 'رأيك (اختياري)';

  @override
  String get shareYourExperience => 'شاركنا تجربتك...';

  @override
  String get submitRating => 'أرسل التقييم';

  @override
  String get ratingPoor => 'سيء';

  @override
  String get ratingFair => 'مقبول';

  @override
  String get ratingGood => 'جيد';

  @override
  String get ratingVeryGood => 'جيد جداً';

  @override
  String get ratingExcellent => 'ممتاز';

  @override
  String get newPassword => 'الباسورد الجديد';

  @override
  String get enterNewPassword => 'دخل الباسورد الجديد';

  @override
  String get passwordMustBe8Chars => 'الباسورد لازم يكون 8 حروف على الأقل';

  @override
  String get pleaseConfirmPassword => 'أكد الباسورد';

  @override
  String get passwordChangedSuccessfully => 'الباسورد اتغير';

  @override
  String get failedToChangePassword => 'الباسورد مش بيتغير. جرب تاني.';

  @override
  String get tierBronze => 'برونزي';

  @override
  String get tierSilver => 'فضي';

  @override
  String get tierGold => 'ذهبي';

  @override
  String get tierPlatinum => 'بلاتيني';

  @override
  String get noFavoritesYet => 'مفيش مفضلة لسه';

  @override
  String get createStrongPassword => 'اعمل باسورد قوي';

  @override
  String get failedToLoadSessions => 'الجلسات مش بتحمل';

  @override
  String get noSessionsYet => 'مفيش حجوزات لسه';

  @override
  String durationLabel(String duration) {
    return '$duration';
  }

  @override
  String get phoneNumber => 'رقم الموبايل';

  @override
  String get enterPhoneNumber => 'دخل رقم الموبايل';

  @override
  String get transactionTypePurchase => 'شراء';

  @override
  String get transactionTypeBonus => 'مكافأة';

  @override
  String get transactionTypeReferral => 'إحالة';

  @override
  String get transactionTypePromotion => 'عرض';

  @override
  String get transactionTypeRedemption => 'استبدال';

  @override
  String get transactionTypeAdjustment => 'تعديل';

  @override
  String pointsEarnedFromOrder(String orderId) {
    return 'نقط مكتسبة من طلب #‏$orderId';
  }

  @override
  String pointsRedeemedForOrder(String orderId) {
    return 'نقط مستخدمة في طلب #‏$orderId';
  }

  @override
  String get customizable => 'قابل للتخصيص';

  @override
  String get failedToJoinSession => 'الدخول للاوضه فشل';

  @override
  String memberCountFormat(int count) {
    return '$count أعضاء';
  }

  @override
  String get pleaseWaitBeforeRequest => 'استنى شوية قبل ما تطلب تاني';

  @override
  String get failedToSendRequest => 'الطلب مش بيتبعت';

  @override
  String get switchToMulti => 'مالتي';

  @override
  String get switchToMultiRequestSent => 'طلب المالتي اتبعت';

  @override
  String get switchToSingle => 'سنجل';

  @override
  String get switchToSingleRequestSent => 'طلب السنجل اتبعت';

  @override
  String get leaveSession => 'اخرج من الاوضة';

  @override
  String get yesLeave => 'أيوه، اخرج';

  @override
  String get leftSession => 'خرجت من الاوضة';

  @override
  String get failedToLeaveSession => 'مقدرناش نخرجك من الاوضة';

  @override
  String get updateProfile => 'تعديل الملف الشخصي';

  @override
  String get profileUpdatedSuccessfully => 'تم تحديث البيانات بنجاح';

  @override
  String get failedToUpdateProfile => 'مقدرناش نحدث البيانات. جرب تاني.';

  @override
  String get callUs => 'كلمنا';

  @override
  String get mostPopular => 'الأكثر طلباً';

  @override
  String get yourUsuals => 'على مزاجك';

  @override
  String get fastOrder => 'طلب سريع';

  @override
  String get fastOrderPlaced => 'تم الطلب!';

  @override
  String orderItemQuestion(String item) {
    return 'تطلب $item؟';
  }

  @override
  String get confirm => 'تأكيد';

  @override
  String get offer => 'عرض';

  @override
  String get specialOffers => 'عروض مميزة';

  @override
  String get playerModeSingle => 'سنجل';

  @override
  String get playerModeMulti => 'مالتي';

  @override
  String get selectBranch => 'اختار الفرع';

  @override
  String get cannotSwitchBranchDuringSession =>
      'مينفعش تغيّر الفرع وانت في اوضة';

  @override
  String get scanToJoin => 'سكان QR';

  @override
  String get alreadyInSession => 'انت في الاوضه دي اصلا';

  @override
  String get reserveThisRoom => 'احجزها';

  @override
  String get invalidQrCode => 'كود مش صحيح';

  @override
  String get roomNotAvailable => 'الاوضة مش متاحة';

  @override
  String youAreAtTable(String tableName) {
    return 'انت على $tableName';
  }

  @override
  String get tableUnavailable => 'الترابيزة دي مش متاحة';

  @override
  String get pointCameraAtRoomOrTableQr =>
      'وجه الكاميرا على كود الاوضة أو الترابيزة';

  @override
  String get invalidPhone => 'دخل رقم موبايل صحيح.';

  @override
  String get completeYourInfo => 'كمّل بياناتك';

  @override
  String get orderingUnavailable => 'الطلبات مش متاحة دلوقتي';

  @override
  String get reservationsUnavailable => 'الحجوزات مش متاحة دلوقتي';

  @override
  String get orderingPausedTitle => 'مش بناخد طلبات دلوقتي';

  @override
  String get reservationsPausedTitle => 'مش بناخد حجوزات دلوقتي';

  @override
  String get bookSignInTitle => 'سجّل دخول عشان تحجز';

  @override
  String get bookSignInBody =>
      'حساب مجاني بيحجزلك مكان ويحفظ حجوزاتك كلها مع بعض.';

  @override
  String get bookSignInAction => 'سجّل دخول أو اعمل حساب';

  @override
  String get todaysSessions => 'حجوزات النهارده';

  @override
  String get noSessionsToday => 'مفيش حجوزات النهارده';

  @override
  String hoursShort(num count) {
    return '$countس';
  }

  @override
  String minutesShort(int count) {
    return '$countد';
  }

  @override
  String secondsShort(int count) {
    return '$countث';
  }

  @override
  String get leaveRoomQuestion => 'تسيب الأوضة؟';

  @override
  String get clearCartQuestion => 'تفضّي السلة؟';

  @override
  String get deleteAccountQuestion => 'تحذف الحساب؟';

  @override
  String get signOutQuestion => 'تسجل خروج؟';

  @override
  String get cannotBeUndone => 'مفيش رجوع.';

  @override
  String get paid => 'مدفوع';

  @override
  String get unpaid => 'غير مدفوع';

  @override
  String get onYourTab => 'على حسابك';

  @override
  String get back => 'رجوع';

  @override
  String get refunded => 'مرتجع';

  @override
  String get paidAtTill => 'مدفوع عند الكاشير';

  @override
  String get leftToPay => 'المتبقي';

  @override
  String get voided => 'ملغي';

  @override
  String receiptShort(int number) {
    return '#‏$number';
  }

  @override
  String get receipt => 'الإيصال';

  @override
  String receiptNumber(int number) {
    return 'إيصال #‏$number';
  }

  @override
  String receiptFor(String name) {
    return 'لـ $name';
  }

  @override
  String get receiptShared => 'مشترك';

  @override
  String get receiptUnavailable => 'الإيصال مش متاح';

  @override
  String serviceCharge(String rate) {
    return 'خدمة $rate%';
  }

  @override
  String vat(String rate) {
    return 'ضريبة $rate%';
  }

  @override
  String vatIncluded(String rate) {
    return 'شامل ضريبة $rate%';
  }

  @override
  String get discount => 'الخصم';

  @override
  String get cash => 'كاش';

  @override
  String get card => 'بطاقة';

  @override
  String get instapay => 'إنستاباي';

  @override
  String creditNote(int number) {
    return 'إشعار استرجاع #‏$number';
  }

  @override
  String get changeDue => 'الباقي';

  @override
  String taxNumber(String number) {
    return 'الرقم الضريبي $number';
  }

  @override
  String get receiptThanks => 'شكراً لحضرتك!';

  @override
  String get receiptDate => 'التاريخ';

  @override
  String get bills => 'الحساب';

  @override
  String get earlier => 'قبل كده';

  @override
  String get noBillsYet => 'مفيش حسابات لسه';

  @override
  String get failedToLoadBills => 'الحساب مش بيحمل';

  @override
  String get nothingOnYouToday => 'مفيش حاجة عليك النهاردة';

  @override
  String get waitingToBeConfirmed => 'مستني التأكيد';

  @override
  String timeSoFar(String place) {
    return 'وقت $place لحد دلوقتي';
  }

  @override
  String get atTheCounter => 'من الكاشير';

  @override
  String get yourRounds => 'طلباتك';

  @override
  String get billTotal => 'إجمالي الحساب';

  @override
  String billOfCount(int index, int count) {
    return 'حساب $index من $count';
  }

  @override
  String get billPrev => 'الحساب اللي قبله';

  @override
  String get billNext => 'الحساب اللي بعده';

  @override
  String get paidSeveralWays => 'اتدفع بأكتر من طريقة';

  @override
  String get howWasIt => 'عجبك؟';

  @override
  String get ratedThanks => 'شكراً على تقييمك!';

  @override
  String haveBusinessCode(String name) {
    return 'معاك كود من $name؟';
  }

  @override
  String claimTitle(String name) {
    return 'حسابك في $name';
  }

  @override
  String claimIntro(String name) {
    return '$name ضافك من الكاشير. حط إيميل وباسورد عشان تدخل وتشوف نقاطك وطلباتك.';
  }

  @override
  String get claimSubmit => 'اعمل حسابي';

  @override
  String get claimDone => 'حسابك جاهز';

  @override
  String get shareLocationTitle => 'ابعت موقعك';

  @override
  String shareLocationAsk(String name) {
    return 'ساعد مندوب $name يوصل لباب بيتك';
  }

  @override
  String get shareLocationWhy =>
      'دوس على الزرار واسمح بالموقع. هيتستخدم للتوصيل ده بس.';

  @override
  String get shareLocationButton => 'ابعت موقعي';

  @override
  String get shareLocationFinding => 'بندوّر على موقعك…';

  @override
  String get shareLocationDone => 'وصل، شكرًا!';

  @override
  String shareLocationDoneHint(String name) {
    return '$name وصله موقعك. تقدر تقفل الصفحة دي.';
  }

  @override
  String get shareLocationDenied =>
      'الموقع مقفول للصفحة دي. اسمح بيه من إعدادات المتصفح وجرّب تاني.';

  @override
  String get shareLocationUnavailable =>
      'موبايلك معرفش يحدد مكانك. شغّل الموقع وجرّب تاني.';

  @override
  String get shareLocationFailed => 'محصلش. جرّب تاني.';

  @override
  String shareLocationExpired(String name) {
    return 'اللينك ده خلص. اطلب من $name يبعت لينك جديد.';
  }

  @override
  String claimExpired(String name) {
    return 'اللينك ده خلص. اطلب لينك جديد من $name.';
  }

  @override
  String get claimUsed => 'اللينك ده اتستخدم قبل كده. سجّل دخول بدل كده.';

  @override
  String get claimInvalid => 'اللينك ده مش صحيح.';

  @override
  String get claimEmailTaken => 'الإيميل ده عليه حساب بالفعل';

  @override
  String claimIntroChoose(String name) {
    return '$name ضافك من الكاشير. اختار هتدخل ازاي عشان تشوف نقاطك وطلباتك.';
  }

  @override
  String get claimOrEmail => 'أو استخدم إيميل';

  @override
  String get claimSocialTaken =>
      'الحساب ده متسجل عندنا بالفعل. جرب حساب تاني أو استخدم إيميل.';

  @override
  String claimScanOrPaste(String name) {
    return 'صوّر الكود اللي من $name أو الزق اللينك';
  }

  @override
  String get claimScan => 'صوّر الكود';

  @override
  String get claimPointCamera => 'وجّه الكاميرا على الكود';

  @override
  String get claimPasteLabel => 'اللينك أو الكود';

  @override
  String claimPasteHint(String name) {
    return 'الزق اللي $name بعتهولك';
  }

  @override
  String get claimContinue => 'كمّل';

  @override
  String get claimTryAnother => 'استخدم كود تاني';

  @override
  String get claimBadEmail => 'اكتب إيميل صحيح';

  @override
  String get claimPasswordTooShort => 'الباسورد لازم يكون ٨ حروف على الأقل.';

  @override
  String get claimTooMany => 'محاولات كتير. استنى دقيقة وجرب تاني.';

  @override
  String get claimFailed => 'معرفناش نعمل حسابك. جرب تاني.';

  @override
  String get payTheBill => 'ادفع الشيك';

  @override
  String get payPaidSoFar => 'اندفع لحد دلوقتي';

  @override
  String get payRemaining => 'الباقي';

  @override
  String get payFully => 'ادفع الكل';

  @override
  String get paySplitBill => 'قسّم الشيك';

  @override
  String get payHowToSplit => 'عايز تقسم إزاي؟';

  @override
  String get payForYourItems => 'ادفع حاجتك بس';

  @override
  String get payDivideEqually => 'قسّم بالتساوي';

  @override
  String get payCustomAmount => 'مبلغ تختاره';

  @override
  String get payPickItems => 'اختار الحاجات اللي هتدفعها';

  @override
  String get payItemTaken => 'اندفع';

  @override
  String get paySplitBetween => 'مقسوم على';

  @override
  String get payYouPayFor => 'هتدفع عن';

  @override
  String payPeople(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count شخص',
      few: '$count أشخاص',
      two: 'شخصين',
      one: 'شخص واحد',
    );
    return '$_temp0';
  }

  @override
  String get payAmountHint => 'المبلغ';

  @override
  String payUpTo(String amount) {
    return 'لحد $amount';
  }

  @override
  String payMoreThanLeft(String amount) {
    return 'ده أكتر من الباقي ($amount)';
  }

  @override
  String get payYourShare => 'نصيبك';

  @override
  String get payOnlineFee => 'رسوم الدفع أونلاين';

  @override
  String get payYouPay => 'هتدفع';

  @override
  String payConfirm(String amount) {
    return 'ادفع $amount';
  }

  @override
  String get paySecureNote => 'هتدفع في صفحة دفع آمنة';

  @override
  String get payShares => 'المدفوعات';

  @override
  String get payYou => 'إنت';

  @override
  String get payGuest => 'زائر';

  @override
  String get payPaying => 'بيدفع…';

  @override
  String get payWaiting => 'مستنيين دفعك…';

  @override
  String get payWaitingHint =>
      'كمّل الدفع في الصفحة اللي اتفتحت. الشاشة دي هتتحدث لوحدها.';

  @override
  String get payOpenAgain => 'افتح صفحة الدفع';

  @override
  String get payPaidTitle => 'اندفع، شكرًا!';

  @override
  String payCharged(String amount) {
    return 'اتخصم $amount';
  }

  @override
  String get payBillClosed => 'الشيك اندفع كله.';

  @override
  String get payFailed => 'الدفع منجحش';

  @override
  String get payExpired => 'وقت الدفع خلص';

  @override
  String get payRefunded => 'الفلوس دي رجعت';

  @override
  String get payStillConfirming => 'لسه بنأكد دفعك';

  @override
  String get payStillConfirmingHint =>
      'ممكن تاخد دقيقة. الشيك هيتحدث أول ما توصل.';

  @override
  String get payCheckAgain => 'شوف تاني';

  @override
  String get payTryAgain => 'جرب تاني';

  @override
  String get payCouldNotOpen => 'معرفناش نفتح صفحة الدفع';

  @override
  String get payCancelShare => 'إلغاء';

  @override
  String get payContinueShare => 'كمّل';

  @override
  String get payCancelPayment => 'إلغاء الدفع';

  @override
  String get payCancelFailed => 'معرفناش نلغي الدفع';

  @override
  String get payFailedToStart => 'معرفناش نبدأ الدفع. جرب تاني.';

  @override
  String get payFailedToLoad => 'معرفناش نجيب الشيك';

  @override
  String get payNothingOpen => 'مفيش حاجة على شيك الترابيزة لسه';

  @override
  String get payWhyClosed => 'الشيك ده اتقفل';

  @override
  String get payWhyClockRunning => 'تقدر تدفع لما الوقت يقف';

  @override
  String get payWhyEmpty => 'مفيش حاجة على الشيك لسه';

  @override
  String get payWhyPaid => 'الشيك ده اندفع كله';

  @override
  String get payWhyBeingPaid => 'في حد بيدفع الباقي دلوقتي';

  @override
  String get goesWellWith => 'بيتطلب معاه';

  @override
  String addSuggestion(String name) {
    return 'تضيف $name؟';
  }

  @override
  String get notNow => 'مش دلوقتي';

  @override
  String get ninjaYourOrder => 'طلبك';

  @override
  String get ninjaOrder => 'اطلب';

  @override
  String get ninjaSending => 'بيتبعت';

  @override
  String get ninjaEmptyTray => 'طلبك فاضي. دوس على صنف تضيفه.';

  @override
  String ninjaRemoved(String name) {
    return 'اتشال $name';
  }

  @override
  String get ninjaUndo => 'رجّعه';

  @override
  String get ninjaRemove => 'شيله';

  @override
  String get ninjaLess => 'واحد أقل';

  @override
  String get ninjaMore => 'واحد كمان';

  @override
  String get ninjaAddNote => 'ضيف ملاحظة';

  @override
  String get ninjaUseAllPoints => 'استخدمهم كلهم';

  @override
  String ninjaPointsOf(String balance) {
    return 'من $balance';
  }

  @override
  String get ninjaBillOpen => 'حسابك';

  @override
  String get ninjaTableOpen => 'ترابيزتك';

  @override
  String get ninjaRoomOpen => 'أوضتك';

  @override
  String get orderStageSent => 'اتبعت';

  @override
  String get orderStageConfirmed => 'اتأكد';

  @override
  String get orderStageCancelled => 'اتلغى';

  @override
  String trayItemCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count أصناف',
      two: 'صنفين',
      one: 'صنف واحد',
    );
    return '$_temp0';
  }

  @override
  String ninjaSoldOut(String name) {
    return '$name خلص دلوقتي';
  }

  @override
  String ninjaAdded(String name) {
    return 'اتضاف $name';
  }

  @override
  String get ninjaWholeMenu => 'المنيو كله';

  @override
  String get ninjaBackToCards => 'ارجع للكروت';

  @override
  String get ninjaHintSwipe => 'اسحب لفوق للمزيد، وللجنب لباقي الأقسام';

  @override
  String get ninjaHintZoom => 'اقرص أو دوس على المربعات تشوف كل حاجة';

  @override
  String get ninjaHintHoldAdd => 'دوس وضيف';

  @override
  String get ninjaUpNext => 'اللي بعده';

  @override
  String get ninjaOptional => 'اختياري';

  @override
  String ninjaChoose(String name) {
    return 'اختار $name';
  }

  @override
  String get unavailable => 'غير متاح';

  @override
  String get ninjaYourBills => 'حساباتك';

  @override
  String ninjaMonthVisits(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count زيارات',
      two: 'زيارتين',
      one: 'زيارة واحدة',
    );
    return '$_temp0';
  }

  @override
  String get ninjaThisMonth => 'الشهر ده';

  @override
  String get yourBalance => 'رصيدك';

  @override
  String get bookAllBranches => 'كل الفروع';

  @override
  String bookMoreBranches(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count فرع كمان',
      few: '$count فروع كمان',
      two: 'فرعين كمان',
      one: 'فرع كمان',
    );
    return '$_temp0';
  }

  @override
  String get bookSearchBranches => 'دوّر على فرع';

  @override
  String get bookNoBranchFound => 'مفيش فرع بالاسم ده';

  @override
  String bookFreeShort(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count فاضيين',
      one: 'واحدة فاضية',
      zero: 'مليان',
    );
    return '$_temp0';
  }

  @override
  String bookFreeNow(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count فاضيين دلوقتي',
      two: 'اتنين فاضيين دلوقتي',
      one: 'واحدة فاضية دلوقتي',
      zero: 'مفيش حاجة فاضية دلوقتي',
    );
    return '$_temp0';
  }

  @override
  String ninjaYoureIn(String name) {
    return 'انت في $name';
  }

  @override
  String ninjaRoundCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count طلبات',
      two: 'طلبين',
      one: 'طلب واحد',
    );
    return '$_temp0';
  }

  @override
  String get ninjaOpenBill => 'الإيصال';

  @override
  String get bookClockRunning => 'العداد شغال';

  @override
  String get addingToBill => 'اتأكد، بيتضاف على حسابك';

  @override
  String get sent => 'اتبعت';

  @override
  String get tapToCancel => 'دوس للإلغاء';

  @override
  String get onTheWay => 'جايلك';

  @override
  String onTheWayBy(String name) {
    return '$name جايلك';
  }

  @override
  String get requestCancelled => 'الطلب اتلغى';

  @override
  String get requestAlreadyPickedUp => 'في حد جايلك خلاص';

  @override
  String get ninjaRateNow => 'سعرك دلوقتي';

  @override
  String get ninjaStaffSwitching => 'الموظفين بيحوّلوها';

  @override
  String ninjaRateOnceSwitched(String price) {
    return '$price من أول ما يحوّلوها';
  }

  @override
  String ninjaSwitchingTo(String option) {
    return 'بنحوّلها لـ $option';
  }

  @override
  String get bookStartAt => 'ابدأ بـ';

  @override
  String get ninjaHeldFor => 'محجوزة ليك';

  @override
  String get ninjaHoldWalkOver => 'تعالى ووري ده للكاشير';

  @override
  String ninjaHoldFor(String time) {
    return 'الساعة $time';
  }

  @override
  String ninjaHoldRanOut(String name) {
    return 'وقت الحجز خلص. ممكن $name لسه ماسكهالك.';
  }

  @override
  String get ninjaHideReceipt => 'اخفي الإيصال';

  @override
  String get ninjaOtherPlaces => 'أماكن تانية';

  @override
  String get ninjaPlayedWith => 'مع';

  @override
  String get ninjaPlacesRooms => 'الأوض';

  @override
  String get ninjaPlacesTables => 'الترابيزات';

  @override
  String get ninjaPlacesStations => 'الألعاب';

  @override
  String get itemNotFound => 'الصنف ده مش في المنيو';

  @override
  String get ninjaHintTray => 'اسحب لفوق تشوف طلبك';

  @override
  String get orderSeeBills => 'شوف الحساب';

  @override
  String orderCancelledNote(String name) {
    return '$name مقدرش ياخد الطلب ده.';
  }

  @override
  String get branchOpen => 'فاتح';

  @override
  String get branchNotOrdering => 'مش بياخد طلبات دلوقتي';

  @override
  String get branchClosed => 'مقفول';

  @override
  String get directions => 'الطريق';

  @override
  String get locating => 'بندوّر على مكانك…';

  @override
  String get useMyLocation => 'استخدم مكاني';

  @override
  String get locateMe => 'حدّد مكاني';

  @override
  String get locationOff =>
      'اللوكيشن مقفول للتطبيق ده. افتحه من إعدادات الموبايل.';

  @override
  String get nearestBranchTitle => 'اطلب من أقرب فرع ليك';

  @override
  String get nearestBranchBody =>
      'بنستخدم مكانك بس عشان نعرف أقرب فرع ليك وبعده قد إيه، فطلبك يتعمل جنبك. مش بنشاركه مع حد.';

  @override
  String nearestBranchMoved(String name, String distance) {
    return 'بتطلب من فرع $name، على بعد $distance';
  }

  @override
  String get nearestBranchBlocked =>
      'اللوكيشن مقفول. افتحه عشان نلاقي أقرب فرع ليك.';

  @override
  String get deliveryPinWhy =>
      'استخدم مكانك عشان العلامة تيجي على بابك بالظبط والمندوب يلاقيك.';

  @override
  String get ninjaChangeBranch => 'غيّر الفرع';

  @override
  String get ninjaBranch => 'الفرع';

  @override
  String distanceKm(String value) {
    return '$value كم';
  }

  @override
  String distanceM(String value) {
    return '$value م';
  }

  @override
  String get deliveryModeLabel => 'هتستلم إزاي';

  @override
  String get deliveryDeliver => 'توصيل';

  @override
  String get deliveryPickup => 'استلام';

  @override
  String get deliveryAddAddress => 'ضيف عنوانك';

  @override
  String get deliveryAddressTitle => 'التوصيل إلى';

  @override
  String get deliveryNewAddress => 'عنوان جديد';

  @override
  String get deliveryEditAddress => 'تعديل العنوان';

  @override
  String get myAddresses => 'عناويني';

  @override
  String get myAddressesEmpty => 'لسه مفيش عناوين. ضيف واحد لما تطلب توصيل.';

  @override
  String get deliveryChecking => 'بنشوف العنوان…';

  @override
  String get deliveryQuoteFailed => 'معرفناش نتأكد من العنوان ده.';

  @override
  String get deliveryRetry => 'جرب تاني';

  @override
  String deliveryOutOfRange(String name) {
    return '$name مش بيوصّل للمسافة دي';
  }

  @override
  String deliveryTryBranch(String name, String distance) {
    return 'اطلب من $name، على بعد $distance';
  }

  @override
  String get deliveryNoBranchReaches => 'لسه مش بنوصّل للعنوان ده';

  @override
  String deliveryAboutMinutes(int minutes) {
    return 'حوالي $minutes دقيقة';
  }

  @override
  String deliveryAreaOff(String area) {
    return 'مش بنوصّل $area دلوقتي.';
  }

  @override
  String pickupFrom(String name) {
    return 'الاستلام من فرع $name';
  }

  @override
  String orderMovedDropped(String name, String items) {
    return 'مش موجود في فرع $name، فاتشال من طلبك: $items';
  }

  @override
  String orderMovedRepriced(String name) {
    return 'طلبك بقى بأسعار فرع $name';
  }

  @override
  String get deliveryFee => 'رسوم التوصيل';

  @override
  String get deliveryFree => 'توصيل مجاني';

  @override
  String deliveryAddMore(String amount) {
    return 'زوّد $amount كمان عشان التوصيل';
  }

  @override
  String get deliveryMovePin => 'حرّك الخريطة لحد ما العلامة تيجي على بابك';

  @override
  String get deliverySearchAddress => 'دوّر على شارعك أو منطقتك';

  @override
  String get deliverySearchFailed =>
      'ملقيناش المكان ده. حرّك الخريطة لحد بابك.';

  @override
  String get deliveryNeedPin => 'حرّك الخريطة لحد بابك، أو استخدم مكانك';

  @override
  String get deliveryStreet => 'المنطقة والشارع';

  @override
  String get deliveryBuilding => 'العمارة';

  @override
  String get deliveryFloor => 'الدور';

  @override
  String get deliveryApartment => 'الشقة';

  @override
  String get deliveryBuildingShort => 'عمارة';

  @override
  String get deliveryFloorShort => 'دور';

  @override
  String get deliveryApartmentShort => 'شقة';

  @override
  String get deliveryDirections => 'وصف للمندوب';

  @override
  String get deliveryDirectionsHint => 'علامة مميزة، البوابة، أي حاجة تساعد';

  @override
  String get deliveryDetails => 'تفاصيل تساعد المندوب';

  @override
  String get deliveryRiderNote => 'ملاحظة للمندوب';

  @override
  String get optional => 'اختياري';

  @override
  String get deliveryPhone => 'رقم للمندوب';

  @override
  String get deliverySaveAddress => 'وصّل هنا';

  @override
  String get deliverySaveDetails => 'احفظ العنوان';

  @override
  String get deliveryAdjustPin => 'عدّل مكان العلامة';

  @override
  String get deliveryAddressSaved => 'العنوان اتحفظ';

  @override
  String get deliveryAddressNotSaved => 'العنوان متحفظش. جرب تاني.';

  @override
  String get deliveryRemoveAddress => 'شيل العنوان ده';

  @override
  String get deliveryRemoveConfirm => 'تشيل العنوان ده؟';

  @override
  String get deliveryKeep => 'سيبه';

  @override
  String get deliveryRemoveYes => 'شيله';

  @override
  String get deliveryAddressRemoved => 'العنوان اتشال';

  @override
  String get deliveryAddressNotRemoved => 'العنوان متشالش. جرب تاني.';

  @override
  String get deliveryNeedStreet => 'اكتب المنطقة والشارع';

  @override
  String get deliveryNeedPhone => 'رقم يقدر المندوب يكلمه';

  @override
  String get mapNotLoaded => 'الخريطة محمّلتش.';

  @override
  String get mapRetry => 'حمّلها تاني';

  @override
  String get problemNotDelivering => 'الفرع ده مش بيوصّل دلوقتي.';

  @override
  String get problemOutOfRange => 'العنوان ده برّه منطقة توصيل الفرع.';

  @override
  String get problemAreaOff => 'مش بنوصّل للمنطقة دي دلوقتي.';

  @override
  String get problemBelowMinimum => 'زوّد شوية عشان التوصيل.';

  @override
  String get problemPinInvalid => 'العلامة دي مش نقطة على الخريطة.';

  @override
  String get problemPlaceConflict => 'الطلب يا للترابيزة يا للباب، مش الاتنين.';

  @override
  String get problemTooLong => 'جزء من العنوان طويل أوي. قصّره.';

  @override
  String get orderStagePreparing => 'بيتجهز';

  @override
  String get orderStageOnTheWay => 'في الطريق';

  @override
  String get orderStageDelivered => 'وصل';

  @override
  String get orderStageNotDelivered => 'موصلش';

  @override
  String get orderOnTheWayNote => 'في الطريق ليك. ادفع للمندوب عند الباب.';

  @override
  String get orderDeliveredNote => 'وصل. بالهنا والشفا!';

  @override
  String orderPreparingNote(String name) {
    return 'اتأكد و$name بيجهزه للتوصيل.';
  }

  @override
  String orderOnTheWayRiderNote(String rider) {
    return '$rider في الطريق ليك. ادفع له عند الباب.';
  }

  @override
  String orderNotDeliveredNote(String name) {
    return 'المندوب مقدرش يوصّله. $name هيكلمك.';
  }

  @override
  String get payAheadLabel => 'هتدفع إزاي';

  @override
  String get payAheadOnline => 'ادفع أونلاين';

  @override
  String get payAheadCashDelivery => 'كاش عند الاستلام';

  @override
  String get payAheadCashPickup => 'ادفع وانت بتستلم';

  @override
  String get payAheadFee => 'رسوم الدفع أونلاين';

  @override
  String payAheadHeld(String name) {
    return 'الكارت مش هيتخصم منه غير لما $name يقبل الطلب.';
  }

  @override
  String get payAheadPlace => 'كمّل للدفع';

  @override
  String get payAheadFinishFromDock =>
      'طلبك مستني الدفع: ادفعه من الشريط اللي تحت.';

  @override
  String get payAheadGettingReady => 'بنجهز الدفع…';

  @override
  String get payAheadToCheckout => 'رايحين للدفع…';

  @override
  String get payAheadTitle => 'ادفع تمن طلبك';

  @override
  String payAheadWithin(String time, String name) {
    return 'ادفع خلال $time عشان الطلب يوصل لـ$name.';
  }

  @override
  String get payAheadOutOfTime => 'وقت الطلب ده خلص.';

  @override
  String payAheadPay(String amount) {
    return 'ادفع $amount';
  }

  @override
  String get payAheadCancel => 'الغي الطلب';

  @override
  String get payAheadCancelled => 'الطلب اتلغى. محدش خصم حاجة.';

  @override
  String get payAheadCancelFailed => 'معرفناش نلغي الطلب';

  @override
  String get payAheadStartFailed => 'معرفناش نبدأ الدفع';

  @override
  String payAheadPaidNote(String name) {
    return 'طلبك وصل لـ$name.';
  }

  @override
  String payAheadHeldNote(String name) {
    return 'طلبك وصل لـ$name. الكارت هيتخصم منه لما يقبل الطلب.';
  }

  @override
  String get payAheadFollow => 'تابع طلبك';

  @override
  String get payAheadOrderCancelled => 'الطلب ده اتلغى';

  @override
  String get payAheadNothingCharged => 'محدش خصم حاجة.';

  @override
  String get payAheadNotFound => 'مش لاقيين الطلب ده عشان يتدفع';

  @override
  String get orderStageAwaitingPayment => 'مستني الدفع';

  @override
  String get orderPayNow => 'ادفع دلوقتي';

  @override
  String get dockPay => 'ادفع';

  @override
  String get dockWaiterComing => 'الويتر جاي';

  @override
  String get orderPaidOnTheWayNote =>
      'في الطريق ليك. مدفوع، مفيش حاجة تدفعها عند الباب.';

  @override
  String orderPaidOnTheWayRiderNote(String rider) {
    return '$rider في الطريق ليك. مدفوع، مفيش حاجة تدفعها عند الباب.';
  }

  @override
  String orderPaidCancelledNote(String name) {
    return '$name مقدرش ياخد الطلب ده. فلوسك هترجعلك.';
  }

  @override
  String get orderUnpaidCancelledNote => 'اتلغى قبل الدفع. محدش خصم حاجة.';

  @override
  String get payWhyAtDoor => 'بيتدفع للمندوب عند الباب';

  @override
  String get promoOrderNow => 'اطلب دلوقتي';

  @override
  String get promoSeeMenu => 'شوف المنيو';

  @override
  String get promoBookNow => 'احجز دلوقتي';

  @override
  String get promoOffers => 'العروض';

  @override
  String get billShowDetails => 'اعرض التفاصيل';

  @override
  String get billHideDetails => 'اخفي التفاصيل';

  @override
  String get guestOrderToCollect => 'هتستلم طلبك من الكاشير';

  @override
  String get orderToCollect => 'هتستلم طلبك من الكاشير';

  @override
  String get deliveryCardPreparing => 'الأوردر بيتحضّر';

  @override
  String get deliveryCardReady => 'جاهز وهيتحرك حالًا';

  @override
  String get deliveryCardOnTheWay => 'الأوردر في الطريق ليك';

  @override
  String get deliveryCardNear => 'قرّب يوصل';

  @override
  String get deliveryCardDelivered => 'الأوردر وصل';

  @override
  String get deliveryCardNotDelivered => 'الأوردر ما اتسلّمش';

  @override
  String deliveryCardOrder(String number) {
    return 'أوردر #‏$number';
  }

  @override
  String deliveryCardAbout(String minutes) {
    return 'حوالي $minutes دقيقة';
  }

  @override
  String deliveryCardBringing(String rider) {
    return '$rider هيوصّله';
  }

  @override
  String deliveryCardNearRider(String rider) {
    return '$rider على بُعد دقيقة تقريبًا';
  }

  @override
  String get deliveryCardNearNoRider => 'على بُعد دقيقة تقريبًا';

  @override
  String deliveryCardKnows(String rider) {
    return '$rider عرف إنك نازل';
  }

  @override
  String get deliveryCardKnowsNoRider => 'المندوب عرف إنك نازل';

  @override
  String get deliveryCardEnjoy => 'بالهنا والشفا! إيه رأيك؟';

  @override
  String get deliveryCardCall => 'كلّم المندوب';

  @override
  String get deliveryCardComing => 'أنا نازل';

  @override
  String get deliveryCardTold => '✓ المندوب عرف';

  @override
  String get deliveryCardRate => 'قيّم الأوردر';

  @override
  String deliveryCardCallCafe(String name) {
    return 'كلّم $name';
  }

  @override
  String get deliveryCardDoor => 'باب بيتك';

  @override
  String get deliveryCardMin => 'دقيقة';

  @override
  String get deliveryCardStale => 'افتح التطبيق لآخر تحديث';

  @override
  String get dockCallRider => 'اتصل';

  @override
  String get dockCallWaiter => 'نادي الويتر';

  @override
  String dockAboutMinutes(int n) {
    return 'حوالي $n د';
  }

  @override
  String get phoneSignInButton => 'كمّل برقم موبايلي';

  @override
  String get phoneSignInTitle => 'رقم موبايلك؟';

  @override
  String get phoneSignInHint =>
      'هنبعتلك كود في رسالة. من غير باسورد ولا إيميل.';

  @override
  String get phoneSignInSend => 'ابعت الكود';

  @override
  String get phoneSignInCodeTitle => 'اكتب الكود';

  @override
  String get phoneSignInCodeHint => 'بعتناه على';

  @override
  String get phoneSignInContinue => 'كمّل';

  @override
  String get phoneSignInResend => 'ابعت كود تاني';

  @override
  String phoneSignInResendIn(int s) {
    return 'ابعت تاني بعد $s ث';
  }

  @override
  String get signInOr => 'أو';

  @override
  String get phoneSignInChange => 'غيّر الرقم';

  @override
  String get phoneSignInNameTitle => 'اسمك إيه؟';

  @override
  String get phoneSignInNameHint => 'عشان نناديك لما طلبك يجهز.';

  @override
  String get phoneSignInNameMissing => 'اكتب اسمك الأول والأخير.';

  @override
  String get phoneSignInUnavailable =>
      'مش هنقدر نبعت كود للرقم ده دلوقتي. سجّل الدخول بطريقة تانية.';

  @override
  String get phoneSignInInvalid => 'ده مش رقم موبايل هنا.';

  @override
  String get phoneSignInTooSoon =>
      'لسه باعتين كود. استنى دقيقة قبل ما تطلب واحد تاني.';

  @override
  String get phoneSignInTooMany =>
      'اتبعت أكواد كتير على الرقم ده. جرّب بعد ساعة.';

  @override
  String get phoneSignInCodeWrong => 'الكود مش صح. جرب تاني.';

  @override
  String get phoneSignInCodeGone => 'الكود ده خلص. اطلب كود تاني.';

  @override
  String get phoneSignInFailed => 'مقدرناش نسجّل دخولك. جرب تاني.';

  @override
  String get phoneProveTitle => 'أكّد رقم موبايلك';

  @override
  String get phoneProveHint => 'هنبعتلك كود عليه على واتساب، مرة واحدة بس.';

  @override
  String get phoneSignInTaken =>
      'الرقم ده عليه حساب تاني. اخرج وادخل بالرقم نفسه.';

  @override
  String get signInWithGoogle => 'الدخول بجوجل';

  @override
  String get signInWithApple => 'الدخول بأبل';
}

/// The translations for Arabic, as used in World (`ar_001`).
class AppLocalizationsAr001 extends AppLocalizationsAr {
  AppLocalizationsAr001() : super('ar_001');

  @override
  String get signIn => 'تسجيل الدخول';

  @override
  String get register => 'التسجيل';

  @override
  String get signOut => 'تسجيل الخروج';

  @override
  String get email => 'البريد الإلكتروني';

  @override
  String get password => 'كلمة المرور';

  @override
  String get confirmPassword => 'تأكيد كلمة المرور';

  @override
  String get firstName => 'الاسم الأول';

  @override
  String get lastName => 'اسم العائلة';

  @override
  String get enterEmail => 'أدخل البريد الإلكتروني';

  @override
  String get enterPassword => 'أدخل كلمة المرور';

  @override
  String get createPassword => 'أنشئ كلمة مرور';

  @override
  String get confirmYourPassword => 'أكّد كلمة المرور';

  @override
  String get orContinueWith => 'أو تابع باستخدام';

  @override
  String get dontHaveAccount => 'ليس لديك حساب؟ ';

  @override
  String get alreadyHaveAccount => 'لديك حساب بالفعل؟ ';

  @override
  String get createAccount => 'إنشاء حساب';

  @override
  String get enterBothEmailAndPassword =>
      'أدخل البريد الإلكتروني وكلمة المرور.';

  @override
  String get invalidCredentials =>
      'البريد الإلكتروني أو كلمة المرور غير صحيحة. حاول مرة أخرى.';

  @override
  String anErrorOccurred(String error) {
    return 'حدث خطأ: $error';
  }

  @override
  String get socialSignInFailed => 'تعذّر تسجيل الدخول. حاول مرة أخرى.';

  @override
  String get fillAllFields => 'يُرجى ملء جميع الحقول.';

  @override
  String get passwordsDontMatch => 'كلمتا المرور غير متطابقتين.';

  @override
  String get passwordTooShort =>
      'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.';

  @override
  String get registrationSuccessful => 'تم التسجيل! سجّل دخولك الآن.';

  @override
  String get registrationFailed =>
      'تعذّر التسجيل. ربما يكون البريد الإلكتروني مسجلًا من قبل.';

  @override
  String get success => 'تم بنجاح';

  @override
  String get cancel => 'إلغاء';

  @override
  String get delete => 'حذف';

  @override
  String get retry => 'حاول مرة أخرى';

  @override
  String get join => 'انضمام';

  @override
  String get close => 'إغلاق';

  @override
  String get menu => 'المنيو';

  @override
  String get yourRoom => 'غرفتك';

  @override
  String get yourTable => 'طاولتك';

  @override
  String get yourStation => 'جهازك';

  @override
  String get startTimeNow => 'ابدأ الوقت الآن';

  @override
  String get timeStartsOnConfirm => 'يبدأ احتساب الوقت فور تأكيد الحجز';

  @override
  String switchToOption(String option) {
    return 'التحويل إلى $option';
  }

  @override
  String get switchRequestSent => 'تم إرسال طلب التحويل';

  @override
  String get orderHere => 'اطلب من هنا';

  @override
  String get profile => 'الملف الشخصي';

  @override
  String get settings => 'الإعدادات';

  @override
  String get searchMenu => 'ابحث في المنيو...';

  @override
  String get noItemsFound => 'لا توجد أصناف بهذا الاسم';

  @override
  String get noItemsAvailable => 'لا توجد أصناف متاحة';

  @override
  String failedToLoadMenu(String error) {
    return 'تعذّر تحميل المنيو: $error';
  }

  @override
  String get viewCart => 'عرض السلة';

  @override
  String get addToCart => 'أضف إلى السلة';

  @override
  String get yourCartIsEmpty => 'سلتك فارغة';

  @override
  String get useLoyaltyPoints => 'استخدم النقاط';

  @override
  String get subtotal => 'المجموع الفرعي';

  @override
  String get pointsDiscount => 'خصم النقاط';

  @override
  String get promoCode => 'رمز الخصم';

  @override
  String get removePromo => 'إزالة الرمز';

  @override
  String get promoDiscount => 'خصم الرمز';

  @override
  String get promoNotFound => 'الرمز غير موجود';

  @override
  String get promoNotValidNow => 'الرمز غير صالح حاليًا';

  @override
  String get promoUsedUp => 'انتهت استخدامات الرمز';

  @override
  String get promoAlreadyUsed => 'لقد استخدمت هذا الرمز من قبل';

  @override
  String get promoBelowMinimum => 'قيمة الطلب أقل من الحد الأدنى للرمز';

  @override
  String get placeOrder => 'تأكيد الطلب';

  @override
  String get clearCart => 'إفراغ السلة';

  @override
  String get orderPlacedSuccessfully => 'تم استلام طلبك!';

  @override
  String get failedToPlaceOrder => 'تعذّر تأكيد الطلب';

  @override
  String get rateThisOrder => 'قيّم هذا الطلب';

  @override
  String get failedToLoadDetails => 'تعذّر تحميل التفاصيل';

  @override
  String get joinedSession => 'انضممت إلى الغرفة!';

  @override
  String get failedToLoadRooms => 'تعذّر تحميل الغرف';

  @override
  String get callWaiter => 'الويتر';

  @override
  String get controller => 'يد تحكم';

  @override
  String get getBill => 'الفاتورة';

  @override
  String get waiterNotified => 'تم إبلاغ الويتر';

  @override
  String get controllerRequestSent => 'تم إرسال طلب يد التحكم';

  @override
  String get billRequestSent => 'تم إرسال طلب الفاتورة';

  @override
  String get cancelReservation => 'إلغاء الحجز';

  @override
  String get cancelReservationQuestion => 'هل تريد إلغاء الحجز؟';

  @override
  String get reservationCancelled => 'تم إلغاء الحجز';

  @override
  String get failedToCancelReservation => 'تعذّر إلغاء الحجز';

  @override
  String get allRoomsBusy => 'جميع الغرف مشغولة حاليًا';

  @override
  String get unsubscribedFromNotifications => 'تم إلغاء الإشعارات';

  @override
  String get youWillBeNotified => 'سنُبلغك!';

  @override
  String get failedToSubscribe => 'تعذّر الاشتراك';

  @override
  String get fifteenMinutesToArrive => 'لديك 10 دقائق للوصول';

  @override
  String get reserveNow => 'احجز الآن';

  @override
  String get roomReservedSuccess => 'تم الحجز! لديك 10 دقائق للوصول.';

  @override
  String get failedToReserveRoom => 'تعذّر الحجز';

  @override
  String get statusActive => 'نشط';

  @override
  String get statusCompleted => 'مكتمل';

  @override
  String get statusCancelled => 'ملغى';

  @override
  String get about => 'حول التطبيق';

  @override
  String get poweredBy => 'مدعوم من';

  @override
  String version(String version) {
    return 'الإصدار $version';
  }

  @override
  String get notifications => 'الإشعارات';

  @override
  String get appearance => 'المظهر';

  @override
  String get theme => 'السمة';

  @override
  String get changePassword => 'تغيير كلمة المرور';

  @override
  String get deleteAccount => 'حذف الحساب';

  @override
  String get accountDeletedSuccessfully => 'تم حذف الحساب';

  @override
  String get failedToDeleteAccount => 'تعذّر حذف الحساب';

  @override
  String get dark => 'داكن';

  @override
  String get arabic => 'العربية';

  @override
  String get anySpecialRequestsOptional => 'هل لديك طلبات خاصة؟';

  @override
  String get outOfStock => 'نفدت الكمية';

  @override
  String get noLoyaltyAccountYet => 'ليس لديك حساب ولاء بعد';

  @override
  String get noTransactionsYet => 'لا توجد معاملات بعد';

  @override
  String posReceipt(int number) {
    return 'إيصال الكاشير #$number';
  }

  @override
  String posCreditNote(int number) {
    return 'مرتجع الكاشير #$number';
  }

  @override
  String posTabPayment(int number) {
    return 'سداد الحساب #$number';
  }

  @override
  String get today => 'اليوم';

  @override
  String get yesterday => 'أمس';

  @override
  String daysAgo(int days) {
    return 'منذ $days يوم';
  }

  @override
  String get amountDue => 'المبلغ المستحق عليك';

  @override
  String get creditBalance => 'رصيدك الدائن';

  @override
  String get failedToLoadTransactions => 'تعذّر تحميل المعاملات';

  @override
  String failedToLoadFavorites(String error) {
    return 'تعذّر تحميل المفضلة: $error';
  }

  @override
  String get browseMenu => 'تصفح المنيو';

  @override
  String get joinOurLoyaltyProgram => 'انضم إلى برنامج الولاء';

  @override
  String get joinNow => 'اشترك الآن';

  @override
  String get viewHistory => 'عرض السجل';

  @override
  String pointsToNextTier(String points, String tier) {
    return '$points نقطة للوصول إلى $tier';
  }

  @override
  String get submitRating => 'إرسال التقييم';

  @override
  String get ratingPoor => 'سيئ';

  @override
  String get newPassword => 'كلمة المرور الجديدة';

  @override
  String get enterNewPassword => 'أدخل كلمة المرور الجديدة';

  @override
  String get passwordMustBe8Chars =>
      'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل';

  @override
  String get pleaseConfirmPassword => 'يُرجى تأكيد كلمة المرور';

  @override
  String get passwordChangedSuccessfully => 'تم تغيير كلمة المرور';

  @override
  String get failedToChangePassword =>
      'تعذّر تغيير كلمة المرور. حاول مرة أخرى.';

  @override
  String get noFavoritesYet => 'لا توجد مفضلة بعد';

  @override
  String get createStrongPassword => 'أنشئ كلمة مرور قوية';

  @override
  String get failedToLoadSessions => 'تعذّر تحميل الجلسات';

  @override
  String get noSessionsYet => 'لا توجد حجوزات بعد';

  @override
  String get phoneNumber => 'رقم الهاتف';

  @override
  String get enterPhoneNumber => 'أدخل رقم الهاتف';

  @override
  String pointsEarnedFromOrder(String orderId) {
    return 'نقاط مكتسبة من الطلب #$orderId';
  }

  @override
  String pointsRedeemedForOrder(String orderId) {
    return 'نقاط مستخدمة في الطلب #$orderId';
  }

  @override
  String get failedToJoinSession => 'تعذّر الانضمام إلى الغرفة';

  @override
  String get pleaseWaitBeforeRequest =>
      'يُرجى الانتظار قليلًا قبل الطلب مرة أخرى';

  @override
  String get failedToSendRequest => 'تعذّر إرسال الطلب';

  @override
  String get switchToMulti => 'متعدد';

  @override
  String get switchToMultiRequestSent => 'تم إرسال طلب اللعب المتعدد';

  @override
  String get switchToSingle => 'فردي';

  @override
  String get switchToSingleRequestSent => 'تم إرسال طلب اللعب الفردي';

  @override
  String get leaveSession => 'مغادرة الغرفة';

  @override
  String get yesLeave => 'نعم، غادر';

  @override
  String get leftSession => 'غادرت الغرفة';

  @override
  String get failedToLeaveSession => 'تعذّرت مغادرة الغرفة';

  @override
  String get failedToUpdateProfile => 'تعذّر تحديث البيانات. حاول مرة أخرى.';

  @override
  String get callUs => 'اتصل بنا';

  @override
  String get yourUsuals => 'طلباتك المعتادة';

  @override
  String get playerModeSingle => 'فردي';

  @override
  String get playerModeMulti => 'متعدد';

  @override
  String get selectBranch => 'اختر الفرع';

  @override
  String get cannotSwitchBranchDuringSession =>
      'لا يمكنك تغيير الفرع أثناء وجودك في غرفة';

  @override
  String get scanToJoin => 'امسح رمز QR';

  @override
  String get alreadyInSession => 'أنت موجود في هذه الغرفة بالفعل';

  @override
  String get reserveThisRoom => 'احجز هذه الغرفة';

  @override
  String get invalidQrCode => 'رمز غير صالح';

  @override
  String get roomNotAvailable => 'الغرفة غير متاحة';

  @override
  String youAreAtTable(String tableName) {
    return 'أنت على $tableName';
  }

  @override
  String get tableUnavailable => 'هذه الطاولة غير متاحة';

  @override
  String get pointCameraAtRoomOrTableQr =>
      'وجّه الكاميرا نحو رمز الغرفة أو الطاولة';

  @override
  String get invalidPhone => 'أدخل رقم هاتف صحيحًا.';

  @override
  String get completeYourInfo => 'أكمل بياناتك';

  @override
  String get orderingUnavailable => 'الطلبات غير متاحة حاليًا';

  @override
  String get reservationsUnavailable => 'الحجوزات غير متاحة حاليًا';

  @override
  String get orderingPausedTitle => 'لا نستقبل الطلبات حاليًا';

  @override
  String get reservationsPausedTitle => 'لا نستقبل الحجوزات حاليًا';

  @override
  String get bookSignInTitle => 'سجّل الدخول للحجز';

  @override
  String get bookSignInBody =>
      'يحجز لك الحساب المجاني مكانًا ويحفظ حجوزاتك في مكان واحد.';

  @override
  String get bookSignInAction => 'سجّل الدخول أو أنشئ حسابًا';

  @override
  String get todaysSessions => 'حجوزات اليوم';

  @override
  String get noSessionsToday => 'لا توجد حجوزات اليوم';

  @override
  String get leaveRoomQuestion => 'هل تريد مغادرة الغرفة؟';

  @override
  String get clearCartQuestion => 'هل تريد إفراغ السلة؟';

  @override
  String get deleteAccountQuestion => 'هل تريد حذف الحساب؟';

  @override
  String get signOutQuestion => 'هل تريد تسجيل الخروج؟';

  @override
  String get cannotBeUndone => 'لا يمكن التراجع عن هذا الإجراء.';

  @override
  String get refunded => 'مسترد';

  @override
  String get voided => 'ملغى';

  @override
  String get receiptUnavailable => 'الإيصال غير متاح';

  @override
  String get cash => 'كاش';

  @override
  String creditNote(int number) {
    return 'إشعار دائن #$number';
  }

  @override
  String get receiptThanks => 'شكرًا لزيارتك!';

  @override
  String get bills => 'الفواتير';

  @override
  String get earlier => 'سابقًا';

  @override
  String get noBillsYet => 'لا توجد فواتير بعد';

  @override
  String get failedToLoadBills => 'تعذّر تحميل الفواتير';

  @override
  String get nothingOnYouToday => 'لا مستحقات عليك اليوم';

  @override
  String get waitingToBeConfirmed => 'بانتظار التأكيد';

  @override
  String timeSoFar(String place) {
    return 'وقت $place حتى الآن';
  }

  @override
  String get billTotal => 'إجمالي الفاتورة';

  @override
  String billOfCount(int index, int count) {
    return 'فاتورة $index من $count';
  }

  @override
  String get billPrev => 'الفاتورة السابقة';

  @override
  String get billNext => 'الفاتورة التالية';

  @override
  String get paidSeveralWays => 'دُفع بأكثر من طريقة';

  @override
  String get howWasIt => 'ما رأيك؟';

  @override
  String get ratedThanks => 'شكرًا على تقييمك!';

  @override
  String haveBusinessCode(String name) {
    return 'هل لديك رمز من $name؟';
  }

  @override
  String claimTitle(String name) {
    return 'حسابك في $name';
  }

  @override
  String claimIntro(String name) {
    return 'أضافك $name عند الكاشير. أضف بريدًا إلكترونيًا وكلمة مرور لتسجيل الدخول ومتابعة نقاطك وطلباتك.';
  }

  @override
  String get claimSubmit => 'إنشاء حسابي';

  @override
  String get claimDone => 'حسابك جاهز';

  @override
  String get shareLocationTitle => 'شارك موقعك';

  @override
  String shareLocationAsk(String name) {
    return 'ساعد مندوب $name في الوصول إلى بابك';
  }

  @override
  String get shareLocationWhy =>
      'اضغط الزر واسمح بالوصول إلى موقعك. يُستخدم لهذا التوصيل فقط.';

  @override
  String get shareLocationButton => 'شارك موقعي';

  @override
  String get shareLocationFinding => 'جارٍ تحديد موقعك…';

  @override
  String get shareLocationDone => 'تم، شكرًا لك!';

  @override
  String shareLocationDoneHint(String name) {
    return 'وصل موقعك إلى $name. يمكنك إغلاق هذه الصفحة.';
  }

  @override
  String get shareLocationDenied =>
      'الموقع محظور لهذه الصفحة. اسمح به من إعدادات المتصفح ثم أعد المحاولة.';

  @override
  String get shareLocationUnavailable =>
      'تعذّر على هاتفك تحديد موقعك. شغّل خدمة الموقع وأعد المحاولة.';

  @override
  String get shareLocationFailed => 'لم تتم العملية. أعد المحاولة.';

  @override
  String shareLocationExpired(String name) {
    return 'انتهت صلاحية هذا الرابط. اطلب من $name إرسال رابط جديد.';
  }

  @override
  String claimExpired(String name) {
    return 'انتهت صلاحية هذا الرابط. اطلب رابطًا جديدًا من $name.';
  }

  @override
  String get claimUsed =>
      'تم استخدام هذا الرابط من قبل. سجّل الدخول بدلًا من ذلك.';

  @override
  String get claimInvalid => 'هذا الرابط غير صالح.';

  @override
  String get claimEmailTaken => 'هذا البريد الإلكتروني مرتبط بحساب بالفعل';

  @override
  String claimIntroChoose(String name) {
    return 'أضافك $name عند الكاشير. اختر طريقة تسجيل الدخول لمتابعة نقاطك وطلباتك.';
  }

  @override
  String get claimOrEmail => 'أو استخدم بريدًا إلكترونيًا';

  @override
  String get claimSocialTaken =>
      'هذا الحساب مسجّل لدينا بالفعل. جرّب حسابًا آخر أو استخدم بريدًا إلكترونيًا.';

  @override
  String claimScanOrPaste(String name) {
    return 'امسح الرمز من $name أو الصق الرابط';
  }

  @override
  String get claimScan => 'امسح الرمز';

  @override
  String get claimPointCamera => 'وجّه الكاميرا نحو الرمز';

  @override
  String get claimPasteLabel => 'الرابط أو الرمز';

  @override
  String claimPasteHint(String name) {
    return 'الصق ما أرسله إليك $name';
  }

  @override
  String get claimContinue => 'متابعة';

  @override
  String get claimTryAnother => 'استخدم رمزًا آخر';

  @override
  String get claimBadEmail => 'أدخل بريدًا إلكترونيًا صحيحًا';

  @override
  String get claimPasswordTooShort => 'يجب ألا تقل كلمة المرور عن ٨ أحرف.';

  @override
  String get claimTooMany => 'محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى.';

  @override
  String get claimFailed => 'تعذّر إنشاء حسابك. حاول مرة أخرى.';

  @override
  String get payTheBill => 'ادفع الفاتورة';

  @override
  String get payPaidSoFar => 'المدفوع حتى الآن';

  @override
  String get payRemaining => 'المتبقي';

  @override
  String get payFully => 'ادفع بالكامل';

  @override
  String get paySplitBill => 'قسّم الفاتورة';

  @override
  String get payHowToSplit => 'كيف تريد التقسيم؟';

  @override
  String get payForYourItems => 'ادفع ثمن طلباتك';

  @override
  String get payDivideEqually => 'قسّم بالتساوي';

  @override
  String get payCustomAmount => 'مبلغ مخصص';

  @override
  String get payPickItems => 'اختر ما ستدفع ثمنه';

  @override
  String get payItemTaken => 'مدفوع';

  @override
  String get paySplitBetween => 'مقسومة على';

  @override
  String get payYouPayFor => 'ستدفع عن';

  @override
  String payPeople(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count شخصًا',
      few: '$count أشخاص',
      two: 'شخصان',
      one: 'شخص واحد',
    );
    return '$_temp0';
  }

  @override
  String get payAmountHint => 'المبلغ';

  @override
  String payUpTo(String amount) {
    return 'حتى $amount';
  }

  @override
  String payMoreThanLeft(String amount) {
    return 'هذا أكثر من المتبقي ($amount)';
  }

  @override
  String get payYourShare => 'حصتك';

  @override
  String get payOnlineFee => 'رسوم الدفع الإلكتروني';

  @override
  String get payYouPay => 'ستدفع';

  @override
  String payConfirm(String amount) {
    return 'ادفع $amount';
  }

  @override
  String get paySecureNote => 'ستدفع عبر صفحة دفع آمنة';

  @override
  String get payShares => 'المدفوعات';

  @override
  String get payYou => 'أنت';

  @override
  String get payGuest => 'زائر';

  @override
  String get payPaying => 'جارٍ الدفع…';

  @override
  String get payWaiting => 'بانتظار دفعتك…';

  @override
  String get payWaitingHint =>
      'أكمل الدفع في الصفحة التي فُتحت. تتحدث هذه الشاشة تلقائيًا.';

  @override
  String get payOpenAgain => 'افتح صفحة الدفع';

  @override
  String get payPaidTitle => 'تم الدفع، شكرًا لك!';

  @override
  String payCharged(String amount) {
    return 'تم خصم $amount';
  }

  @override
  String get payBillClosed => 'تم دفع الفاتورة بالكامل.';

  @override
  String get payFailed => 'لم تتم عملية الدفع';

  @override
  String get payExpired => 'انتهت مهلة الدفع';

  @override
  String get payRefunded => 'تم استرداد هذه الدفعة';

  @override
  String get payStillConfirming => 'ما زلنا نؤكد دفعتك';

  @override
  String get payStillConfirmingHint =>
      'قد يستغرق ذلك دقيقة. تتحدث فاتورتك فور وصولها.';

  @override
  String get payCheckAgain => 'تحقق مرة أخرى';

  @override
  String get payTryAgain => 'حاول مرة أخرى';

  @override
  String get payCouldNotOpen => 'تعذّر فتح صفحة الدفع';

  @override
  String get payCancelShare => 'إلغاء';

  @override
  String get payContinueShare => 'متابعة';

  @override
  String get payCancelPayment => 'إلغاء الدفع';

  @override
  String get payCancelFailed => 'تعذّر إلغاء الدفع';

  @override
  String get payFailedToStart => 'تعذّر بدء الدفع. حاول مرة أخرى.';

  @override
  String get payFailedToLoad => 'تعذّر تحميل الفاتورة';

  @override
  String get payNothingOpen => 'لا شيء على فاتورة هذه الطاولة بعد';

  @override
  String get payWhyClosed => 'هذه الفاتورة مغلقة';

  @override
  String get payWhyClockRunning => 'يمكنك الدفع بعد إيقاف الوقت';

  @override
  String get payWhyEmpty => 'لا شيء على الفاتورة بعد';

  @override
  String get payWhyPaid => 'تم دفع هذه الفاتورة بالكامل';

  @override
  String get payWhyBeingPaid => 'هناك من يدفع المتبقي الآن';

  @override
  String get goesWellWith => 'يُطلب معه';

  @override
  String addSuggestion(String name) {
    return 'هل تضيف $name؟';
  }

  @override
  String get notNow => 'ليس الآن';

  @override
  String get ninjaSending => 'جارٍ الإرسال';

  @override
  String get ninjaEmptyTray => 'طلبك فارغ. اضغط على صنف لإضافته.';

  @override
  String ninjaRemoved(String name) {
    return 'تمت إزالة $name';
  }

  @override
  String get ninjaUndo => 'تراجع';

  @override
  String get ninjaRemove => 'إزالة';

  @override
  String get ninjaMore => 'واحد إضافي';

  @override
  String get ninjaAddNote => 'أضف ملاحظة';

  @override
  String get ninjaUseAllPoints => 'استخدم الكل';

  @override
  String get ninjaBillOpen => 'فاتورتك';

  @override
  String get ninjaTableOpen => 'طاولتك';

  @override
  String get ninjaRoomOpen => 'غرفتك';

  @override
  String get orderStageSent => 'أُرسل';

  @override
  String get orderStageConfirmed => 'تم التأكيد';

  @override
  String get orderStageCancelled => 'أُلغي';

  @override
  String trayItemCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count أصناف',
      two: 'صنفان',
      one: 'صنف واحد',
    );
    return '$_temp0';
  }

  @override
  String ninjaSoldOut(String name) {
    return 'نفد $name حاليًا';
  }

  @override
  String ninjaAdded(String name) {
    return 'تمت إضافة $name';
  }

  @override
  String get ninjaWholeMenu => 'المنيو كامل';

  @override
  String get ninjaBackToCards => 'العودة إلى البطاقات';

  @override
  String get ninjaHintSwipe => 'اسحب للأعلى للمزيد، وجانبيًا لبقية الأقسام';

  @override
  String get ninjaHintZoom => 'اقرص أو اضغط الشبكة لعرض كل شيء';

  @override
  String get ninjaHintHoldAdd => 'اضغط وأضف';

  @override
  String get ninjaUpNext => 'التالي';

  @override
  String ninjaChoose(String name) {
    return 'اختر $name';
  }

  @override
  String get ninjaYourBills => 'فواتيرك';

  @override
  String ninjaMonthVisits(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count زيارات',
      two: 'زيارتان',
      one: 'زيارة واحدة',
    );
    return '$_temp0';
  }

  @override
  String get ninjaThisMonth => 'هذا الشهر';

  @override
  String get bookAllBranches => 'جميع الفروع';

  @override
  String bookMoreBranches(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count فرعًا آخر',
      few: '$count فروع أخرى',
      two: 'فرعان آخران',
      one: 'فرع آخر',
    );
    return '$_temp0';
  }

  @override
  String get bookSearchBranches => 'ابحث عن فرع';

  @override
  String get bookNoBranchFound => 'لا يوجد فرع بهذا الاسم';

  @override
  String bookFreeShort(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count متاحة',
      two: 'مكانان متاحان',
      one: 'مكان متاح',
      zero: 'ممتلئ',
    );
    return '$_temp0';
  }

  @override
  String bookFreeNow(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count أماكن متاحة الآن',
      two: 'مكانان متاحان الآن',
      one: 'مكان واحد متاح الآن',
      zero: 'لا يوجد مكان متاح الآن',
    );
    return '$_temp0';
  }

  @override
  String ninjaYoureIn(String name) {
    return 'أنت في $name';
  }

  @override
  String ninjaRoundCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count طلبات',
      two: 'طلبان',
      one: 'طلب واحد',
    );
    return '$_temp0';
  }

  @override
  String get bookClockRunning => 'الوقت يُحتسب';

  @override
  String get addingToBill => 'تم التأكيد، ويُضاف إلى فاتورتك';

  @override
  String get sent => 'أُرسل';

  @override
  String get tapToCancel => 'اضغط للإلغاء';

  @override
  String get onTheWay => 'في الطريق إليك';

  @override
  String onTheWayBy(String name) {
    return '$name في الطريق إليك';
  }

  @override
  String get requestCancelled => 'أُلغي الطلب';

  @override
  String get requestAlreadyPickedUp => 'هناك من هو في الطريق إليك بالفعل';

  @override
  String get ninjaRateNow => 'سعرك الآن';

  @override
  String get ninjaStaffSwitching => 'الموظفون يحوّلونها';

  @override
  String ninjaRateOnceSwitched(String price) {
    return '$price بعد أن يحوّلها الموظفون';
  }

  @override
  String ninjaSwitchingTo(String option) {
    return 'جارٍ التحويل إلى $option';
  }

  @override
  String get bookStartAt => 'البدء بسعر';

  @override
  String get ninjaHeldFor => 'محجوزة لك';

  @override
  String get ninjaHoldWalkOver => 'تفضّل بالحضور وأظهر هذه الشاشة عند الكاشير';

  @override
  String ninjaHoldFor(String time) {
    return 'الساعة $time';
  }

  @override
  String ninjaHoldRanOut(String name) {
    return 'انتهت مدة الحجز. قد يظل $name محتفظًا به لك.';
  }

  @override
  String get ninjaHideReceipt => 'إخفاء الإيصال';

  @override
  String get ninjaOtherPlaces => 'أماكن أخرى';

  @override
  String get ninjaPlayedWith => 'مع';

  @override
  String get ninjaPlacesRooms => 'الغرف';

  @override
  String get ninjaPlacesTables => 'الطاولات';

  @override
  String get ninjaPlacesStations => 'الألعاب';

  @override
  String get itemNotFound => 'هذا الصنف غير موجود في المنيو';

  @override
  String get ninjaHintTray => 'اسحب للأعلى لعرض طلبك';

  @override
  String get orderSeeBills => 'اعرض الفاتورة';

  @override
  String orderCancelledNote(String name) {
    return 'لم يتمكن $name من قبول هذا الطلب.';
  }

  @override
  String get branchOpen => 'مفتوح';

  @override
  String get branchNotOrdering => 'لا يستقبل الطلبات حاليًا';

  @override
  String get branchClosed => 'مغلق';

  @override
  String get directions => 'الاتجاهات';

  @override
  String get locating => 'جارٍ تحديد موقعك…';

  @override
  String get useMyLocation => 'استخدم موقعي';

  @override
  String get locateMe => 'حدد موقعي';

  @override
  String get locationOff =>
      'خدمة الموقع غير مفعّلة لهذا التطبيق. فعّلها من إعدادات الهاتف.';

  @override
  String get nearestBranchTitle => 'اطلب من الفرع الأقرب إليك';

  @override
  String get nearestBranchBody =>
      'نستخدم موقعك فقط لمعرفة أقرب فرع إليك والمسافة إليه، ليُحضَّر طلبك بالقرب منك. لا نشاركه مع أحد.';

  @override
  String nearestBranchMoved(String name, String distance) {
    return 'تطلب من فرع $name، على بُعد $distance';
  }

  @override
  String get nearestBranchBlocked =>
      'خدمة الموقع غير مفعّلة. فعّلها لنجد الفرع الأقرب إليك.';

  @override
  String get deliveryPinWhy =>
      'استخدم موقعك لوضع العلامة على بابك تمامًا ليصل إليك المندوب.';

  @override
  String get ninjaChangeBranch => 'تغيير الفرع';

  @override
  String get ninjaBranch => 'الفرع';

  @override
  String distanceKm(String value) {
    return '$value كم';
  }

  @override
  String distanceM(String value) {
    return '$value م';
  }

  @override
  String get deliveryModeLabel => 'كيف تستلم طلبك';

  @override
  String get deliveryDeliver => 'توصيل';

  @override
  String get deliveryPickup => 'استلام';

  @override
  String get deliveryAddAddress => 'أضف عنوانك';

  @override
  String get deliveryAddressTitle => 'التوصيل إلى';

  @override
  String get deliveryNewAddress => 'عنوان جديد';

  @override
  String get deliveryEditAddress => 'تعديل العنوان';

  @override
  String get myAddresses => 'عناويني';

  @override
  String get myAddressesEmpty =>
      'لا توجد عناوين بعد. أضف عنوانًا عند طلب التوصيل.';

  @override
  String get deliveryChecking => 'جارٍ التحقق من العنوان…';

  @override
  String get deliveryQuoteFailed => 'تعذّر التحقق من هذا العنوان.';

  @override
  String get deliveryRetry => 'حاول مرة أخرى';

  @override
  String deliveryOutOfRange(String name) {
    return 'لا يوصّل $name إلى هذه المسافة';
  }

  @override
  String deliveryTryBranch(String name, String distance) {
    return 'اطلب من $name، على بُعد $distance';
  }

  @override
  String get deliveryNoBranchReaches => 'لا نوصّل إلى هذا العنوان بعد';

  @override
  String deliveryAboutMinutes(int minutes) {
    return 'حوالي $minutes دقيقة';
  }

  @override
  String deliveryAreaOff(String area) {
    return 'لا نوصّل إلى $area حاليًا.';
  }

  @override
  String pickupFrom(String name) {
    return 'الاستلام من فرع $name';
  }

  @override
  String orderMovedDropped(String name, String items) {
    return 'غير متوفر في فرع $name، فأُزيل من طلبك: $items';
  }

  @override
  String orderMovedRepriced(String name) {
    return 'أصبح طلبك بأسعار فرع $name';
  }

  @override
  String get deliveryFee => 'رسوم التوصيل';

  @override
  String get deliveryFree => 'توصيل مجاني';

  @override
  String deliveryAddMore(String amount) {
    return 'أضف $amount أخرى للتوصيل';
  }

  @override
  String get deliveryMovePin => 'حرّك الخريطة حتى تقع العلامة على بابك';

  @override
  String get deliverySearchAddress => 'ابحث عن شارعك أو منطقتك';

  @override
  String get deliverySearchFailed =>
      'تعذّر العثور على هذا المكان. حرّك الخريطة حتى بابك.';

  @override
  String get deliveryNeedPin => 'حرّك الخريطة حتى بابك، أو استخدم موقعك';

  @override
  String get deliveryStreet => 'المنطقة والشارع';

  @override
  String get deliveryBuilding => 'المبنى';

  @override
  String get deliveryFloor => 'الطابق';

  @override
  String get deliveryApartment => 'الشقة';

  @override
  String get deliveryBuildingShort => 'مبنى';

  @override
  String get deliveryFloorShort => 'طابق';

  @override
  String get deliveryApartmentShort => 'شقة';

  @override
  String get deliveryDirections => 'وصف للمندوب';

  @override
  String get deliveryDirectionsHint => 'معلم قريب، البوابة، أي شيء يساعد';

  @override
  String get deliveryDetails => 'تفاصيل تساعد المندوب';

  @override
  String get deliveryRiderNote => 'ملاحظة للمندوب';

  @override
  String get optional => 'اختياري';

  @override
  String get deliveryPhone => 'رقم هاتف للمندوب';

  @override
  String get deliverySaveAddress => 'التوصيل إلى هنا';

  @override
  String get deliverySaveDetails => 'حفظ العنوان';

  @override
  String get deliveryAdjustPin => 'تعديل موقع العلامة';

  @override
  String get deliveryAddressSaved => 'تم حفظ العنوان';

  @override
  String get deliveryAddressNotSaved => 'لم يُحفظ العنوان. حاول مرة أخرى.';

  @override
  String get deliveryRemoveAddress => 'إزالة هذا العنوان';

  @override
  String get deliveryRemoveConfirm => 'هل تريد إزالة هذا العنوان؟';

  @override
  String get deliveryKeep => 'الإبقاء عليه';

  @override
  String get deliveryRemoveYes => 'إزالة';

  @override
  String get deliveryAddressRemoved => 'تمت إزالة العنوان';

  @override
  String get deliveryAddressNotRemoved =>
      'لم تتم إزالة العنوان. حاول مرة أخرى.';

  @override
  String get deliveryNeedStreet => 'اكتب المنطقة والشارع';

  @override
  String get deliveryNeedPhone => 'رقم يستطيع المندوب الاتصال به';

  @override
  String get mapNotLoaded => 'لم تُحمَّل الخريطة.';

  @override
  String get mapRetry => 'أعد التحميل';

  @override
  String get problemNotDelivering => 'هذا الفرع لا يوصّل حاليًا.';

  @override
  String get problemOutOfRange => 'هذا العنوان خارج منطقة توصيل الفرع.';

  @override
  String get problemAreaOff => 'لا نوصّل إلى هذه المنطقة حاليًا.';

  @override
  String get problemBelowMinimum => 'أضف المزيد قليلًا للتوصيل.';

  @override
  String get problemPinInvalid => 'هذه العلامة ليست نقطة على الخريطة.';

  @override
  String get problemPlaceConflict =>
      'يُرسل الطلب إلى طاولة أو إلى بابك، لا كليهما.';

  @override
  String get problemTooLong => 'جزء من العنوان طويل جدًا. اختصره.';

  @override
  String get orderStagePreparing => 'قيد التحضير';

  @override
  String get orderStageOnTheWay => 'في الطريق';

  @override
  String get orderStageDelivered => 'تم التوصيل';

  @override
  String get orderStageNotDelivered => 'تعذّر التوصيل';

  @override
  String get orderOnTheWayNote => 'في الطريق إليك. ادفع للمندوب عند الباب.';

  @override
  String get orderDeliveredNote => 'تم التوصيل. بالهناء والشفاء!';

  @override
  String orderPreparingNote(String name) {
    return 'تم التأكيد ويُحضّره $name للتوصيل.';
  }

  @override
  String orderOnTheWayRiderNote(String rider) {
    return '$rider في الطريق إليك. ادفع له عند الباب.';
  }

  @override
  String orderNotDeliveredNote(String name) {
    return 'لم يتمكن المندوب من توصيله. سيتواصل معك $name.';
  }

  @override
  String get payAheadLabel => 'طريقة الدفع';

  @override
  String get payAheadOnline => 'الدفع أونلاين';

  @override
  String get payAheadCashDelivery => 'نقدًا عند الاستلام';

  @override
  String get payAheadCashPickup => 'الدفع عند الاستلام';

  @override
  String get payAheadFee => 'رسوم الدفع أونلاين';

  @override
  String payAheadHeld(String name) {
    return 'لن تُخصم البطاقة إلا بعد قبول $name للطلب.';
  }

  @override
  String get payAheadPlace => 'المتابعة إلى الدفع';

  @override
  String get payAheadFinishFromDock =>
      'طلبك بانتظار الدفع: ادفعه من الشريط بالأسفل.';

  @override
  String get payAheadGettingReady => 'جارٍ تجهيز الدفع…';

  @override
  String get payAheadToCheckout => 'جارٍ الانتقال إلى الدفع…';

  @override
  String get payAheadTitle => 'ادفع ثمن طلبك';

  @override
  String payAheadWithin(String time, String name) {
    return 'ادفع خلال $time ليصل الطلب إلى $name.';
  }

  @override
  String get payAheadOutOfTime => 'انتهت مهلة هذا الطلب.';

  @override
  String payAheadPay(String amount) {
    return 'ادفع $amount';
  }

  @override
  String get payAheadCancel => 'إلغاء الطلب';

  @override
  String get payAheadCancelled => 'أُلغي الطلب. لم يُخصم أي مبلغ.';

  @override
  String get payAheadCancelFailed => 'تعذّر إلغاء الطلب';

  @override
  String get payAheadStartFailed => 'تعذّر بدء الدفع';

  @override
  String payAheadPaidNote(String name) {
    return 'وصل طلبك إلى $name.';
  }

  @override
  String payAheadHeldNote(String name) {
    return 'وصل طلبك إلى $name. ستُخصم البطاقة عند قبول الطلب.';
  }

  @override
  String get payAheadFollow => 'تابع طلبك';

  @override
  String get payAheadOrderCancelled => 'أُلغي هذا الطلب';

  @override
  String get payAheadNothingCharged => 'لم يُخصم أي مبلغ.';

  @override
  String get payAheadNotFound => 'تعذّر العثور على هذا الطلب للدفع';

  @override
  String get orderStageAwaitingPayment => 'بانتظار الدفع';

  @override
  String get orderPayNow => 'ادفع الآن';

  @override
  String get dockPay => 'ادفع';

  @override
  String get dockWaiterComing => 'النادل في الطريق';

  @override
  String get orderPaidOnTheWayNote =>
      'في الطريق إليك. الطلب مدفوع، لا شيء تدفعه عند الباب.';

  @override
  String orderPaidOnTheWayRiderNote(String rider) {
    return '$rider في الطريق إليك. الطلب مدفوع، لا شيء تدفعه عند الباب.';
  }

  @override
  String orderPaidCancelledNote(String name) {
    return 'لم يتمكن $name من قبول هذا الطلب. سيُعاد إليك ما دفعته.';
  }

  @override
  String get orderUnpaidCancelledNote => 'أُلغي قبل الدفع. لم يُخصم أي مبلغ.';

  @override
  String get payWhyAtDoor => 'يُدفع للمندوب عند الباب';

  @override
  String get promoOrderNow => 'اطلب الآن';

  @override
  String get promoSeeMenu => 'تصفّح القائمة';

  @override
  String get promoBookNow => 'احجز الآن';

  @override
  String get promoOffers => 'العروض';

  @override
  String get billShowDetails => 'عرض التفاصيل';

  @override
  String get billHideDetails => 'إخفاء التفاصيل';

  @override
  String get guestOrderToCollect => 'ستستلم طلبك من الكاشير';

  @override
  String get orderToCollect => 'ستستلم طلبك من الكاشير';

  @override
  String get deliveryCardPreparing => 'جارٍ تحضير طلبك';

  @override
  String get deliveryCardReady => 'جاهز وسيخرج حالًا';

  @override
  String get deliveryCardOnTheWay => 'طلبك في الطريق إليك';

  @override
  String get deliveryCardNear => 'على وشك الوصول';

  @override
  String get deliveryCardDelivered => 'تم التوصيل';

  @override
  String get deliveryCardNotDelivered => 'لم يتم التوصيل';

  @override
  String deliveryCardOrder(String number) {
    return 'طلب #‏$number';
  }

  @override
  String deliveryCardAbout(String minutes) {
    return 'حوالي $minutes دقيقة';
  }

  @override
  String deliveryCardBringing(String rider) {
    return '$rider سيوصله';
  }

  @override
  String deliveryCardNearRider(String rider) {
    return '$rider على بُعد دقيقة تقريبًا';
  }

  @override
  String get deliveryCardNearNoRider => 'على بُعد دقيقة تقريبًا';

  @override
  String deliveryCardKnows(String rider) {
    return '$rider علم أنك نازل';
  }

  @override
  String get deliveryCardKnowsNoRider => 'علم المندوب أنك نازل';

  @override
  String get deliveryCardEnjoy => 'بالهناء والشفاء! ما رأيك؟';

  @override
  String get deliveryCardCall => 'اتصل بالمندوب';

  @override
  String get deliveryCardComing => 'أنا نازل';

  @override
  String get deliveryCardTold => '✓ علم المندوب';

  @override
  String get deliveryCardRate => 'قيّم طلبك';

  @override
  String deliveryCardCallCafe(String name) {
    return 'اتصل بـ$name';
  }

  @override
  String get deliveryCardDoor => 'باب بيتك';

  @override
  String get deliveryCardMin => 'دقيقة';

  @override
  String get deliveryCardStale => 'افتح التطبيق لآخر تحديث';

  @override
  String get signInWithGoogle => 'تسجيل الدخول بجوجل';

  @override
  String get signInWithApple => 'تسجيل الدخول بأبل';
}
