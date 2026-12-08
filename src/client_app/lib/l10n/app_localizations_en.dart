// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get done => 'Done';

  @override
  String get signIn => 'Sign In';

  @override
  String get register => 'Register';

  @override
  String get signOut => 'Sign Out';

  @override
  String get email => 'Email';

  @override
  String get password => 'Password';

  @override
  String get confirmPassword => 'Confirm Password';

  @override
  String get name => 'Name';

  @override
  String get firstName => 'First name';

  @override
  String get lastName => 'Last name';

  @override
  String get enterEmail => 'Enter your email';

  @override
  String get enterPassword => 'Enter your password';

  @override
  String get createPassword => 'Create a password';

  @override
  String get confirmYourPassword => 'Confirm your password';

  @override
  String get yourDisplayName => 'Your display name';

  @override
  String get orContinueWith => 'or continue with';

  @override
  String get google => 'Google';

  @override
  String get apple => 'Apple';

  @override
  String get dontHaveAccount => 'Don\'t have an account? ';

  @override
  String get alreadyHaveAccount => 'Already have an account? ';

  @override
  String get createAccount => 'Create Account';

  @override
  String get guestUser => 'Guest User';

  @override
  String get enterBothEmailAndPassword =>
      'Please enter both email and password.';

  @override
  String get invalidCredentials =>
      'Invalid email or password. Please try again.';

  @override
  String anErrorOccurred(String error) {
    return 'An error occurred: $error';
  }

  @override
  String get socialSignInFailed => 'Social sign in failed. Please try again.';

  @override
  String get fillAllFields => 'Please fill in all fields.';

  @override
  String get passwordsDontMatch => 'Passwords do not match.';

  @override
  String get passwordTooShort => 'Password must be at least 6 characters.';

  @override
  String get registrationSuccessful =>
      'Registration successful! Please sign in.';

  @override
  String get registrationFailed =>
      'Registration failed. Email may already exist.';

  @override
  String get success => 'Success';

  @override
  String get error => 'Error';

  @override
  String get cancel => 'Cancel';

  @override
  String get delete => 'Delete';

  @override
  String get clear => 'Clear';

  @override
  String get retry => 'Retry';

  @override
  String get join => 'Join';

  @override
  String get close => 'Close';

  @override
  String get menu => 'Menu';

  @override
  String get rooms => 'Book';

  @override
  String get yourRoom => 'Your room';

  @override
  String get yourTable => 'Your table';

  @override
  String get yourStation => 'Your station';

  @override
  String optionRateFormat(String option, String rate) {
    return '$option $rate';
  }

  @override
  String get perHourShort => '/hr';

  @override
  String get startTimeNow => 'Start the time now, don\'t wait for me';

  @override
  String get timeStartsOnConfirm =>
      'The time starts as soon as it\'s confirmed';

  @override
  String switchToOption(String option) {
    return 'Switch to $option';
  }

  @override
  String get switchRequestSent => 'Switch request sent';

  @override
  String get orderHere => 'Order here';

  @override
  String get profile => 'Profile';

  @override
  String get youTab => 'You';

  @override
  String get cart => 'Cart';

  @override
  String get settings => 'Settings';

  @override
  String get searchMenu => 'Search menu...';

  @override
  String get noItemsFound => 'No items match that';

  @override
  String get noItemsAvailable => 'No items available';

  @override
  String failedToLoadMenu(String error) {
    return 'Failed to load menu: $error';
  }

  @override
  String get viewCart => 'View Cart';

  @override
  String get addToCart => 'Add to Cart';

  @override
  String get yourCartIsEmpty => 'Your cart is empty';

  @override
  String get orderNoteOptional => 'Order Note (optional)';

  @override
  String get anySpecialRequests => 'Any special requests';

  @override
  String get useLoyaltyPoints => 'Use points';

  @override
  String get pts => 'pts';

  @override
  String get subtotal => 'Subtotal';

  @override
  String get pointsDiscount => 'Points discount';

  @override
  String get promoCode => 'Promo code';

  @override
  String get apply => 'Apply';

  @override
  String get removePromo => 'Remove code';

  @override
  String get promoDiscount => 'Promo discount';

  @override
  String get promoNotFound => 'Code not found';

  @override
  String get promoNotValidNow => 'Code not valid right now';

  @override
  String get promoUsedUp => 'Code has been used up';

  @override
  String get promoAlreadyUsed => 'You already used this code';

  @override
  String get promoBelowMinimum => 'Order too small for this code';

  @override
  String get total => 'Total';

  @override
  String get placeOrder => 'Place Order';

  @override
  String get clearCart => 'Clear Cart';

  @override
  String get orderPlacedSuccessfully => 'Order placed successfully!';

  @override
  String get failedToPlaceOrder => 'Failed to place order';

  @override
  String noteWithText(String notes) {
    return '$notes';
  }

  @override
  String get yourRating => 'Your rating: ';

  @override
  String get rateThisOrder => 'Rate This Order';

  @override
  String get failedToLoadDetails => 'Failed to load details';

  @override
  String get joinedSession => 'Joined session!';

  @override
  String get failedToLoadRooms => 'Failed to load rooms';

  @override
  String get callWaiter => 'Waiter';

  @override
  String get controller => 'Controller';

  @override
  String get getBill => 'Get Bill';

  @override
  String get waiterNotified => 'Waiter has been notified';

  @override
  String get controllerRequestSent => 'Controller request sent';

  @override
  String get billRequestSent => 'Bill request sent';

  @override
  String get reserved => 'Reserved';

  @override
  String get cancelReservation => 'Cancel Reservation';

  @override
  String get cancelReservationQuestion => 'Cancel Reservation?';

  @override
  String get reservationCancelled => 'Reservation cancelled';

  @override
  String get failedToCancelReservation => 'Failed to cancel reservation';

  @override
  String get allRoomsBusy => 'All rooms are currently busy';

  @override
  String get unsubscribedFromNotifications => 'Unsubscribed from notifications';

  @override
  String get youWillBeNotified => 'You will be notified!';

  @override
  String get failedToSubscribe => 'Failed to subscribe';

  @override
  String get fifteenMinutesToArrive => '10 minutes to arrive';

  @override
  String reserveRoomName(String roomName) {
    return 'Reserve $roomName';
  }

  @override
  String get reserveNow => 'Reserve Now';

  @override
  String get roomReservedSuccess =>
      'Room reserved! You have 10 minutes to arrive.';

  @override
  String get roomReservedSuccessQr => 'Room reserved!';

  @override
  String get failedToReserveRoom => 'Failed to reserve room';

  @override
  String get available => 'Available';

  @override
  String get occupied => 'Occupied';

  @override
  String get maintenance => 'Maintenance';

  @override
  String get statusReserved => 'Reserved';

  @override
  String get statusActive => 'Active';

  @override
  String get statusCompleted => 'Completed';

  @override
  String get statusCancelled => 'Cancelled';

  @override
  String hourlyRateFormat(String rate) {
    return '$rate/hour';
  }

  @override
  String get sessions => 'Sessions';

  @override
  String get previousSessions => 'Previous Sessions';

  @override
  String get favorites => 'Favorites';

  @override
  String get about => 'About';

  @override
  String get poweredBy => 'Powered by';

  @override
  String version(String version) {
    return 'Version $version';
  }

  @override
  String get notifications => 'Notifications';

  @override
  String get orderStatusUpdates => 'Order Status Updates';

  @override
  String get promotionsAndOffers => 'Promotions & Offers';

  @override
  String get appearance => 'Appearance';

  @override
  String get theme => 'Theme';

  @override
  String get account => 'Account';

  @override
  String get changePassword => 'Change Password';

  @override
  String get deleteAccount => 'Delete Account';

  @override
  String get accountDeletedSuccessfully => 'Account deleted successfully';

  @override
  String get failedToDeleteAccount => 'Failed to delete account';

  @override
  String get light => 'Light';

  @override
  String get dark => 'Dark';

  @override
  String get systemDefault => 'System Default';

  @override
  String get language => 'Language';

  @override
  String get english => 'English';

  @override
  String get arabic => 'Arabic';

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
    return 'Base price: $price';
  }

  @override
  String get specialInstructions => 'Special Instructions';

  @override
  String get anySpecialRequestsOptional => 'Any special requests?';

  @override
  String get required => 'Required';

  @override
  String get outOfStock => 'Out of stock';

  @override
  String get loyaltyRewards => 'Loyalty Rewards';

  @override
  String get recentActivity => 'Recent Activity';

  @override
  String get noLoyaltyAccountYet => 'No loyalty account yet';

  @override
  String get noTransactionsYet => 'No transactions yet';

  @override
  String get charge => 'Charge';

  @override
  String get payment => 'Payment';

  @override
  String posReceipt(int number) {
    return 'POS receipt #$number';
  }

  @override
  String posCreditNote(int number) {
    return 'POS credit note #$number';
  }

  @override
  String posTabPayment(int number) {
    return 'Tab payment #$number';
  }

  @override
  String byPerson(String name) {
    return 'by $name';
  }

  @override
  String get today => 'Today';

  @override
  String get yesterday => 'Yesterday';

  @override
  String daysAgo(int days) {
    return '${days}d ago';
  }

  @override
  String get amountDue => 'Amount Due';

  @override
  String get creditBalance => 'Credit Balance';

  @override
  String get transactions => 'Transactions';

  @override
  String get failedToLoadTransactions => 'Failed to load transactions';

  @override
  String failedToLoadFavorites(String error) {
    return 'Failed to load favorites: $error';
  }

  @override
  String get browseMenu => 'Browse Menu';

  @override
  String get joinOurLoyaltyProgram => 'Join our Loyalty Program';

  @override
  String get joinNow => 'Join Now';

  @override
  String get viewHistory => 'View history';

  @override
  String lifetimePoints(String points) {
    return '$points lifetime';
  }

  @override
  String pointsToNextTier(String points, String tier) {
    return '$points pts to $tier';
  }

  @override
  String get rateYourOrder => 'Rate Your Order';

  @override
  String get yourReviewOptional => 'Your Review (optional)';

  @override
  String get shareYourExperience => 'Share your experience...';

  @override
  String get submitRating => 'Submit Rating';

  @override
  String get ratingPoor => 'Poor';

  @override
  String get ratingFair => 'Fair';

  @override
  String get ratingGood => 'Good';

  @override
  String get ratingVeryGood => 'Very Good';

  @override
  String get ratingExcellent => 'Excellent';

  @override
  String get newPassword => 'New Password';

  @override
  String get enterNewPassword => 'Please enter a new password';

  @override
  String get passwordMustBe8Chars => 'Password must be at least 8 characters';

  @override
  String get pleaseConfirmPassword => 'Please confirm your password';

  @override
  String get passwordChangedSuccessfully => 'Password changed successfully';

  @override
  String get failedToChangePassword =>
      'Failed to change password. Please try again.';

  @override
  String get tierBronze => 'BRONZE';

  @override
  String get tierSilver => 'SILVER';

  @override
  String get tierGold => 'GOLD';

  @override
  String get tierPlatinum => 'PLATINUM';

  @override
  String get noFavoritesYet => 'No favorites yet';

  @override
  String get createStrongPassword => 'Create a strong password';

  @override
  String get failedToLoadSessions => 'Failed to load sessions';

  @override
  String get noSessionsYet => 'No sessions yet';

  @override
  String durationLabel(String duration) {
    return '$duration';
  }

  @override
  String get phoneNumber => 'Phone Number';

  @override
  String get enterPhoneNumber => 'Enter your phone number';

  @override
  String get transactionTypePurchase => 'Purchase';

  @override
  String get transactionTypeBonus => 'Bonus';

  @override
  String get transactionTypeReferral => 'Referral';

  @override
  String get transactionTypePromotion => 'Promotion';

  @override
  String get transactionTypeRedemption => 'Redemption';

  @override
  String get transactionTypeAdjustment => 'Adjustment';

  @override
  String pointsEarnedFromOrder(String orderId) {
    return 'Points earned from order #$orderId';
  }

  @override
  String pointsRedeemedForOrder(String orderId) {
    return 'Points redeemed for order #$orderId';
  }

  @override
  String get customizable => 'Customizable';

  @override
  String get failedToJoinSession => 'Failed to join session';

  @override
  String memberCountFormat(int count) {
    return '$count members';
  }

  @override
  String get pleaseWaitBeforeRequest =>
      'Please wait before making another request';

  @override
  String get failedToSendRequest => 'Failed to send request';

  @override
  String get switchToMulti => 'Multi';

  @override
  String get switchToMultiRequestSent => 'Multi request sent';

  @override
  String get switchToSingle => 'Single';

  @override
  String get switchToSingleRequestSent => 'Single request sent';

  @override
  String get leaveSession => 'Leave Room';

  @override
  String get yesLeave => 'Yes, Leave';

  @override
  String get leftSession => 'Left room';

  @override
  String get failedToLeaveSession => 'Failed to leave room';

  @override
  String get updateProfile => 'Update Profile';

  @override
  String get profileUpdatedSuccessfully => 'Profile updated successfully';

  @override
  String get failedToUpdateProfile =>
      'Failed to update profile. Please try again.';

  @override
  String get callUs => 'Call Us';

  @override
  String get mostPopular => 'Most Popular';

  @override
  String get yourUsuals => 'Your usual';

  @override
  String get fastOrder => 'Fast Order';

  @override
  String get fastOrderPlaced => 'Order placed!';

  @override
  String orderItemQuestion(String item) {
    return 'Order $item?';
  }

  @override
  String get confirm => 'Confirm';

  @override
  String get offer => 'Offer';

  @override
  String get specialOffers => 'Special Offers';

  @override
  String get playerModeSingle => 'Single';

  @override
  String get playerModeMulti => 'Multi';

  @override
  String get selectBranch => 'Select Branch';

  @override
  String get cannotSwitchBranchDuringSession =>
      'You can\'t switch branches during an active session';

  @override
  String get scanToJoin => 'Scan to Join';

  @override
  String get alreadyInSession => 'You\'re already in this session';

  @override
  String get reserveThisRoom => 'Reserve';

  @override
  String get invalidQrCode => 'Invalid QR code';

  @override
  String get roomNotAvailable => 'Room not available';

  @override
  String youAreAtTable(String tableName) {
    return 'You\'re at $tableName';
  }

  @override
  String get tableUnavailable => 'This table is not available';

  @override
  String get pointCameraAtRoomOrTableQr =>
      'Point camera at a room or table QR code';

  @override
  String get invalidPhone => 'Please enter a valid phone number.';

  @override
  String get completeYourInfo => 'Complete Your Info';

  @override
  String get orderingUnavailable => 'Ordering is currently unavailable';

  @override
  String get reservationsUnavailable =>
      'Reservations are currently unavailable';

  @override
  String get orderingPausedTitle => 'Not taking orders right now';

  @override
  String get reservationsPausedTitle => 'Not taking bookings right now';

  @override
  String get bookSignInTitle => 'Sign in to book';

  @override
  String get bookSignInBody =>
      'A free account holds a place for you and keeps your bookings together.';

  @override
  String get bookSignInAction => 'Sign in or create an account';

  @override
  String get todaysSessions => 'Today\'s Sessions';

  @override
  String get noSessionsToday => 'No sessions today';

  @override
  String hoursShort(num count) {
    return '${count}h';
  }

  @override
  String minutesShort(int count) {
    return '${count}m';
  }

  @override
  String secondsShort(int count) {
    return '${count}s';
  }

  @override
  String get leaveRoomQuestion => 'Leave room?';

  @override
  String get clearCartQuestion => 'Clear cart?';

  @override
  String get deleteAccountQuestion => 'Delete account?';

  @override
  String get signOutQuestion => 'Sign out?';

  @override
  String get cannotBeUndone => 'Cannot be undone.';

  @override
  String get paid => 'Paid';

  @override
  String get unpaid => 'Unpaid';

  @override
  String get onYourTab => 'On your tab';

  @override
  String get back => 'Back';

  @override
  String get refunded => 'Refunded';

  @override
  String get paidAtTill => 'Paid at the till';

  @override
  String get leftToPay => 'Left to pay';

  @override
  String get voided => 'Voided';

  @override
  String receiptShort(int number) {
    return '#$number';
  }

  @override
  String get receipt => 'Receipt';

  @override
  String receiptNumber(int number) {
    return 'Receipt #$number';
  }

  @override
  String receiptFor(String name) {
    return 'For $name';
  }

  @override
  String get receiptShared => 'Shared';

  @override
  String get receiptUnavailable => 'Receipt unavailable';

  @override
  String serviceCharge(String rate) {
    return 'Service $rate%';
  }

  @override
  String vat(String rate) {
    return 'VAT $rate%';
  }

  @override
  String vatIncluded(String rate) {
    return 'Includes VAT $rate%';
  }

  @override
  String get discount => 'Discount';

  @override
  String get cash => 'Cash';

  @override
  String get card => 'Card';

  @override
  String get instapay => 'InstaPay';

  @override
  String creditNote(int number) {
    return 'Credit note #$number';
  }

  @override
  String get changeDue => 'Change';

  @override
  String taxNumber(String number) {
    return 'Tax no. $number';
  }

  @override
  String get receiptThanks => 'Thank you!';

  @override
  String get receiptDate => 'Date';

  @override
  String get bills => 'Bills';

  @override
  String get earlier => 'Earlier';

  @override
  String get noBillsYet => 'No bills yet';

  @override
  String get failedToLoadBills => 'Couldn\'t load your bills';

  @override
  String get nothingOnYouToday => 'Nothing on you today';

  @override
  String get waitingToBeConfirmed => 'Waiting to be confirmed';

  @override
  String timeSoFar(String place) {
    return '$place time so far';
  }

  @override
  String get atTheCounter => 'At the counter';

  @override
  String get yourRounds => 'Your rounds';

  @override
  String get billTotal => 'Bill total';

  @override
  String billOfCount(int index, int count) {
    return 'Bill $index of $count';
  }

  @override
  String get billPrev => 'Previous bill';

  @override
  String get billNext => 'Next bill';

  @override
  String get paidSeveralWays => 'Paid several ways';

  @override
  String get howWasIt => 'How was it?';

  @override
  String get ratedThanks => 'Thanks for rating!';

  @override
  String haveBusinessCode(String name) {
    return 'Have a code from $name?';
  }

  @override
  String claimTitle(String name) {
    return 'Your account at $name';
  }

  @override
  String claimIntro(String name) {
    return '$name added you at the counter. Add an email and a password to sign in and see your points and orders.';
  }

  @override
  String get claimSubmit => 'Create my account';

  @override
  String get claimDone => 'Your account is ready';

  @override
  String get shareLocationTitle => 'Share your location';

  @override
  String shareLocationAsk(String name) {
    return 'Help $name\'s rider find your door';
  }

  @override
  String get shareLocationWhy =>
      'Tap the button and allow your location. It\'s only used for this delivery.';

  @override
  String get shareLocationButton => 'Share my location';

  @override
  String get shareLocationFinding => 'Finding your location…';

  @override
  String get shareLocationDone => 'Got it, thanks!';

  @override
  String shareLocationDoneHint(String name) {
    return '$name has your location. You can close this page.';
  }

  @override
  String get shareLocationDenied =>
      'Location is blocked for this page. Allow it in your browser\'s settings, then try again.';

  @override
  String get shareLocationUnavailable =>
      'Your phone couldn\'t find where you are. Turn on location and try again.';

  @override
  String get shareLocationFailed => 'That didn\'t go through. Try again.';

  @override
  String shareLocationExpired(String name) {
    return 'This link has run out. Ask $name to send a new one.';
  }

  @override
  String claimExpired(String name) {
    return 'This link has expired. Ask $name for a new one.';
  }

  @override
  String get claimUsed => 'This link was already used. Sign in instead.';

  @override
  String get claimInvalid => 'This link isn\'t valid.';

  @override
  String get claimEmailTaken => 'That email already has an account';

  @override
  String claimIntroChoose(String name) {
    return '$name added you at the counter. Choose how you will sign in to see your points and orders.';
  }

  @override
  String get claimOrEmail => 'or use an email';

  @override
  String get claimSocialTaken =>
      'That account is already a customer here. Try another one, or use an email.';

  @override
  String claimScanOrPaste(String name) {
    return 'Scan the QR code from $name or paste the link';
  }

  @override
  String get claimScan => 'Scan the QR code';

  @override
  String get claimPointCamera => 'Point the camera at the QR code';

  @override
  String get claimPasteLabel => 'Link or code';

  @override
  String claimPasteHint(String name) {
    return 'Paste what $name sent you';
  }

  @override
  String get claimContinue => 'Continue';

  @override
  String get claimTryAnother => 'Use another code';

  @override
  String get claimBadEmail => 'Enter a valid email';

  @override
  String get claimPasswordTooShort => 'Password must be at least 8 characters.';

  @override
  String get claimTooMany => 'Too many tries. Wait a minute and try again.';

  @override
  String get claimFailed => 'Couldn\'t create your account. Try again.';

  @override
  String get payTheBill => 'Pay the bill';

  @override
  String get payPaidSoFar => 'Paid so far';

  @override
  String get payRemaining => 'Remaining';

  @override
  String get payFully => 'Pay fully';

  @override
  String get paySplitBill => 'Split bill';

  @override
  String get payHowToSplit => 'How do you want to split?';

  @override
  String get payForYourItems => 'Pay for your items';

  @override
  String get payDivideEqually => 'Divide equally';

  @override
  String get payCustomAmount => 'Custom amount';

  @override
  String get payPickItems => 'Pick what you\'re paying for';

  @override
  String get payItemTaken => 'Paid';

  @override
  String get paySplitBetween => 'Split between';

  @override
  String get payYouPayFor => 'You pay for';

  @override
  String payPeople(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count people',
      one: '1 person',
    );
    return '$_temp0';
  }

  @override
  String get payAmountHint => 'Amount';

  @override
  String payUpTo(String amount) {
    return 'Up to $amount';
  }

  @override
  String payMoreThanLeft(String amount) {
    return 'That\'s more than is left ($amount)';
  }

  @override
  String get payYourShare => 'Your share';

  @override
  String get payOnlineFee => 'Online payment fee';

  @override
  String get payYouPay => 'You pay';

  @override
  String payConfirm(String amount) {
    return 'Pay $amount';
  }

  @override
  String get paySecureNote => 'You\'ll pay on a secure payment page';

  @override
  String get payShares => 'Payments';

  @override
  String get payYou => 'You';

  @override
  String get payGuest => 'Guest';

  @override
  String get payPaying => 'Paying…';

  @override
  String get payWaiting => 'Waiting for your payment…';

  @override
  String get payWaitingHint =>
      'Finish paying on the page that opened. This updates by itself.';

  @override
  String get payOpenAgain => 'Open the payment page';

  @override
  String get payPaidTitle => 'Paid, thank you!';

  @override
  String payCharged(String amount) {
    return '$amount charged';
  }

  @override
  String get payBillClosed => 'The bill is fully paid.';

  @override
  String get payFailed => 'The payment didn\'t go through';

  @override
  String get payExpired => 'The payment timed out';

  @override
  String get payRefunded => 'This payment was refunded';

  @override
  String get payStillConfirming => 'Still confirming your payment';

  @override
  String get payStillConfirmingHint =>
      'It can take a minute. Your bill updates as soon as it lands.';

  @override
  String get payCheckAgain => 'Check again';

  @override
  String get payTryAgain => 'Try again';

  @override
  String get payCouldNotOpen => 'Couldn\'t open the payment page';

  @override
  String get payCancelShare => 'Cancel';

  @override
  String get payContinueShare => 'Continue';

  @override
  String get payCancelPayment => 'Cancel payment';

  @override
  String get payCancelFailed => 'Couldn\'t cancel the payment';

  @override
  String get payFailedToStart => 'Couldn\'t start the payment. Try again.';

  @override
  String get payFailedToLoad => 'Couldn\'t load the bill';

  @override
  String get payNothingOpen => 'Nothing is on this table\'s bill yet';

  @override
  String get payWhyClosed => 'This bill is closed';

  @override
  String get payWhyClockRunning => 'You can pay once the time is stopped';

  @override
  String get payWhyEmpty => 'Nothing on the bill yet';

  @override
  String get payWhyPaid => 'This bill is fully paid';

  @override
  String get payWhyBeingPaid => 'Someone is paying the rest right now';

  @override
  String get goesWellWith => 'Goes well with';

  @override
  String addSuggestion(String name) {
    return 'Add $name?';
  }

  @override
  String get notNow => 'Not now';

  @override
  String get ninjaYourOrder => 'Your order';

  @override
  String get ninjaOrder => 'Order';

  @override
  String get ninjaSending => 'Sending';

  @override
  String get ninjaEmptyTray => 'Your order is empty. Tap an item to add it.';

  @override
  String ninjaRemoved(String name) {
    return '$name removed';
  }

  @override
  String get ninjaUndo => 'Undo';

  @override
  String get ninjaRemove => 'Remove';

  @override
  String get ninjaLess => 'One less';

  @override
  String get ninjaMore => 'One more';

  @override
  String get ninjaAddNote => 'Add a note';

  @override
  String get ninjaUseAllPoints => 'Use all';

  @override
  String ninjaPointsOf(String balance) {
    return 'of $balance';
  }

  @override
  String get ninjaBillOpen => 'Your bill';

  @override
  String get ninjaTableOpen => 'Your table';

  @override
  String get ninjaRoomOpen => 'Your room';

  @override
  String get orderStageSent => 'Sent';

  @override
  String get orderStageConfirmed => 'Confirmed';

  @override
  String get orderStageCancelled => 'Cancelled';

  @override
  String trayItemCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count items',
      one: '1 item',
    );
    return '$_temp0';
  }

  @override
  String ninjaSoldOut(String name) {
    return '$name is sold out right now';
  }

  @override
  String ninjaAdded(String name) {
    return '$name added';
  }

  @override
  String get ninjaWholeMenu => 'Whole menu';

  @override
  String get ninjaBackToCards => 'Back to the cards';

  @override
  String get ninjaHintSwipe =>
      'Swipe up for more, sideways for other categories';

  @override
  String get ninjaHintZoom => 'Pinch or tap the grid to see everything';

  @override
  String get ninjaHintHoldAdd => 'Hold to add';

  @override
  String get ninjaUpNext => 'Up next';

  @override
  String get ninjaOptional => 'Optional';

  @override
  String ninjaChoose(String name) {
    return 'Choose $name';
  }

  @override
  String get unavailable => 'Unavailable';

  @override
  String get ninjaYourBills => 'Your bills';

  @override
  String ninjaMonthVisits(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count visits',
      one: '1 visit',
    );
    return '$_temp0';
  }

  @override
  String get ninjaThisMonth => 'this month';

  @override
  String get yourBalance => 'Your balance';

  @override
  String get bookAllBranches => 'All branches';

  @override
  String bookMoreBranches(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count more',
      one: '1 more',
    );
    return '$_temp0';
  }

  @override
  String get bookSearchBranches => 'Search branches';

  @override
  String get bookNoBranchFound => 'No branch by that name';

  @override
  String bookFreeShort(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count free',
      zero: 'Full',
    );
    return '$_temp0';
  }

  @override
  String bookFreeNow(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count free now',
      one: '1 free now',
      zero: 'Nothing free right now',
    );
    return '$_temp0';
  }

  @override
  String ninjaYoureIn(String name) {
    return 'You\'re in $name';
  }

  @override
  String ninjaRoundCount(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count rounds',
      one: '1 round',
    );
    return '$_temp0';
  }

  @override
  String get ninjaOpenBill => 'Receipt';

  @override
  String get bookClockRunning => 'Clock running';

  @override
  String get addingToBill => 'Confirmed, adding to your bill';

  @override
  String get sent => 'Sent';

  @override
  String get tapToCancel => 'Tap to cancel';

  @override
  String get onTheWay => 'On the way';

  @override
  String onTheWayBy(String name) {
    return '$name is on the way';
  }

  @override
  String get requestCancelled => 'Request cancelled';

  @override
  String get requestAlreadyPickedUp => 'Someone is already on the way';

  @override
  String get ninjaRateNow => 'Your rate now';

  @override
  String get ninjaStaffSwitching => 'The staff are switching it';

  @override
  String ninjaRateOnceSwitched(String price) {
    return '$price once the staff switch it';
  }

  @override
  String ninjaSwitchingTo(String option) {
    return 'Switching to $option';
  }

  @override
  String get bookStartAt => 'Start at';

  @override
  String get ninjaHeldFor => 'Held for you';

  @override
  String get ninjaHoldWalkOver => 'Walk over and show this at the counter';

  @override
  String ninjaHoldFor(String time) {
    return 'For $time';
  }

  @override
  String ninjaHoldRanOut(String name) {
    return 'Your hold ran out. $name may still have it for you.';
  }

  @override
  String get ninjaHideReceipt => 'Hide the receipt';

  @override
  String get ninjaOtherPlaces => 'Other places';

  @override
  String get ninjaPlayedWith => 'With';

  @override
  String get ninjaPlacesRooms => 'Rooms';

  @override
  String get ninjaPlacesTables => 'Tables';

  @override
  String get ninjaPlacesStations => 'Stations';

  @override
  String get itemNotFound => 'This item isn\'t on the menu';

  @override
  String get ninjaHintTray => 'Drag up to see your order';

  @override
  String get orderSeeBills => 'See your bill';

  @override
  String orderCancelledNote(String name) {
    return '$name could not take this order.';
  }

  @override
  String get branchOpen => 'Open';

  @override
  String get branchNotOrdering => 'Not taking orders now';

  @override
  String get branchClosed => 'Closed';

  @override
  String get directions => 'Directions';

  @override
  String get locating => 'Finding you…';

  @override
  String get useMyLocation => 'Use my location';

  @override
  String get locateMe => 'Find me';

  @override
  String get locationOff =>
      'Location is off for this app. Turn it on in your phone\'s settings.';

  @override
  String get nearestBranchTitle => 'Order from the branch nearest you';

  @override
  String get nearestBranchBody =>
      'We use your location only to find your closest branch and how far it is, so your order is made close to you. It is never shared.';

  @override
  String nearestBranchMoved(String name, String distance) {
    return 'Ordering from $name, $distance away';
  }

  @override
  String get nearestBranchBlocked =>
      'Location is off. Turn it on to find the branch nearest you.';

  @override
  String get deliveryPinWhy =>
      'Use your location to put the marker right on your door, so the rider finds you.';

  @override
  String get ninjaChangeBranch => 'Change branch';

  @override
  String get ninjaBranch => 'Branch';

  @override
  String distanceKm(String value) {
    return '$value km';
  }

  @override
  String distanceM(String value) {
    return '$value m';
  }

  @override
  String get deliveryModeLabel => 'How you get it';

  @override
  String get deliveryDeliver => 'Delivery';

  @override
  String get deliveryPickup => 'Pickup';

  @override
  String get deliveryAddAddress => 'Add your address';

  @override
  String get deliveryAddressTitle => 'Deliver to';

  @override
  String get deliveryNewAddress => 'New address';

  @override
  String get deliveryEditAddress => 'Edit address';

  @override
  String get myAddresses => 'My addresses';

  @override
  String get myAddressesEmpty =>
      'No addresses yet. Add one when you order for delivery.';

  @override
  String get deliveryChecking => 'Checking the address…';

  @override
  String get deliveryQuoteFailed => 'Couldn\'t check this address.';

  @override
  String get deliveryRetry => 'Try again';

  @override
  String deliveryOutOfRange(String name) {
    return '$name doesn\'t deliver this far';
  }

  @override
  String deliveryTryBranch(String name, String distance) {
    return 'Order from $name, $distance away';
  }

  @override
  String get deliveryNoBranchReaches => 'We don\'t deliver to this address yet';

  @override
  String deliveryAboutMinutes(int minutes) {
    return 'about $minutes min';
  }

  @override
  String deliveryAreaOff(String area) {
    return 'We\'re not delivering to $area right now.';
  }

  @override
  String pickupFrom(String name) {
    return 'Pick up from $name';
  }

  @override
  String orderMovedDropped(String name, String items) {
    return 'Not served at $name, taken out of your order: $items';
  }

  @override
  String orderMovedRepriced(String name) {
    return 'Your order now has $name\'s prices';
  }

  @override
  String get deliveryFee => 'Delivery fee';

  @override
  String get deliveryFree => 'Free delivery';

  @override
  String deliveryAddMore(String amount) {
    return 'Add $amount more for delivery';
  }

  @override
  String get deliveryMovePin => 'Move the map to put the marker on your door';

  @override
  String get deliverySearchAddress => 'Search for your street or area';

  @override
  String get deliverySearchFailed =>
      'Couldn\'t find that place. Move the map to your door.';

  @override
  String get deliveryNeedPin =>
      'Move the map to your door, or use your location';

  @override
  String get deliveryStreet => 'Area and street';

  @override
  String get deliveryBuilding => 'Building';

  @override
  String get deliveryFloor => 'Floor';

  @override
  String get deliveryApartment => 'Apartment';

  @override
  String get deliveryBuildingShort => 'Bldg';

  @override
  String get deliveryFloorShort => 'Floor';

  @override
  String get deliveryApartmentShort => 'Apt';

  @override
  String get deliveryDirections => 'Directions for the rider';

  @override
  String get deliveryDirectionsHint =>
      'A landmark, the gate, anything that helps';

  @override
  String get deliveryDetails => 'Details that help the rider';

  @override
  String get deliveryRiderNote => 'Note for the rider';

  @override
  String get optional => 'Optional';

  @override
  String get deliveryPhone => 'Phone for the rider';

  @override
  String get deliverySaveAddress => 'Deliver here';

  @override
  String get deliverySaveDetails => 'Save address';

  @override
  String get deliveryAdjustPin => 'Adjust marker';

  @override
  String get deliveryAddressSaved => 'Address saved';

  @override
  String get deliveryAddressNotSaved => 'The address wasn\'t saved. Try again.';

  @override
  String get deliveryRemoveAddress => 'Remove this address';

  @override
  String get deliveryRemoveConfirm => 'Remove this address?';

  @override
  String get deliveryKeep => 'Keep it';

  @override
  String get deliveryRemoveYes => 'Remove';

  @override
  String get deliveryAddressRemoved => 'Address removed';

  @override
  String get deliveryAddressNotRemoved =>
      'The address wasn\'t removed. Try again.';

  @override
  String get deliveryNeedStreet => 'Say the area and street';

  @override
  String get deliveryNeedPhone => 'A phone number the rider can call';

  @override
  String get mapNotLoaded => 'The map didn\'t load.';

  @override
  String get mapRetry => 'Load it again';

  @override
  String get problemNotDelivering => 'This branch isn\'t delivering right now.';

  @override
  String get problemOutOfRange =>
      'This address is outside the branch\'s delivery area.';

  @override
  String get problemAreaOff => 'We\'re not delivering to this area right now.';

  @override
  String get problemBelowMinimum => 'Add a little more for delivery.';

  @override
  String get problemPinInvalid => 'That marker isn\'t a point on the map.';

  @override
  String get problemPlaceConflict =>
      'An order goes to a table or to your door, not both.';

  @override
  String get problemTooLong => 'Part of the address is too long. Shorten it.';

  @override
  String get orderStagePreparing => 'Being made';

  @override
  String get orderStageOnTheWay => 'On its way';

  @override
  String get orderStageDelivered => 'Delivered';

  @override
  String get orderStageNotDelivered => 'Couldn\'t be delivered';

  @override
  String get orderOnTheWayNote =>
      'On its way to you. Pay the rider at the door.';

  @override
  String get orderDeliveredNote => 'Delivered. Enjoy!';

  @override
  String orderPreparingNote(String name) {
    return 'Confirmed. $name is making it for delivery.';
  }

  @override
  String orderOnTheWayRiderNote(String rider) {
    return '$rider is on the way to you. Pay them at the door.';
  }

  @override
  String orderNotDeliveredNote(String name) {
    return 'The rider couldn\'t deliver it. $name will be in touch.';
  }

  @override
  String get payAheadLabel => 'How you pay';

  @override
  String get payAheadOnline => 'Pay online';

  @override
  String get payAheadCashDelivery => 'Cash on delivery';

  @override
  String get payAheadCashPickup => 'Pay at pickup';

  @override
  String get payAheadFee => 'Online payment fee';

  @override
  String payAheadHeld(String name) {
    return 'Your card is only charged once $name accepts the order.';
  }

  @override
  String get payAheadPlace => 'Continue to pay';

  @override
  String get payAheadFinishFromDock =>
      'Your order is waiting for its payment: pay it from the bar below.';

  @override
  String get payAheadGettingReady => 'Getting your payment ready…';

  @override
  String get payAheadToCheckout => 'Taking you to pay…';

  @override
  String get payAheadTitle => 'Pay for your order';

  @override
  String payAheadWithin(String time, String name) {
    return 'Pay within $time to send it to $name.';
  }

  @override
  String get payAheadOutOfTime => 'Time\'s up for this order.';

  @override
  String payAheadPay(String amount) {
    return 'Pay $amount';
  }

  @override
  String get payAheadCancel => 'Cancel order';

  @override
  String get payAheadCancelled => 'Order cancelled. Nothing was charged.';

  @override
  String get payAheadCancelFailed => 'Couldn\'t cancel the order';

  @override
  String get payAheadStartFailed => 'Couldn\'t start the payment';

  @override
  String payAheadPaidNote(String name) {
    return '$name has your order.';
  }

  @override
  String payAheadHeldNote(String name) {
    return '$name has your order. Your card is charged once they accept it.';
  }

  @override
  String get payAheadFollow => 'Follow your order';

  @override
  String get payAheadOrderCancelled => 'This order was cancelled';

  @override
  String get payAheadNothingCharged => 'Nothing was charged.';

  @override
  String get payAheadNotFound => 'We couldn\'t find this order to pay';

  @override
  String get orderStageAwaitingPayment => 'Waiting for payment';

  @override
  String get orderPayNow => 'Pay now';

  @override
  String get dockPay => 'Pay';

  @override
  String get dockWaiterComing => 'The waiter is on the way';

  @override
  String get orderPaidOnTheWayNote =>
      'On its way to you. It is paid: nothing to pay at the door.';

  @override
  String orderPaidOnTheWayRiderNote(String rider) {
    return '$rider is on the way to you. It is paid: nothing to pay at the door.';
  }

  @override
  String orderPaidCancelledNote(String name) {
    return '$name could not take this order. What you paid goes back to you.';
  }

  @override
  String get orderUnpaidCancelledNote =>
      'Cancelled before it was paid. Nothing was charged.';

  @override
  String get payWhyAtDoor => 'Paid to the rider at the door';

  @override
  String get promoOrderNow => 'Order now';

  @override
  String get promoSeeMenu => 'See the menu';

  @override
  String get promoBookNow => 'Book now';

  @override
  String get promoOffers => 'Offers';

  @override
  String get billShowDetails => 'Show details';

  @override
  String get billHideDetails => 'Hide details';

  @override
  String get guestOrderToCollect => 'You\'ll collect your order at the counter';

  @override
  String get orderToCollect => 'You\'ll collect your order at the counter';

  @override
  String get deliveryCardPreparing => 'Preparing your order';

  @override
  String get deliveryCardReady => 'Ready, leaving soon';

  @override
  String get deliveryCardOnTheWay => 'On the way to you';

  @override
  String get deliveryCardNear => 'Almost there';

  @override
  String get deliveryCardDelivered => 'Delivered';

  @override
  String get deliveryCardNotDelivered => 'Not delivered';

  @override
  String deliveryCardOrder(String number) {
    return 'Order #$number';
  }

  @override
  String deliveryCardAbout(String minutes) {
    return 'about $minutes min';
  }

  @override
  String deliveryCardBringing(String rider) {
    return '$rider is bringing it';
  }

  @override
  String deliveryCardNearRider(String rider) {
    return '$rider is about a minute away';
  }

  @override
  String get deliveryCardNearNoRider => 'About a minute away';

  @override
  String deliveryCardKnows(String rider) {
    return '$rider knows you are coming down';
  }

  @override
  String get deliveryCardKnowsNoRider => 'The rider knows you are coming down';

  @override
  String get deliveryCardEnjoy => 'Enjoy! How was it?';

  @override
  String get deliveryCardCall => 'Call rider';

  @override
  String get deliveryCardComing => 'I\'m coming down';

  @override
  String get deliveryCardTold => '✓ Rider told';

  @override
  String get deliveryCardRate => 'Rate your order';

  @override
  String deliveryCardCallCafe(String name) {
    return 'Call $name';
  }

  @override
  String get deliveryCardDoor => 'Your door';

  @override
  String get deliveryCardMin => 'min';

  @override
  String get deliveryCardStale => 'Open the app for the latest';

  @override
  String get dockCallRider => 'Call';

  @override
  String get dockCallWaiter => 'Call waiter';

  @override
  String dockAboutMinutes(int n) {
    return 'about $n min';
  }

  @override
  String get phoneSignInButton => 'Continue with my phone number';

  @override
  String get phoneSignInTitle => 'Your mobile number?';

  @override
  String get phoneSignInHint =>
      'We\'ll text you a code. No password, no email.';

  @override
  String get phoneSignInSend => 'Send the code';

  @override
  String get phoneSignInCodeTitle => 'Enter the code';

  @override
  String get phoneSignInCodeHint => 'We sent it to';

  @override
  String get phoneSignInContinue => 'Continue';

  @override
  String get phoneSignInResend => 'Send another code';

  @override
  String phoneSignInResendIn(int s) {
    return 'Send another in ${s}s';
  }

  @override
  String get signInOr => 'or';

  @override
  String get phoneSignInChange => 'Change the number';

  @override
  String get phoneSignInNameTitle => 'What\'s your name?';

  @override
  String get phoneSignInNameHint =>
      'So we can call you when your order is ready.';

  @override
  String get phoneSignInNameMissing => 'Write your first and last name.';

  @override
  String get phoneSignInUnavailable =>
      'We can\'t send a code to this number yet. Sign in another way.';

  @override
  String get phoneSignInInvalid => 'That isn\'t a mobile number here.';

  @override
  String get phoneSignInTooSoon =>
      'A code went out a moment ago. Wait a minute before asking for another.';

  @override
  String get phoneSignInTooMany =>
      'Too many codes were sent to this number. Try again in an hour.';

  @override
  String get phoneSignInCodeWrong => 'That isn\'t the code. Try again.';

  @override
  String get phoneSignInCodeGone =>
      'That code is no longer good. Ask for another.';

  @override
  String get phoneSignInFailed => 'Couldn\'t sign you in. Try again.';

  @override
  String get phoneProveTitle => 'Confirm your mobile number';

  @override
  String get phoneProveHint => 'We\'ll send a code to it on WhatsApp, once.';

  @override
  String get phoneSignInTaken =>
      'This number already has an account. Sign out and sign in with the number.';

  @override
  String get signInWithGoogle => 'Continue with Google';

  @override
  String get signInWithApple => 'Continue with Apple';
}
