import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_ar.dart';
import 'app_localizations_en.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('ar'),
    Locale('ar', '001'),
    Locale('en'),
  ];

  /// No description provided for @done.
  ///
  /// In en, this message translates to:
  /// **'Done'**
  String get done;

  /// No description provided for @signIn.
  ///
  /// In en, this message translates to:
  /// **'Sign In'**
  String get signIn;

  /// No description provided for @register.
  ///
  /// In en, this message translates to:
  /// **'Register'**
  String get register;

  /// No description provided for @signOut.
  ///
  /// In en, this message translates to:
  /// **'Sign Out'**
  String get signOut;

  /// No description provided for @email.
  ///
  /// In en, this message translates to:
  /// **'Email'**
  String get email;

  /// No description provided for @password.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get password;

  /// No description provided for @confirmPassword.
  ///
  /// In en, this message translates to:
  /// **'Confirm Password'**
  String get confirmPassword;

  /// No description provided for @name.
  ///
  /// In en, this message translates to:
  /// **'Name'**
  String get name;

  /// No description provided for @firstName.
  ///
  /// In en, this message translates to:
  /// **'First name'**
  String get firstName;

  /// No description provided for @lastName.
  ///
  /// In en, this message translates to:
  /// **'Last name'**
  String get lastName;

  /// No description provided for @enterEmail.
  ///
  /// In en, this message translates to:
  /// **'Enter your email'**
  String get enterEmail;

  /// No description provided for @enterPassword.
  ///
  /// In en, this message translates to:
  /// **'Enter your password'**
  String get enterPassword;

  /// No description provided for @createPassword.
  ///
  /// In en, this message translates to:
  /// **'Create a password'**
  String get createPassword;

  /// No description provided for @confirmYourPassword.
  ///
  /// In en, this message translates to:
  /// **'Confirm your password'**
  String get confirmYourPassword;

  /// No description provided for @yourDisplayName.
  ///
  /// In en, this message translates to:
  /// **'Your display name'**
  String get yourDisplayName;

  /// No description provided for @orContinueWith.
  ///
  /// In en, this message translates to:
  /// **'or continue with'**
  String get orContinueWith;

  /// No description provided for @google.
  ///
  /// In en, this message translates to:
  /// **'Google'**
  String get google;

  /// No description provided for @apple.
  ///
  /// In en, this message translates to:
  /// **'Apple'**
  String get apple;

  /// No description provided for @dontHaveAccount.
  ///
  /// In en, this message translates to:
  /// **'Don\'t have an account? '**
  String get dontHaveAccount;

  /// No description provided for @alreadyHaveAccount.
  ///
  /// In en, this message translates to:
  /// **'Already have an account? '**
  String get alreadyHaveAccount;

  /// No description provided for @createAccount.
  ///
  /// In en, this message translates to:
  /// **'Create Account'**
  String get createAccount;

  /// No description provided for @guestUser.
  ///
  /// In en, this message translates to:
  /// **'Guest User'**
  String get guestUser;

  /// No description provided for @enterBothEmailAndPassword.
  ///
  /// In en, this message translates to:
  /// **'Please enter both email and password.'**
  String get enterBothEmailAndPassword;

  /// No description provided for @invalidCredentials.
  ///
  /// In en, this message translates to:
  /// **'Invalid email or password. Please try again.'**
  String get invalidCredentials;

  /// No description provided for @anErrorOccurred.
  ///
  /// In en, this message translates to:
  /// **'An error occurred: {error}'**
  String anErrorOccurred(String error);

  /// No description provided for @socialSignInFailed.
  ///
  /// In en, this message translates to:
  /// **'Social sign in failed. Please try again.'**
  String get socialSignInFailed;

  /// No description provided for @fillAllFields.
  ///
  /// In en, this message translates to:
  /// **'Please fill in all fields.'**
  String get fillAllFields;

  /// No description provided for @passwordsDontMatch.
  ///
  /// In en, this message translates to:
  /// **'Passwords do not match.'**
  String get passwordsDontMatch;

  /// No description provided for @passwordTooShort.
  ///
  /// In en, this message translates to:
  /// **'Password must be at least 6 characters.'**
  String get passwordTooShort;

  /// No description provided for @registrationSuccessful.
  ///
  /// In en, this message translates to:
  /// **'Registration successful! Please sign in.'**
  String get registrationSuccessful;

  /// No description provided for @registrationFailed.
  ///
  /// In en, this message translates to:
  /// **'Registration failed. Email may already exist.'**
  String get registrationFailed;

  /// No description provided for @success.
  ///
  /// In en, this message translates to:
  /// **'Success'**
  String get success;

  /// No description provided for @error.
  ///
  /// In en, this message translates to:
  /// **'Error'**
  String get error;

  /// No description provided for @cancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get cancel;

  /// No description provided for @delete.
  ///
  /// In en, this message translates to:
  /// **'Delete'**
  String get delete;

  /// No description provided for @clear.
  ///
  /// In en, this message translates to:
  /// **'Clear'**
  String get clear;

  /// No description provided for @retry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get retry;

  /// No description provided for @join.
  ///
  /// In en, this message translates to:
  /// **'Join'**
  String get join;

  /// No description provided for @close.
  ///
  /// In en, this message translates to:
  /// **'Close'**
  String get close;

  /// No description provided for @menu.
  ///
  /// In en, this message translates to:
  /// **'Menu'**
  String get menu;

  /// No description provided for @rooms.
  ///
  /// In en, this message translates to:
  /// **'Book'**
  String get rooms;

  /// No description provided for @yourRoom.
  ///
  /// In en, this message translates to:
  /// **'Your room'**
  String get yourRoom;

  /// No description provided for @yourTable.
  ///
  /// In en, this message translates to:
  /// **'Your table'**
  String get yourTable;

  /// No description provided for @yourStation.
  ///
  /// In en, this message translates to:
  /// **'Your station'**
  String get yourStation;

  /// No description provided for @optionRateFormat.
  ///
  /// In en, this message translates to:
  /// **'{option} {rate}'**
  String optionRateFormat(String option, String rate);

  /// No description provided for @perHourShort.
  ///
  /// In en, this message translates to:
  /// **'/hr'**
  String get perHourShort;

  /// No description provided for @startTimeNow.
  ///
  /// In en, this message translates to:
  /// **'Start the time now, don\'t wait for me'**
  String get startTimeNow;

  /// No description provided for @timeStartsOnConfirm.
  ///
  /// In en, this message translates to:
  /// **'The time starts as soon as it\'s confirmed'**
  String get timeStartsOnConfirm;

  /// No description provided for @switchToOption.
  ///
  /// In en, this message translates to:
  /// **'Switch to {option}'**
  String switchToOption(String option);

  /// No description provided for @switchRequestSent.
  ///
  /// In en, this message translates to:
  /// **'Switch request sent'**
  String get switchRequestSent;

  /// No description provided for @orderHere.
  ///
  /// In en, this message translates to:
  /// **'Order here'**
  String get orderHere;

  /// No description provided for @profile.
  ///
  /// In en, this message translates to:
  /// **'Profile'**
  String get profile;

  /// No description provided for @youTab.
  ///
  /// In en, this message translates to:
  /// **'You'**
  String get youTab;

  /// No description provided for @cart.
  ///
  /// In en, this message translates to:
  /// **'Cart'**
  String get cart;

  /// No description provided for @settings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get settings;

  /// No description provided for @searchMenu.
  ///
  /// In en, this message translates to:
  /// **'Search menu...'**
  String get searchMenu;

  /// No description provided for @noItemsFound.
  ///
  /// In en, this message translates to:
  /// **'No items match that'**
  String get noItemsFound;

  /// No description provided for @noItemsAvailable.
  ///
  /// In en, this message translates to:
  /// **'No items available'**
  String get noItemsAvailable;

  /// No description provided for @failedToLoadMenu.
  ///
  /// In en, this message translates to:
  /// **'Failed to load menu: {error}'**
  String failedToLoadMenu(String error);

  /// No description provided for @viewCart.
  ///
  /// In en, this message translates to:
  /// **'View Cart'**
  String get viewCart;

  /// No description provided for @addToCart.
  ///
  /// In en, this message translates to:
  /// **'Add to Cart'**
  String get addToCart;

  /// No description provided for @yourCartIsEmpty.
  ///
  /// In en, this message translates to:
  /// **'Your cart is empty'**
  String get yourCartIsEmpty;

  /// No description provided for @orderNoteOptional.
  ///
  /// In en, this message translates to:
  /// **'Order Note (optional)'**
  String get orderNoteOptional;

  /// No description provided for @anySpecialRequests.
  ///
  /// In en, this message translates to:
  /// **'Any special requests'**
  String get anySpecialRequests;

  /// No description provided for @useLoyaltyPoints.
  ///
  /// In en, this message translates to:
  /// **'Use points'**
  String get useLoyaltyPoints;

  /// No description provided for @pts.
  ///
  /// In en, this message translates to:
  /// **'pts'**
  String get pts;

  /// No description provided for @subtotal.
  ///
  /// In en, this message translates to:
  /// **'Subtotal'**
  String get subtotal;

  /// No description provided for @pointsDiscount.
  ///
  /// In en, this message translates to:
  /// **'Points discount'**
  String get pointsDiscount;

  /// No description provided for @promoCode.
  ///
  /// In en, this message translates to:
  /// **'Promo code'**
  String get promoCode;

  /// No description provided for @apply.
  ///
  /// In en, this message translates to:
  /// **'Apply'**
  String get apply;

  /// No description provided for @removePromo.
  ///
  /// In en, this message translates to:
  /// **'Remove code'**
  String get removePromo;

  /// No description provided for @promoDiscount.
  ///
  /// In en, this message translates to:
  /// **'Promo discount'**
  String get promoDiscount;

  /// No description provided for @promoNotFound.
  ///
  /// In en, this message translates to:
  /// **'Code not found'**
  String get promoNotFound;

  /// No description provided for @promoNotValidNow.
  ///
  /// In en, this message translates to:
  /// **'Code not valid right now'**
  String get promoNotValidNow;

  /// No description provided for @promoUsedUp.
  ///
  /// In en, this message translates to:
  /// **'Code has been used up'**
  String get promoUsedUp;

  /// No description provided for @promoAlreadyUsed.
  ///
  /// In en, this message translates to:
  /// **'You already used this code'**
  String get promoAlreadyUsed;

  /// No description provided for @promoBelowMinimum.
  ///
  /// In en, this message translates to:
  /// **'Order too small for this code'**
  String get promoBelowMinimum;

  /// No description provided for @total.
  ///
  /// In en, this message translates to:
  /// **'Total'**
  String get total;

  /// No description provided for @placeOrder.
  ///
  /// In en, this message translates to:
  /// **'Place Order'**
  String get placeOrder;

  /// No description provided for @clearCart.
  ///
  /// In en, this message translates to:
  /// **'Clear Cart'**
  String get clearCart;

  /// No description provided for @orderPlacedSuccessfully.
  ///
  /// In en, this message translates to:
  /// **'Order placed successfully!'**
  String get orderPlacedSuccessfully;

  /// No description provided for @failedToPlaceOrder.
  ///
  /// In en, this message translates to:
  /// **'Failed to place order'**
  String get failedToPlaceOrder;

  /// No description provided for @noteWithText.
  ///
  /// In en, this message translates to:
  /// **'{notes}'**
  String noteWithText(String notes);

  /// No description provided for @yourRating.
  ///
  /// In en, this message translates to:
  /// **'Your rating: '**
  String get yourRating;

  /// No description provided for @rateThisOrder.
  ///
  /// In en, this message translates to:
  /// **'Rate This Order'**
  String get rateThisOrder;

  /// No description provided for @failedToLoadDetails.
  ///
  /// In en, this message translates to:
  /// **'Failed to load details'**
  String get failedToLoadDetails;

  /// No description provided for @joinedSession.
  ///
  /// In en, this message translates to:
  /// **'Joined session!'**
  String get joinedSession;

  /// No description provided for @failedToLoadRooms.
  ///
  /// In en, this message translates to:
  /// **'Failed to load rooms'**
  String get failedToLoadRooms;

  /// No description provided for @callWaiter.
  ///
  /// In en, this message translates to:
  /// **'Waiter'**
  String get callWaiter;

  /// No description provided for @controller.
  ///
  /// In en, this message translates to:
  /// **'Controller'**
  String get controller;

  /// No description provided for @getBill.
  ///
  /// In en, this message translates to:
  /// **'Get Bill'**
  String get getBill;

  /// No description provided for @waiterNotified.
  ///
  /// In en, this message translates to:
  /// **'Waiter has been notified'**
  String get waiterNotified;

  /// No description provided for @controllerRequestSent.
  ///
  /// In en, this message translates to:
  /// **'Controller request sent'**
  String get controllerRequestSent;

  /// No description provided for @billRequestSent.
  ///
  /// In en, this message translates to:
  /// **'Bill request sent'**
  String get billRequestSent;

  /// No description provided for @reserved.
  ///
  /// In en, this message translates to:
  /// **'Reserved'**
  String get reserved;

  /// No description provided for @cancelReservation.
  ///
  /// In en, this message translates to:
  /// **'Cancel Reservation'**
  String get cancelReservation;

  /// No description provided for @cancelReservationQuestion.
  ///
  /// In en, this message translates to:
  /// **'Cancel Reservation?'**
  String get cancelReservationQuestion;

  /// No description provided for @reservationCancelled.
  ///
  /// In en, this message translates to:
  /// **'Reservation cancelled'**
  String get reservationCancelled;

  /// No description provided for @failedToCancelReservation.
  ///
  /// In en, this message translates to:
  /// **'Failed to cancel reservation'**
  String get failedToCancelReservation;

  /// No description provided for @allRoomsBusy.
  ///
  /// In en, this message translates to:
  /// **'All rooms are currently busy'**
  String get allRoomsBusy;

  /// No description provided for @unsubscribedFromNotifications.
  ///
  /// In en, this message translates to:
  /// **'Unsubscribed from notifications'**
  String get unsubscribedFromNotifications;

  /// No description provided for @youWillBeNotified.
  ///
  /// In en, this message translates to:
  /// **'You will be notified!'**
  String get youWillBeNotified;

  /// No description provided for @failedToSubscribe.
  ///
  /// In en, this message translates to:
  /// **'Failed to subscribe'**
  String get failedToSubscribe;

  /// No description provided for @fifteenMinutesToArrive.
  ///
  /// In en, this message translates to:
  /// **'10 minutes to arrive'**
  String get fifteenMinutesToArrive;

  /// No description provided for @reserveRoomName.
  ///
  /// In en, this message translates to:
  /// **'Reserve {roomName}'**
  String reserveRoomName(String roomName);

  /// No description provided for @reserveNow.
  ///
  /// In en, this message translates to:
  /// **'Reserve Now'**
  String get reserveNow;

  /// No description provided for @roomReservedSuccess.
  ///
  /// In en, this message translates to:
  /// **'Room reserved! You have 10 minutes to arrive.'**
  String get roomReservedSuccess;

  /// No description provided for @roomReservedSuccessQr.
  ///
  /// In en, this message translates to:
  /// **'Room reserved!'**
  String get roomReservedSuccessQr;

  /// No description provided for @failedToReserveRoom.
  ///
  /// In en, this message translates to:
  /// **'Failed to reserve room'**
  String get failedToReserveRoom;

  /// No description provided for @available.
  ///
  /// In en, this message translates to:
  /// **'Available'**
  String get available;

  /// No description provided for @occupied.
  ///
  /// In en, this message translates to:
  /// **'Occupied'**
  String get occupied;

  /// No description provided for @maintenance.
  ///
  /// In en, this message translates to:
  /// **'Maintenance'**
  String get maintenance;

  /// No description provided for @statusReserved.
  ///
  /// In en, this message translates to:
  /// **'Reserved'**
  String get statusReserved;

  /// No description provided for @statusActive.
  ///
  /// In en, this message translates to:
  /// **'Active'**
  String get statusActive;

  /// No description provided for @statusCompleted.
  ///
  /// In en, this message translates to:
  /// **'Completed'**
  String get statusCompleted;

  /// No description provided for @statusCancelled.
  ///
  /// In en, this message translates to:
  /// **'Cancelled'**
  String get statusCancelled;

  /// No description provided for @hourlyRateFormat.
  ///
  /// In en, this message translates to:
  /// **'{rate}/hour'**
  String hourlyRateFormat(String rate);

  /// No description provided for @sessions.
  ///
  /// In en, this message translates to:
  /// **'Sessions'**
  String get sessions;

  /// No description provided for @previousSessions.
  ///
  /// In en, this message translates to:
  /// **'Previous Sessions'**
  String get previousSessions;

  /// No description provided for @favorites.
  ///
  /// In en, this message translates to:
  /// **'Favorites'**
  String get favorites;

  /// No description provided for @about.
  ///
  /// In en, this message translates to:
  /// **'About'**
  String get about;

  /// No description provided for @poweredBy.
  ///
  /// In en, this message translates to:
  /// **'Powered by'**
  String get poweredBy;

  /// No description provided for @version.
  ///
  /// In en, this message translates to:
  /// **'Version {version}'**
  String version(String version);

  /// No description provided for @notifications.
  ///
  /// In en, this message translates to:
  /// **'Notifications'**
  String get notifications;

  /// No description provided for @orderStatusUpdates.
  ///
  /// In en, this message translates to:
  /// **'Order Status Updates'**
  String get orderStatusUpdates;

  /// No description provided for @promotionsAndOffers.
  ///
  /// In en, this message translates to:
  /// **'Promotions & Offers'**
  String get promotionsAndOffers;

  /// No description provided for @appearance.
  ///
  /// In en, this message translates to:
  /// **'Appearance'**
  String get appearance;

  /// No description provided for @theme.
  ///
  /// In en, this message translates to:
  /// **'Theme'**
  String get theme;

  /// No description provided for @account.
  ///
  /// In en, this message translates to:
  /// **'Account'**
  String get account;

  /// No description provided for @changePassword.
  ///
  /// In en, this message translates to:
  /// **'Change Password'**
  String get changePassword;

  /// No description provided for @deleteAccount.
  ///
  /// In en, this message translates to:
  /// **'Delete Account'**
  String get deleteAccount;

  /// No description provided for @accountDeletedSuccessfully.
  ///
  /// In en, this message translates to:
  /// **'Account deleted successfully'**
  String get accountDeletedSuccessfully;

  /// No description provided for @failedToDeleteAccount.
  ///
  /// In en, this message translates to:
  /// **'Failed to delete account'**
  String get failedToDeleteAccount;

  /// No description provided for @light.
  ///
  /// In en, this message translates to:
  /// **'Light'**
  String get light;

  /// No description provided for @dark.
  ///
  /// In en, this message translates to:
  /// **'Dark'**
  String get dark;

  /// No description provided for @systemDefault.
  ///
  /// In en, this message translates to:
  /// **'System Default'**
  String get systemDefault;

  /// No description provided for @language.
  ///
  /// In en, this message translates to:
  /// **'Language'**
  String get language;

  /// No description provided for @english.
  ///
  /// In en, this message translates to:
  /// **'English'**
  String get english;

  /// No description provided for @arabic.
  ///
  /// In en, this message translates to:
  /// **'Arabic'**
  String get arabic;

  /// No description provided for @priceAdjustmentPlus.
  ///
  /// In en, this message translates to:
  /// **'(+{price})'**
  String priceAdjustmentPlus(String price);

  /// No description provided for @priceAdjustmentMinus.
  ///
  /// In en, this message translates to:
  /// **'(-{price})'**
  String priceAdjustmentMinus(String price);

  /// No description provided for @basePrice.
  ///
  /// In en, this message translates to:
  /// **'Base price: {price}'**
  String basePrice(String price);

  /// No description provided for @specialInstructions.
  ///
  /// In en, this message translates to:
  /// **'Special Instructions'**
  String get specialInstructions;

  /// No description provided for @anySpecialRequestsOptional.
  ///
  /// In en, this message translates to:
  /// **'Any special requests?'**
  String get anySpecialRequestsOptional;

  /// No description provided for @required.
  ///
  /// In en, this message translates to:
  /// **'Required'**
  String get required;

  /// No description provided for @outOfStock.
  ///
  /// In en, this message translates to:
  /// **'Out of stock'**
  String get outOfStock;

  /// No description provided for @loyaltyRewards.
  ///
  /// In en, this message translates to:
  /// **'Loyalty Rewards'**
  String get loyaltyRewards;

  /// No description provided for @recentActivity.
  ///
  /// In en, this message translates to:
  /// **'Recent Activity'**
  String get recentActivity;

  /// No description provided for @noLoyaltyAccountYet.
  ///
  /// In en, this message translates to:
  /// **'No loyalty account yet'**
  String get noLoyaltyAccountYet;

  /// No description provided for @noTransactionsYet.
  ///
  /// In en, this message translates to:
  /// **'No transactions yet'**
  String get noTransactionsYet;

  /// No description provided for @charge.
  ///
  /// In en, this message translates to:
  /// **'Charge'**
  String get charge;

  /// No description provided for @payment.
  ///
  /// In en, this message translates to:
  /// **'Payment'**
  String get payment;

  /// No description provided for @posReceipt.
  ///
  /// In en, this message translates to:
  /// **'POS receipt #{number}'**
  String posReceipt(int number);

  /// No description provided for @posCreditNote.
  ///
  /// In en, this message translates to:
  /// **'POS credit note #{number}'**
  String posCreditNote(int number);

  /// No description provided for @posTabPayment.
  ///
  /// In en, this message translates to:
  /// **'Tab payment #{number}'**
  String posTabPayment(int number);

  /// No description provided for @byPerson.
  ///
  /// In en, this message translates to:
  /// **'by {name}'**
  String byPerson(String name);

  /// No description provided for @today.
  ///
  /// In en, this message translates to:
  /// **'Today'**
  String get today;

  /// No description provided for @yesterday.
  ///
  /// In en, this message translates to:
  /// **'Yesterday'**
  String get yesterday;

  /// No description provided for @daysAgo.
  ///
  /// In en, this message translates to:
  /// **'{days}d ago'**
  String daysAgo(int days);

  /// No description provided for @amountDue.
  ///
  /// In en, this message translates to:
  /// **'Amount Due'**
  String get amountDue;

  /// No description provided for @creditBalance.
  ///
  /// In en, this message translates to:
  /// **'Credit Balance'**
  String get creditBalance;

  /// No description provided for @transactions.
  ///
  /// In en, this message translates to:
  /// **'Transactions'**
  String get transactions;

  /// No description provided for @failedToLoadTransactions.
  ///
  /// In en, this message translates to:
  /// **'Failed to load transactions'**
  String get failedToLoadTransactions;

  /// No description provided for @failedToLoadFavorites.
  ///
  /// In en, this message translates to:
  /// **'Failed to load favorites: {error}'**
  String failedToLoadFavorites(String error);

  /// No description provided for @browseMenu.
  ///
  /// In en, this message translates to:
  /// **'Browse Menu'**
  String get browseMenu;

  /// No description provided for @joinOurLoyaltyProgram.
  ///
  /// In en, this message translates to:
  /// **'Join our Loyalty Program'**
  String get joinOurLoyaltyProgram;

  /// No description provided for @joinNow.
  ///
  /// In en, this message translates to:
  /// **'Join Now'**
  String get joinNow;

  /// No description provided for @viewHistory.
  ///
  /// In en, this message translates to:
  /// **'View history'**
  String get viewHistory;

  /// No description provided for @lifetimePoints.
  ///
  /// In en, this message translates to:
  /// **'{points} lifetime'**
  String lifetimePoints(String points);

  /// No description provided for @pointsToNextTier.
  ///
  /// In en, this message translates to:
  /// **'{points} pts to {tier}'**
  String pointsToNextTier(String points, String tier);

  /// No description provided for @rateYourOrder.
  ///
  /// In en, this message translates to:
  /// **'Rate Your Order'**
  String get rateYourOrder;

  /// No description provided for @yourReviewOptional.
  ///
  /// In en, this message translates to:
  /// **'Your Review (optional)'**
  String get yourReviewOptional;

  /// No description provided for @shareYourExperience.
  ///
  /// In en, this message translates to:
  /// **'Share your experience...'**
  String get shareYourExperience;

  /// No description provided for @submitRating.
  ///
  /// In en, this message translates to:
  /// **'Submit Rating'**
  String get submitRating;

  /// No description provided for @ratingPoor.
  ///
  /// In en, this message translates to:
  /// **'Poor'**
  String get ratingPoor;

  /// No description provided for @ratingFair.
  ///
  /// In en, this message translates to:
  /// **'Fair'**
  String get ratingFair;

  /// No description provided for @ratingGood.
  ///
  /// In en, this message translates to:
  /// **'Good'**
  String get ratingGood;

  /// No description provided for @ratingVeryGood.
  ///
  /// In en, this message translates to:
  /// **'Very Good'**
  String get ratingVeryGood;

  /// No description provided for @ratingExcellent.
  ///
  /// In en, this message translates to:
  /// **'Excellent'**
  String get ratingExcellent;

  /// No description provided for @newPassword.
  ///
  /// In en, this message translates to:
  /// **'New Password'**
  String get newPassword;

  /// No description provided for @enterNewPassword.
  ///
  /// In en, this message translates to:
  /// **'Please enter a new password'**
  String get enterNewPassword;

  /// No description provided for @passwordMustBe8Chars.
  ///
  /// In en, this message translates to:
  /// **'Password must be at least 8 characters'**
  String get passwordMustBe8Chars;

  /// No description provided for @pleaseConfirmPassword.
  ///
  /// In en, this message translates to:
  /// **'Please confirm your password'**
  String get pleaseConfirmPassword;

  /// No description provided for @passwordChangedSuccessfully.
  ///
  /// In en, this message translates to:
  /// **'Password changed successfully'**
  String get passwordChangedSuccessfully;

  /// No description provided for @failedToChangePassword.
  ///
  /// In en, this message translates to:
  /// **'Failed to change password. Please try again.'**
  String get failedToChangePassword;

  /// No description provided for @tierBronze.
  ///
  /// In en, this message translates to:
  /// **'BRONZE'**
  String get tierBronze;

  /// No description provided for @tierSilver.
  ///
  /// In en, this message translates to:
  /// **'SILVER'**
  String get tierSilver;

  /// No description provided for @tierGold.
  ///
  /// In en, this message translates to:
  /// **'GOLD'**
  String get tierGold;

  /// No description provided for @tierPlatinum.
  ///
  /// In en, this message translates to:
  /// **'PLATINUM'**
  String get tierPlatinum;

  /// No description provided for @noFavoritesYet.
  ///
  /// In en, this message translates to:
  /// **'No favorites yet'**
  String get noFavoritesYet;

  /// No description provided for @createStrongPassword.
  ///
  /// In en, this message translates to:
  /// **'Create a strong password'**
  String get createStrongPassword;

  /// No description provided for @failedToLoadSessions.
  ///
  /// In en, this message translates to:
  /// **'Failed to load sessions'**
  String get failedToLoadSessions;

  /// No description provided for @noSessionsYet.
  ///
  /// In en, this message translates to:
  /// **'No sessions yet'**
  String get noSessionsYet;

  /// No description provided for @durationLabel.
  ///
  /// In en, this message translates to:
  /// **'{duration}'**
  String durationLabel(String duration);

  /// No description provided for @phoneNumber.
  ///
  /// In en, this message translates to:
  /// **'Phone Number'**
  String get phoneNumber;

  /// No description provided for @enterPhoneNumber.
  ///
  /// In en, this message translates to:
  /// **'Enter your phone number'**
  String get enterPhoneNumber;

  /// No description provided for @transactionTypePurchase.
  ///
  /// In en, this message translates to:
  /// **'Purchase'**
  String get transactionTypePurchase;

  /// No description provided for @transactionTypeBonus.
  ///
  /// In en, this message translates to:
  /// **'Bonus'**
  String get transactionTypeBonus;

  /// No description provided for @transactionTypeReferral.
  ///
  /// In en, this message translates to:
  /// **'Referral'**
  String get transactionTypeReferral;

  /// No description provided for @transactionTypePromotion.
  ///
  /// In en, this message translates to:
  /// **'Promotion'**
  String get transactionTypePromotion;

  /// No description provided for @transactionTypeRedemption.
  ///
  /// In en, this message translates to:
  /// **'Redemption'**
  String get transactionTypeRedemption;

  /// No description provided for @transactionTypeAdjustment.
  ///
  /// In en, this message translates to:
  /// **'Adjustment'**
  String get transactionTypeAdjustment;

  /// No description provided for @pointsEarnedFromOrder.
  ///
  /// In en, this message translates to:
  /// **'Points earned from order #{orderId}'**
  String pointsEarnedFromOrder(String orderId);

  /// No description provided for @pointsRedeemedForOrder.
  ///
  /// In en, this message translates to:
  /// **'Points redeemed for order #{orderId}'**
  String pointsRedeemedForOrder(String orderId);

  /// No description provided for @customizable.
  ///
  /// In en, this message translates to:
  /// **'Customizable'**
  String get customizable;

  /// No description provided for @failedToJoinSession.
  ///
  /// In en, this message translates to:
  /// **'Failed to join session'**
  String get failedToJoinSession;

  /// No description provided for @memberCountFormat.
  ///
  /// In en, this message translates to:
  /// **'{count} members'**
  String memberCountFormat(int count);

  /// No description provided for @pleaseWaitBeforeRequest.
  ///
  /// In en, this message translates to:
  /// **'Please wait before making another request'**
  String get pleaseWaitBeforeRequest;

  /// No description provided for @failedToSendRequest.
  ///
  /// In en, this message translates to:
  /// **'Failed to send request'**
  String get failedToSendRequest;

  /// No description provided for @switchToMulti.
  ///
  /// In en, this message translates to:
  /// **'Multi'**
  String get switchToMulti;

  /// No description provided for @switchToMultiRequestSent.
  ///
  /// In en, this message translates to:
  /// **'Multi request sent'**
  String get switchToMultiRequestSent;

  /// No description provided for @switchToSingle.
  ///
  /// In en, this message translates to:
  /// **'Single'**
  String get switchToSingle;

  /// No description provided for @switchToSingleRequestSent.
  ///
  /// In en, this message translates to:
  /// **'Single request sent'**
  String get switchToSingleRequestSent;

  /// No description provided for @leaveSession.
  ///
  /// In en, this message translates to:
  /// **'Leave Room'**
  String get leaveSession;

  /// No description provided for @yesLeave.
  ///
  /// In en, this message translates to:
  /// **'Yes, Leave'**
  String get yesLeave;

  /// No description provided for @leftSession.
  ///
  /// In en, this message translates to:
  /// **'Left room'**
  String get leftSession;

  /// No description provided for @failedToLeaveSession.
  ///
  /// In en, this message translates to:
  /// **'Failed to leave room'**
  String get failedToLeaveSession;

  /// No description provided for @updateProfile.
  ///
  /// In en, this message translates to:
  /// **'Update Profile'**
  String get updateProfile;

  /// No description provided for @profileUpdatedSuccessfully.
  ///
  /// In en, this message translates to:
  /// **'Profile updated successfully'**
  String get profileUpdatedSuccessfully;

  /// No description provided for @failedToUpdateProfile.
  ///
  /// In en, this message translates to:
  /// **'Failed to update profile. Please try again.'**
  String get failedToUpdateProfile;

  /// No description provided for @callUs.
  ///
  /// In en, this message translates to:
  /// **'Call Us'**
  String get callUs;

  /// No description provided for @mostPopular.
  ///
  /// In en, this message translates to:
  /// **'Most Popular'**
  String get mostPopular;

  /// No description provided for @yourUsuals.
  ///
  /// In en, this message translates to:
  /// **'Your usual'**
  String get yourUsuals;

  /// No description provided for @fastOrder.
  ///
  /// In en, this message translates to:
  /// **'Fast Order'**
  String get fastOrder;

  /// No description provided for @fastOrderPlaced.
  ///
  /// In en, this message translates to:
  /// **'Order placed!'**
  String get fastOrderPlaced;

  /// No description provided for @orderItemQuestion.
  ///
  /// In en, this message translates to:
  /// **'Order {item}?'**
  String orderItemQuestion(String item);

  /// No description provided for @confirm.
  ///
  /// In en, this message translates to:
  /// **'Confirm'**
  String get confirm;

  /// No description provided for @offer.
  ///
  /// In en, this message translates to:
  /// **'Offer'**
  String get offer;

  /// No description provided for @specialOffers.
  ///
  /// In en, this message translates to:
  /// **'Special Offers'**
  String get specialOffers;

  /// No description provided for @playerModeSingle.
  ///
  /// In en, this message translates to:
  /// **'Single'**
  String get playerModeSingle;

  /// No description provided for @playerModeMulti.
  ///
  /// In en, this message translates to:
  /// **'Multi'**
  String get playerModeMulti;

  /// No description provided for @selectBranch.
  ///
  /// In en, this message translates to:
  /// **'Select Branch'**
  String get selectBranch;

  /// No description provided for @cannotSwitchBranchDuringSession.
  ///
  /// In en, this message translates to:
  /// **'You can\'t switch branches during an active session'**
  String get cannotSwitchBranchDuringSession;

  /// No description provided for @scanToJoin.
  ///
  /// In en, this message translates to:
  /// **'Scan to Join'**
  String get scanToJoin;

  /// No description provided for @alreadyInSession.
  ///
  /// In en, this message translates to:
  /// **'You\'re already in this session'**
  String get alreadyInSession;

  /// No description provided for @reserveThisRoom.
  ///
  /// In en, this message translates to:
  /// **'Reserve'**
  String get reserveThisRoom;

  /// No description provided for @invalidQrCode.
  ///
  /// In en, this message translates to:
  /// **'Invalid QR code'**
  String get invalidQrCode;

  /// No description provided for @roomNotAvailable.
  ///
  /// In en, this message translates to:
  /// **'Room not available'**
  String get roomNotAvailable;

  /// No description provided for @youAreAtTable.
  ///
  /// In en, this message translates to:
  /// **'You\'re at {tableName}'**
  String youAreAtTable(String tableName);

  /// No description provided for @tableUnavailable.
  ///
  /// In en, this message translates to:
  /// **'This table is not available'**
  String get tableUnavailable;

  /// No description provided for @pointCameraAtRoomOrTableQr.
  ///
  /// In en, this message translates to:
  /// **'Point camera at a room or table QR code'**
  String get pointCameraAtRoomOrTableQr;

  /// No description provided for @invalidPhone.
  ///
  /// In en, this message translates to:
  /// **'Please enter a valid phone number.'**
  String get invalidPhone;

  /// No description provided for @completeYourInfo.
  ///
  /// In en, this message translates to:
  /// **'Complete Your Info'**
  String get completeYourInfo;

  /// No description provided for @orderingUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Ordering is currently unavailable'**
  String get orderingUnavailable;

  /// No description provided for @reservationsUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Reservations are currently unavailable'**
  String get reservationsUnavailable;

  /// No description provided for @orderingPausedTitle.
  ///
  /// In en, this message translates to:
  /// **'Not taking orders right now'**
  String get orderingPausedTitle;

  /// No description provided for @reservationsPausedTitle.
  ///
  /// In en, this message translates to:
  /// **'Not taking bookings right now'**
  String get reservationsPausedTitle;

  /// No description provided for @bookSignInTitle.
  ///
  /// In en, this message translates to:
  /// **'Sign in to book'**
  String get bookSignInTitle;

  /// No description provided for @bookSignInBody.
  ///
  /// In en, this message translates to:
  /// **'A free account holds a place for you and keeps your bookings together.'**
  String get bookSignInBody;

  /// No description provided for @bookSignInAction.
  ///
  /// In en, this message translates to:
  /// **'Sign in or create an account'**
  String get bookSignInAction;

  /// No description provided for @todaysSessions.
  ///
  /// In en, this message translates to:
  /// **'Today\'s Sessions'**
  String get todaysSessions;

  /// No description provided for @noSessionsToday.
  ///
  /// In en, this message translates to:
  /// **'No sessions today'**
  String get noSessionsToday;

  /// No description provided for @hoursShort.
  ///
  /// In en, this message translates to:
  /// **'{count}h'**
  String hoursShort(num count);

  /// No description provided for @minutesShort.
  ///
  /// In en, this message translates to:
  /// **'{count}m'**
  String minutesShort(int count);

  /// No description provided for @secondsShort.
  ///
  /// In en, this message translates to:
  /// **'{count}s'**
  String secondsShort(int count);

  /// No description provided for @leaveRoomQuestion.
  ///
  /// In en, this message translates to:
  /// **'Leave room?'**
  String get leaveRoomQuestion;

  /// No description provided for @clearCartQuestion.
  ///
  /// In en, this message translates to:
  /// **'Clear cart?'**
  String get clearCartQuestion;

  /// No description provided for @deleteAccountQuestion.
  ///
  /// In en, this message translates to:
  /// **'Delete account?'**
  String get deleteAccountQuestion;

  /// No description provided for @signOutQuestion.
  ///
  /// In en, this message translates to:
  /// **'Sign out?'**
  String get signOutQuestion;

  /// No description provided for @cannotBeUndone.
  ///
  /// In en, this message translates to:
  /// **'Cannot be undone.'**
  String get cannotBeUndone;

  /// No description provided for @paid.
  ///
  /// In en, this message translates to:
  /// **'Paid'**
  String get paid;

  /// No description provided for @unpaid.
  ///
  /// In en, this message translates to:
  /// **'Unpaid'**
  String get unpaid;

  /// No description provided for @onYourTab.
  ///
  /// In en, this message translates to:
  /// **'On your tab'**
  String get onYourTab;

  /// No description provided for @back.
  ///
  /// In en, this message translates to:
  /// **'Back'**
  String get back;

  /// No description provided for @refunded.
  ///
  /// In en, this message translates to:
  /// **'Refunded'**
  String get refunded;

  /// No description provided for @paidAtTill.
  ///
  /// In en, this message translates to:
  /// **'Paid at the till'**
  String get paidAtTill;

  /// No description provided for @leftToPay.
  ///
  /// In en, this message translates to:
  /// **'Left to pay'**
  String get leftToPay;

  /// No description provided for @voided.
  ///
  /// In en, this message translates to:
  /// **'Voided'**
  String get voided;

  /// No description provided for @receiptShort.
  ///
  /// In en, this message translates to:
  /// **'#{number}'**
  String receiptShort(int number);

  /// No description provided for @receipt.
  ///
  /// In en, this message translates to:
  /// **'Receipt'**
  String get receipt;

  /// No description provided for @receiptNumber.
  ///
  /// In en, this message translates to:
  /// **'Receipt #{number}'**
  String receiptNumber(int number);

  /// No description provided for @receiptFor.
  ///
  /// In en, this message translates to:
  /// **'For {name}'**
  String receiptFor(String name);

  /// No description provided for @receiptShared.
  ///
  /// In en, this message translates to:
  /// **'Shared'**
  String get receiptShared;

  /// No description provided for @receiptUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Receipt unavailable'**
  String get receiptUnavailable;

  /// No description provided for @serviceCharge.
  ///
  /// In en, this message translates to:
  /// **'Service {rate}%'**
  String serviceCharge(String rate);

  /// No description provided for @vat.
  ///
  /// In en, this message translates to:
  /// **'VAT {rate}%'**
  String vat(String rate);

  /// No description provided for @vatIncluded.
  ///
  /// In en, this message translates to:
  /// **'Includes VAT {rate}%'**
  String vatIncluded(String rate);

  /// No description provided for @discount.
  ///
  /// In en, this message translates to:
  /// **'Discount'**
  String get discount;

  /// No description provided for @cash.
  ///
  /// In en, this message translates to:
  /// **'Cash'**
  String get cash;

  /// No description provided for @card.
  ///
  /// In en, this message translates to:
  /// **'Card'**
  String get card;

  /// No description provided for @instapay.
  ///
  /// In en, this message translates to:
  /// **'InstaPay'**
  String get instapay;

  /// No description provided for @creditNote.
  ///
  /// In en, this message translates to:
  /// **'Credit note #{number}'**
  String creditNote(int number);

  /// No description provided for @changeDue.
  ///
  /// In en, this message translates to:
  /// **'Change'**
  String get changeDue;

  /// No description provided for @taxNumber.
  ///
  /// In en, this message translates to:
  /// **'Tax no. {number}'**
  String taxNumber(String number);

  /// No description provided for @receiptThanks.
  ///
  /// In en, this message translates to:
  /// **'Thank you!'**
  String get receiptThanks;

  /// No description provided for @receiptDate.
  ///
  /// In en, this message translates to:
  /// **'Date'**
  String get receiptDate;

  /// No description provided for @bills.
  ///
  /// In en, this message translates to:
  /// **'Bills'**
  String get bills;

  /// No description provided for @earlier.
  ///
  /// In en, this message translates to:
  /// **'Earlier'**
  String get earlier;

  /// No description provided for @noBillsYet.
  ///
  /// In en, this message translates to:
  /// **'No bills yet'**
  String get noBillsYet;

  /// No description provided for @failedToLoadBills.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load your bills'**
  String get failedToLoadBills;

  /// No description provided for @nothingOnYouToday.
  ///
  /// In en, this message translates to:
  /// **'Nothing on you today'**
  String get nothingOnYouToday;

  /// No description provided for @waitingToBeConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Waiting to be confirmed'**
  String get waitingToBeConfirmed;

  /// No description provided for @timeSoFar.
  ///
  /// In en, this message translates to:
  /// **'{place} time so far'**
  String timeSoFar(String place);

  /// No description provided for @atTheCounter.
  ///
  /// In en, this message translates to:
  /// **'At the counter'**
  String get atTheCounter;

  /// No description provided for @yourRounds.
  ///
  /// In en, this message translates to:
  /// **'Your rounds'**
  String get yourRounds;

  /// No description provided for @billTotal.
  ///
  /// In en, this message translates to:
  /// **'Bill total'**
  String get billTotal;

  /// No description provided for @billOfCount.
  ///
  /// In en, this message translates to:
  /// **'Bill {index} of {count}'**
  String billOfCount(int index, int count);

  /// No description provided for @billPrev.
  ///
  /// In en, this message translates to:
  /// **'Previous bill'**
  String get billPrev;

  /// No description provided for @billNext.
  ///
  /// In en, this message translates to:
  /// **'Next bill'**
  String get billNext;

  /// No description provided for @paidSeveralWays.
  ///
  /// In en, this message translates to:
  /// **'Paid several ways'**
  String get paidSeveralWays;

  /// No description provided for @howWasIt.
  ///
  /// In en, this message translates to:
  /// **'How was it?'**
  String get howWasIt;

  /// No description provided for @ratedThanks.
  ///
  /// In en, this message translates to:
  /// **'Thanks for rating!'**
  String get ratedThanks;

  /// No description provided for @haveBusinessCode.
  ///
  /// In en, this message translates to:
  /// **'Have a code from {name}?'**
  String haveBusinessCode(String name);

  /// No description provided for @claimTitle.
  ///
  /// In en, this message translates to:
  /// **'Your account at {name}'**
  String claimTitle(String name);

  /// No description provided for @claimIntro.
  ///
  /// In en, this message translates to:
  /// **'{name} added you at the counter. Add an email and a password to sign in and see your points and orders.'**
  String claimIntro(String name);

  /// No description provided for @claimSubmit.
  ///
  /// In en, this message translates to:
  /// **'Create my account'**
  String get claimSubmit;

  /// No description provided for @claimDone.
  ///
  /// In en, this message translates to:
  /// **'Your account is ready'**
  String get claimDone;

  /// No description provided for @shareLocationTitle.
  ///
  /// In en, this message translates to:
  /// **'Share your location'**
  String get shareLocationTitle;

  /// No description provided for @shareLocationAsk.
  ///
  /// In en, this message translates to:
  /// **'Help {name}\'s rider find your door'**
  String shareLocationAsk(String name);

  /// No description provided for @shareLocationWhy.
  ///
  /// In en, this message translates to:
  /// **'Tap the button and allow your location. It\'s only used for this delivery.'**
  String get shareLocationWhy;

  /// No description provided for @shareLocationButton.
  ///
  /// In en, this message translates to:
  /// **'Share my location'**
  String get shareLocationButton;

  /// No description provided for @shareLocationFinding.
  ///
  /// In en, this message translates to:
  /// **'Finding your location…'**
  String get shareLocationFinding;

  /// No description provided for @shareLocationDone.
  ///
  /// In en, this message translates to:
  /// **'Got it, thanks!'**
  String get shareLocationDone;

  /// No description provided for @shareLocationDoneHint.
  ///
  /// In en, this message translates to:
  /// **'{name} has your location. You can close this page.'**
  String shareLocationDoneHint(String name);

  /// No description provided for @shareLocationDenied.
  ///
  /// In en, this message translates to:
  /// **'Location is blocked for this page. Allow it in your browser\'s settings, then try again.'**
  String get shareLocationDenied;

  /// No description provided for @shareLocationUnavailable.
  ///
  /// In en, this message translates to:
  /// **'Your phone couldn\'t find where you are. Turn on location and try again.'**
  String get shareLocationUnavailable;

  /// No description provided for @shareLocationFailed.
  ///
  /// In en, this message translates to:
  /// **'That didn\'t go through. Try again.'**
  String get shareLocationFailed;

  /// No description provided for @shareLocationExpired.
  ///
  /// In en, this message translates to:
  /// **'This link has run out. Ask {name} to send a new one.'**
  String shareLocationExpired(String name);

  /// No description provided for @claimExpired.
  ///
  /// In en, this message translates to:
  /// **'This link has expired. Ask {name} for a new one.'**
  String claimExpired(String name);

  /// No description provided for @claimUsed.
  ///
  /// In en, this message translates to:
  /// **'This link was already used. Sign in instead.'**
  String get claimUsed;

  /// No description provided for @claimInvalid.
  ///
  /// In en, this message translates to:
  /// **'This link isn\'t valid.'**
  String get claimInvalid;

  /// No description provided for @claimEmailTaken.
  ///
  /// In en, this message translates to:
  /// **'That email already has an account'**
  String get claimEmailTaken;

  /// No description provided for @claimIntroChoose.
  ///
  /// In en, this message translates to:
  /// **'{name} added you at the counter. Choose how you will sign in to see your points and orders.'**
  String claimIntroChoose(String name);

  /// No description provided for @claimOrEmail.
  ///
  /// In en, this message translates to:
  /// **'or use an email'**
  String get claimOrEmail;

  /// No description provided for @claimSocialTaken.
  ///
  /// In en, this message translates to:
  /// **'That account is already a customer here. Try another one, or use an email.'**
  String get claimSocialTaken;

  /// No description provided for @claimScanOrPaste.
  ///
  /// In en, this message translates to:
  /// **'Scan the QR code from {name} or paste the link'**
  String claimScanOrPaste(String name);

  /// No description provided for @claimScan.
  ///
  /// In en, this message translates to:
  /// **'Scan the QR code'**
  String get claimScan;

  /// No description provided for @claimPointCamera.
  ///
  /// In en, this message translates to:
  /// **'Point the camera at the QR code'**
  String get claimPointCamera;

  /// No description provided for @claimPasteLabel.
  ///
  /// In en, this message translates to:
  /// **'Link or code'**
  String get claimPasteLabel;

  /// No description provided for @claimPasteHint.
  ///
  /// In en, this message translates to:
  /// **'Paste what {name} sent you'**
  String claimPasteHint(String name);

  /// No description provided for @claimContinue.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get claimContinue;

  /// No description provided for @claimTryAnother.
  ///
  /// In en, this message translates to:
  /// **'Use another code'**
  String get claimTryAnother;

  /// No description provided for @claimBadEmail.
  ///
  /// In en, this message translates to:
  /// **'Enter a valid email'**
  String get claimBadEmail;

  /// No description provided for @claimPasswordTooShort.
  ///
  /// In en, this message translates to:
  /// **'Password must be at least 8 characters.'**
  String get claimPasswordTooShort;

  /// No description provided for @claimTooMany.
  ///
  /// In en, this message translates to:
  /// **'Too many tries. Wait a minute and try again.'**
  String get claimTooMany;

  /// No description provided for @claimFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t create your account. Try again.'**
  String get claimFailed;

  /// No description provided for @payTheBill.
  ///
  /// In en, this message translates to:
  /// **'Pay the bill'**
  String get payTheBill;

  /// No description provided for @payPaidSoFar.
  ///
  /// In en, this message translates to:
  /// **'Paid so far'**
  String get payPaidSoFar;

  /// No description provided for @payRemaining.
  ///
  /// In en, this message translates to:
  /// **'Remaining'**
  String get payRemaining;

  /// No description provided for @payFully.
  ///
  /// In en, this message translates to:
  /// **'Pay fully'**
  String get payFully;

  /// No description provided for @paySplitBill.
  ///
  /// In en, this message translates to:
  /// **'Split bill'**
  String get paySplitBill;

  /// No description provided for @payHowToSplit.
  ///
  /// In en, this message translates to:
  /// **'How do you want to split?'**
  String get payHowToSplit;

  /// No description provided for @payForYourItems.
  ///
  /// In en, this message translates to:
  /// **'Pay for your items'**
  String get payForYourItems;

  /// No description provided for @payDivideEqually.
  ///
  /// In en, this message translates to:
  /// **'Divide equally'**
  String get payDivideEqually;

  /// No description provided for @payCustomAmount.
  ///
  /// In en, this message translates to:
  /// **'Custom amount'**
  String get payCustomAmount;

  /// No description provided for @payPickItems.
  ///
  /// In en, this message translates to:
  /// **'Pick what you\'re paying for'**
  String get payPickItems;

  /// No description provided for @payItemTaken.
  ///
  /// In en, this message translates to:
  /// **'Paid'**
  String get payItemTaken;

  /// No description provided for @paySplitBetween.
  ///
  /// In en, this message translates to:
  /// **'Split between'**
  String get paySplitBetween;

  /// No description provided for @payYouPayFor.
  ///
  /// In en, this message translates to:
  /// **'You pay for'**
  String get payYouPayFor;

  /// No description provided for @payPeople.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 person} other{{count} people}}'**
  String payPeople(int count);

  /// No description provided for @payAmountHint.
  ///
  /// In en, this message translates to:
  /// **'Amount'**
  String get payAmountHint;

  /// No description provided for @payUpTo.
  ///
  /// In en, this message translates to:
  /// **'Up to {amount}'**
  String payUpTo(String amount);

  /// No description provided for @payMoreThanLeft.
  ///
  /// In en, this message translates to:
  /// **'That\'s more than is left ({amount})'**
  String payMoreThanLeft(String amount);

  /// No description provided for @payYourShare.
  ///
  /// In en, this message translates to:
  /// **'Your share'**
  String get payYourShare;

  /// No description provided for @payOnlineFee.
  ///
  /// In en, this message translates to:
  /// **'Online payment fee'**
  String get payOnlineFee;

  /// No description provided for @payYouPay.
  ///
  /// In en, this message translates to:
  /// **'You pay'**
  String get payYouPay;

  /// No description provided for @payConfirm.
  ///
  /// In en, this message translates to:
  /// **'Pay {amount}'**
  String payConfirm(String amount);

  /// No description provided for @paySecureNote.
  ///
  /// In en, this message translates to:
  /// **'You\'ll pay on a secure payment page'**
  String get paySecureNote;

  /// No description provided for @payShares.
  ///
  /// In en, this message translates to:
  /// **'Payments'**
  String get payShares;

  /// No description provided for @payYou.
  ///
  /// In en, this message translates to:
  /// **'You'**
  String get payYou;

  /// No description provided for @payGuest.
  ///
  /// In en, this message translates to:
  /// **'Guest'**
  String get payGuest;

  /// No description provided for @payPaying.
  ///
  /// In en, this message translates to:
  /// **'Paying…'**
  String get payPaying;

  /// No description provided for @payWaiting.
  ///
  /// In en, this message translates to:
  /// **'Waiting for your payment…'**
  String get payWaiting;

  /// No description provided for @payWaitingHint.
  ///
  /// In en, this message translates to:
  /// **'Finish paying on the page that opened. This updates by itself.'**
  String get payWaitingHint;

  /// No description provided for @payOpenAgain.
  ///
  /// In en, this message translates to:
  /// **'Open the payment page'**
  String get payOpenAgain;

  /// No description provided for @payPaidTitle.
  ///
  /// In en, this message translates to:
  /// **'Paid, thank you!'**
  String get payPaidTitle;

  /// No description provided for @payCharged.
  ///
  /// In en, this message translates to:
  /// **'{amount} charged'**
  String payCharged(String amount);

  /// No description provided for @payBillClosed.
  ///
  /// In en, this message translates to:
  /// **'The bill is fully paid.'**
  String get payBillClosed;

  /// No description provided for @payFailed.
  ///
  /// In en, this message translates to:
  /// **'The payment didn\'t go through'**
  String get payFailed;

  /// No description provided for @payExpired.
  ///
  /// In en, this message translates to:
  /// **'The payment timed out'**
  String get payExpired;

  /// No description provided for @payRefunded.
  ///
  /// In en, this message translates to:
  /// **'This payment was refunded'**
  String get payRefunded;

  /// No description provided for @payStillConfirming.
  ///
  /// In en, this message translates to:
  /// **'Still confirming your payment'**
  String get payStillConfirming;

  /// No description provided for @payStillConfirmingHint.
  ///
  /// In en, this message translates to:
  /// **'It can take a minute. Your bill updates as soon as it lands.'**
  String get payStillConfirmingHint;

  /// No description provided for @payCheckAgain.
  ///
  /// In en, this message translates to:
  /// **'Check again'**
  String get payCheckAgain;

  /// No description provided for @payTryAgain.
  ///
  /// In en, this message translates to:
  /// **'Try again'**
  String get payTryAgain;

  /// No description provided for @payCouldNotOpen.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t open the payment page'**
  String get payCouldNotOpen;

  /// No description provided for @payCancelShare.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get payCancelShare;

  /// No description provided for @payContinueShare.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get payContinueShare;

  /// No description provided for @payCancelPayment.
  ///
  /// In en, this message translates to:
  /// **'Cancel payment'**
  String get payCancelPayment;

  /// No description provided for @payCancelFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t cancel the payment'**
  String get payCancelFailed;

  /// No description provided for @payFailedToStart.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t start the payment. Try again.'**
  String get payFailedToStart;

  /// No description provided for @payFailedToLoad.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load the bill'**
  String get payFailedToLoad;

  /// No description provided for @payNothingOpen.
  ///
  /// In en, this message translates to:
  /// **'Nothing is on this table\'s bill yet'**
  String get payNothingOpen;

  /// No description provided for @payWhyClosed.
  ///
  /// In en, this message translates to:
  /// **'This bill is closed'**
  String get payWhyClosed;

  /// No description provided for @payWhyClockRunning.
  ///
  /// In en, this message translates to:
  /// **'You can pay once the time is stopped'**
  String get payWhyClockRunning;

  /// No description provided for @payWhyEmpty.
  ///
  /// In en, this message translates to:
  /// **'Nothing on the bill yet'**
  String get payWhyEmpty;

  /// No description provided for @payWhyPaid.
  ///
  /// In en, this message translates to:
  /// **'This bill is fully paid'**
  String get payWhyPaid;

  /// No description provided for @payWhyBeingPaid.
  ///
  /// In en, this message translates to:
  /// **'Someone is paying the rest right now'**
  String get payWhyBeingPaid;

  /// No description provided for @goesWellWith.
  ///
  /// In en, this message translates to:
  /// **'Goes well with'**
  String get goesWellWith;

  /// No description provided for @addSuggestion.
  ///
  /// In en, this message translates to:
  /// **'Add {name}?'**
  String addSuggestion(String name);

  /// No description provided for @notNow.
  ///
  /// In en, this message translates to:
  /// **'Not now'**
  String get notNow;

  /// No description provided for @ninjaYourOrder.
  ///
  /// In en, this message translates to:
  /// **'Your order'**
  String get ninjaYourOrder;

  /// No description provided for @ninjaOrder.
  ///
  /// In en, this message translates to:
  /// **'Order'**
  String get ninjaOrder;

  /// No description provided for @ninjaSending.
  ///
  /// In en, this message translates to:
  /// **'Sending'**
  String get ninjaSending;

  /// No description provided for @ninjaEmptyTray.
  ///
  /// In en, this message translates to:
  /// **'Your order is empty. Tap an item to add it.'**
  String get ninjaEmptyTray;

  /// No description provided for @ninjaRemoved.
  ///
  /// In en, this message translates to:
  /// **'{name} removed'**
  String ninjaRemoved(String name);

  /// No description provided for @ninjaUndo.
  ///
  /// In en, this message translates to:
  /// **'Undo'**
  String get ninjaUndo;

  /// No description provided for @ninjaRemove.
  ///
  /// In en, this message translates to:
  /// **'Remove'**
  String get ninjaRemove;

  /// No description provided for @ninjaLess.
  ///
  /// In en, this message translates to:
  /// **'One less'**
  String get ninjaLess;

  /// No description provided for @ninjaMore.
  ///
  /// In en, this message translates to:
  /// **'One more'**
  String get ninjaMore;

  /// No description provided for @ninjaAddNote.
  ///
  /// In en, this message translates to:
  /// **'Add a note'**
  String get ninjaAddNote;

  /// No description provided for @ninjaUseAllPoints.
  ///
  /// In en, this message translates to:
  /// **'Use all'**
  String get ninjaUseAllPoints;

  /// No description provided for @ninjaPointsOf.
  ///
  /// In en, this message translates to:
  /// **'of {balance}'**
  String ninjaPointsOf(String balance);

  /// No description provided for @ninjaBillOpen.
  ///
  /// In en, this message translates to:
  /// **'Your bill'**
  String get ninjaBillOpen;

  /// No description provided for @ninjaTableOpen.
  ///
  /// In en, this message translates to:
  /// **'Your table'**
  String get ninjaTableOpen;

  /// No description provided for @ninjaRoomOpen.
  ///
  /// In en, this message translates to:
  /// **'Your room'**
  String get ninjaRoomOpen;

  /// No description provided for @orderStageSent.
  ///
  /// In en, this message translates to:
  /// **'Sent'**
  String get orderStageSent;

  /// No description provided for @orderStageConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Confirmed'**
  String get orderStageConfirmed;

  /// No description provided for @orderStageCancelled.
  ///
  /// In en, this message translates to:
  /// **'Cancelled'**
  String get orderStageCancelled;

  /// No description provided for @trayItemCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 item} other{{count} items}}'**
  String trayItemCount(int count);

  /// No description provided for @ninjaSoldOut.
  ///
  /// In en, this message translates to:
  /// **'{name} is sold out right now'**
  String ninjaSoldOut(String name);

  /// No description provided for @ninjaAdded.
  ///
  /// In en, this message translates to:
  /// **'{name} added'**
  String ninjaAdded(String name);

  /// No description provided for @ninjaWholeMenu.
  ///
  /// In en, this message translates to:
  /// **'Whole menu'**
  String get ninjaWholeMenu;

  /// No description provided for @ninjaBackToCards.
  ///
  /// In en, this message translates to:
  /// **'Back to the cards'**
  String get ninjaBackToCards;

  /// No description provided for @ninjaHintSwipe.
  ///
  /// In en, this message translates to:
  /// **'Swipe up for more, sideways for other categories'**
  String get ninjaHintSwipe;

  /// No description provided for @ninjaHintZoom.
  ///
  /// In en, this message translates to:
  /// **'Pinch or tap the grid to see everything'**
  String get ninjaHintZoom;

  /// No description provided for @ninjaHintHoldAdd.
  ///
  /// In en, this message translates to:
  /// **'Hold to add'**
  String get ninjaHintHoldAdd;

  /// No description provided for @ninjaUpNext.
  ///
  /// In en, this message translates to:
  /// **'Up next'**
  String get ninjaUpNext;

  /// No description provided for @ninjaOptional.
  ///
  /// In en, this message translates to:
  /// **'Optional'**
  String get ninjaOptional;

  /// No description provided for @ninjaChoose.
  ///
  /// In en, this message translates to:
  /// **'Choose {name}'**
  String ninjaChoose(String name);

  /// No description provided for @unavailable.
  ///
  /// In en, this message translates to:
  /// **'Unavailable'**
  String get unavailable;

  /// No description provided for @ninjaYourBills.
  ///
  /// In en, this message translates to:
  /// **'Your bills'**
  String get ninjaYourBills;

  /// No description provided for @ninjaMonthVisits.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 visit} other{{count} visits}}'**
  String ninjaMonthVisits(int count);

  /// No description provided for @ninjaThisMonth.
  ///
  /// In en, this message translates to:
  /// **'this month'**
  String get ninjaThisMonth;

  /// No description provided for @yourBalance.
  ///
  /// In en, this message translates to:
  /// **'Your balance'**
  String get yourBalance;

  /// No description provided for @bookAllBranches.
  ///
  /// In en, this message translates to:
  /// **'All branches'**
  String get bookAllBranches;

  /// No description provided for @bookMoreBranches.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 more} other{{count} more}}'**
  String bookMoreBranches(int count);

  /// No description provided for @bookSearchBranches.
  ///
  /// In en, this message translates to:
  /// **'Search branches'**
  String get bookSearchBranches;

  /// No description provided for @bookNoBranchFound.
  ///
  /// In en, this message translates to:
  /// **'No branch by that name'**
  String get bookNoBranchFound;

  /// No description provided for @bookFreeShort.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =0{Full} other{{count} free}}'**
  String bookFreeShort(int count);

  /// No description provided for @bookFreeNow.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =0{Nothing free right now} =1{1 free now} other{{count} free now}}'**
  String bookFreeNow(int count);

  /// No description provided for @ninjaYoureIn.
  ///
  /// In en, this message translates to:
  /// **'You\'re in {name}'**
  String ninjaYoureIn(String name);

  /// No description provided for @ninjaRoundCount.
  ///
  /// In en, this message translates to:
  /// **'{count, plural, =1{1 round} other{{count} rounds}}'**
  String ninjaRoundCount(int count);

  /// No description provided for @ninjaOpenBill.
  ///
  /// In en, this message translates to:
  /// **'Receipt'**
  String get ninjaOpenBill;

  /// No description provided for @bookClockRunning.
  ///
  /// In en, this message translates to:
  /// **'Clock running'**
  String get bookClockRunning;

  /// No description provided for @addingToBill.
  ///
  /// In en, this message translates to:
  /// **'Confirmed, adding to your bill'**
  String get addingToBill;

  /// No description provided for @sent.
  ///
  /// In en, this message translates to:
  /// **'Sent'**
  String get sent;

  /// No description provided for @tapToCancel.
  ///
  /// In en, this message translates to:
  /// **'Tap to cancel'**
  String get tapToCancel;

  /// No description provided for @onTheWay.
  ///
  /// In en, this message translates to:
  /// **'On the way'**
  String get onTheWay;

  /// No description provided for @onTheWayBy.
  ///
  /// In en, this message translates to:
  /// **'{name} is on the way'**
  String onTheWayBy(String name);

  /// No description provided for @requestCancelled.
  ///
  /// In en, this message translates to:
  /// **'Request cancelled'**
  String get requestCancelled;

  /// No description provided for @requestAlreadyPickedUp.
  ///
  /// In en, this message translates to:
  /// **'Someone is already on the way'**
  String get requestAlreadyPickedUp;

  /// No description provided for @ninjaRateNow.
  ///
  /// In en, this message translates to:
  /// **'Your rate now'**
  String get ninjaRateNow;

  /// No description provided for @ninjaStaffSwitching.
  ///
  /// In en, this message translates to:
  /// **'The staff are switching it'**
  String get ninjaStaffSwitching;

  /// No description provided for @ninjaRateOnceSwitched.
  ///
  /// In en, this message translates to:
  /// **'{price} once the staff switch it'**
  String ninjaRateOnceSwitched(String price);

  /// No description provided for @ninjaSwitchingTo.
  ///
  /// In en, this message translates to:
  /// **'Switching to {option}'**
  String ninjaSwitchingTo(String option);

  /// No description provided for @bookStartAt.
  ///
  /// In en, this message translates to:
  /// **'Start at'**
  String get bookStartAt;

  /// No description provided for @ninjaHeldFor.
  ///
  /// In en, this message translates to:
  /// **'Held for you'**
  String get ninjaHeldFor;

  /// No description provided for @ninjaHoldWalkOver.
  ///
  /// In en, this message translates to:
  /// **'Walk over and show this at the counter'**
  String get ninjaHoldWalkOver;

  /// No description provided for @ninjaHoldFor.
  ///
  /// In en, this message translates to:
  /// **'For {time}'**
  String ninjaHoldFor(String time);

  /// No description provided for @ninjaHoldRanOut.
  ///
  /// In en, this message translates to:
  /// **'Your hold ran out. {name} may still have it for you.'**
  String ninjaHoldRanOut(String name);

  /// No description provided for @ninjaHideReceipt.
  ///
  /// In en, this message translates to:
  /// **'Hide the receipt'**
  String get ninjaHideReceipt;

  /// No description provided for @ninjaOtherPlaces.
  ///
  /// In en, this message translates to:
  /// **'Other places'**
  String get ninjaOtherPlaces;

  /// No description provided for @ninjaPlayedWith.
  ///
  /// In en, this message translates to:
  /// **'With'**
  String get ninjaPlayedWith;

  /// No description provided for @ninjaPlacesRooms.
  ///
  /// In en, this message translates to:
  /// **'Rooms'**
  String get ninjaPlacesRooms;

  /// No description provided for @ninjaPlacesTables.
  ///
  /// In en, this message translates to:
  /// **'Tables'**
  String get ninjaPlacesTables;

  /// No description provided for @ninjaPlacesStations.
  ///
  /// In en, this message translates to:
  /// **'Stations'**
  String get ninjaPlacesStations;

  /// No description provided for @itemNotFound.
  ///
  /// In en, this message translates to:
  /// **'This item isn\'t on the menu'**
  String get itemNotFound;

  /// No description provided for @ninjaHintTray.
  ///
  /// In en, this message translates to:
  /// **'Drag up to see your order'**
  String get ninjaHintTray;

  /// No description provided for @orderSeeBills.
  ///
  /// In en, this message translates to:
  /// **'See your bill'**
  String get orderSeeBills;

  /// No description provided for @orderCancelledNote.
  ///
  /// In en, this message translates to:
  /// **'{name} could not take this order.'**
  String orderCancelledNote(String name);

  /// No description provided for @branchOpen.
  ///
  /// In en, this message translates to:
  /// **'Open'**
  String get branchOpen;

  /// No description provided for @branchNotOrdering.
  ///
  /// In en, this message translates to:
  /// **'Not taking orders now'**
  String get branchNotOrdering;

  /// No description provided for @branchClosed.
  ///
  /// In en, this message translates to:
  /// **'Closed'**
  String get branchClosed;

  /// No description provided for @directions.
  ///
  /// In en, this message translates to:
  /// **'Directions'**
  String get directions;

  /// No description provided for @locating.
  ///
  /// In en, this message translates to:
  /// **'Finding you…'**
  String get locating;

  /// No description provided for @useMyLocation.
  ///
  /// In en, this message translates to:
  /// **'Use my location'**
  String get useMyLocation;

  /// No description provided for @locateMe.
  ///
  /// In en, this message translates to:
  /// **'Find me'**
  String get locateMe;

  /// No description provided for @locationOff.
  ///
  /// In en, this message translates to:
  /// **'Location is off for this app. Turn it on in your phone\'s settings.'**
  String get locationOff;

  /// No description provided for @nearestBranchTitle.
  ///
  /// In en, this message translates to:
  /// **'Order from the branch nearest you'**
  String get nearestBranchTitle;

  /// No description provided for @nearestBranchBody.
  ///
  /// In en, this message translates to:
  /// **'We use your location only to find your closest branch and how far it is, so your order is made close to you. It is never shared.'**
  String get nearestBranchBody;

  /// No description provided for @nearestBranchMoved.
  ///
  /// In en, this message translates to:
  /// **'Ordering from {name}, {distance} away'**
  String nearestBranchMoved(String name, String distance);

  /// No description provided for @nearestBranchBlocked.
  ///
  /// In en, this message translates to:
  /// **'Location is off. Turn it on to find the branch nearest you.'**
  String get nearestBranchBlocked;

  /// No description provided for @deliveryPinWhy.
  ///
  /// In en, this message translates to:
  /// **'Use your location to put the marker right on your door, so the rider finds you.'**
  String get deliveryPinWhy;

  /// No description provided for @ninjaChangeBranch.
  ///
  /// In en, this message translates to:
  /// **'Change branch'**
  String get ninjaChangeBranch;

  /// No description provided for @ninjaBranch.
  ///
  /// In en, this message translates to:
  /// **'Branch'**
  String get ninjaBranch;

  /// No description provided for @distanceKm.
  ///
  /// In en, this message translates to:
  /// **'{value} km'**
  String distanceKm(String value);

  /// No description provided for @distanceM.
  ///
  /// In en, this message translates to:
  /// **'{value} m'**
  String distanceM(String value);

  /// No description provided for @deliveryModeLabel.
  ///
  /// In en, this message translates to:
  /// **'How you get it'**
  String get deliveryModeLabel;

  /// No description provided for @deliveryDeliver.
  ///
  /// In en, this message translates to:
  /// **'Delivery'**
  String get deliveryDeliver;

  /// No description provided for @deliveryPickup.
  ///
  /// In en, this message translates to:
  /// **'Pickup'**
  String get deliveryPickup;

  /// No description provided for @deliveryAddAddress.
  ///
  /// In en, this message translates to:
  /// **'Add your address'**
  String get deliveryAddAddress;

  /// No description provided for @deliveryAddressTitle.
  ///
  /// In en, this message translates to:
  /// **'Deliver to'**
  String get deliveryAddressTitle;

  /// No description provided for @deliveryNewAddress.
  ///
  /// In en, this message translates to:
  /// **'New address'**
  String get deliveryNewAddress;

  /// No description provided for @deliveryEditAddress.
  ///
  /// In en, this message translates to:
  /// **'Edit address'**
  String get deliveryEditAddress;

  /// No description provided for @myAddresses.
  ///
  /// In en, this message translates to:
  /// **'My addresses'**
  String get myAddresses;

  /// No description provided for @myAddressesEmpty.
  ///
  /// In en, this message translates to:
  /// **'No addresses yet. Add one when you order for delivery.'**
  String get myAddressesEmpty;

  /// No description provided for @deliveryChecking.
  ///
  /// In en, this message translates to:
  /// **'Checking the address…'**
  String get deliveryChecking;

  /// No description provided for @deliveryQuoteFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t check this address.'**
  String get deliveryQuoteFailed;

  /// No description provided for @deliveryRetry.
  ///
  /// In en, this message translates to:
  /// **'Try again'**
  String get deliveryRetry;

  /// No description provided for @deliveryOutOfRange.
  ///
  /// In en, this message translates to:
  /// **'{name} doesn\'t deliver this far'**
  String deliveryOutOfRange(String name);

  /// No description provided for @deliveryTryBranch.
  ///
  /// In en, this message translates to:
  /// **'Order from {name}, {distance} away'**
  String deliveryTryBranch(String name, String distance);

  /// No description provided for @deliveryNoBranchReaches.
  ///
  /// In en, this message translates to:
  /// **'We don\'t deliver to this address yet'**
  String get deliveryNoBranchReaches;

  /// No description provided for @deliveryAboutMinutes.
  ///
  /// In en, this message translates to:
  /// **'about {minutes} min'**
  String deliveryAboutMinutes(int minutes);

  /// No description provided for @deliveryAreaOff.
  ///
  /// In en, this message translates to:
  /// **'We\'re not delivering to {area} right now.'**
  String deliveryAreaOff(String area);

  /// No description provided for @pickupFrom.
  ///
  /// In en, this message translates to:
  /// **'Pick up from {name}'**
  String pickupFrom(String name);

  /// No description provided for @orderMovedDropped.
  ///
  /// In en, this message translates to:
  /// **'Not served at {name}, taken out of your order: {items}'**
  String orderMovedDropped(String name, String items);

  /// No description provided for @orderMovedRepriced.
  ///
  /// In en, this message translates to:
  /// **'Your order now has {name}\'s prices'**
  String orderMovedRepriced(String name);

  /// No description provided for @deliveryFee.
  ///
  /// In en, this message translates to:
  /// **'Delivery fee'**
  String get deliveryFee;

  /// No description provided for @deliveryFree.
  ///
  /// In en, this message translates to:
  /// **'Free delivery'**
  String get deliveryFree;

  /// No description provided for @deliveryAddMore.
  ///
  /// In en, this message translates to:
  /// **'Add {amount} more for delivery'**
  String deliveryAddMore(String amount);

  /// No description provided for @deliveryMovePin.
  ///
  /// In en, this message translates to:
  /// **'Move the map to put the marker on your door'**
  String get deliveryMovePin;

  /// No description provided for @deliverySearchAddress.
  ///
  /// In en, this message translates to:
  /// **'Search for your street or area'**
  String get deliverySearchAddress;

  /// No description provided for @deliverySearchFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t find that place. Move the map to your door.'**
  String get deliverySearchFailed;

  /// No description provided for @deliveryNeedPin.
  ///
  /// In en, this message translates to:
  /// **'Move the map to your door, or use your location'**
  String get deliveryNeedPin;

  /// No description provided for @deliveryStreet.
  ///
  /// In en, this message translates to:
  /// **'Area and street'**
  String get deliveryStreet;

  /// No description provided for @deliveryBuilding.
  ///
  /// In en, this message translates to:
  /// **'Building'**
  String get deliveryBuilding;

  /// No description provided for @deliveryFloor.
  ///
  /// In en, this message translates to:
  /// **'Floor'**
  String get deliveryFloor;

  /// No description provided for @deliveryApartment.
  ///
  /// In en, this message translates to:
  /// **'Apartment'**
  String get deliveryApartment;

  /// No description provided for @deliveryBuildingShort.
  ///
  /// In en, this message translates to:
  /// **'Bldg'**
  String get deliveryBuildingShort;

  /// No description provided for @deliveryFloorShort.
  ///
  /// In en, this message translates to:
  /// **'Floor'**
  String get deliveryFloorShort;

  /// No description provided for @deliveryApartmentShort.
  ///
  /// In en, this message translates to:
  /// **'Apt'**
  String get deliveryApartmentShort;

  /// No description provided for @deliveryDirections.
  ///
  /// In en, this message translates to:
  /// **'Directions for the rider'**
  String get deliveryDirections;

  /// No description provided for @deliveryDirectionsHint.
  ///
  /// In en, this message translates to:
  /// **'A landmark, the gate, anything that helps'**
  String get deliveryDirectionsHint;

  /// No description provided for @deliveryDetails.
  ///
  /// In en, this message translates to:
  /// **'Details that help the rider'**
  String get deliveryDetails;

  /// No description provided for @deliveryRiderNote.
  ///
  /// In en, this message translates to:
  /// **'Note for the rider'**
  String get deliveryRiderNote;

  /// No description provided for @optional.
  ///
  /// In en, this message translates to:
  /// **'Optional'**
  String get optional;

  /// No description provided for @deliveryPhone.
  ///
  /// In en, this message translates to:
  /// **'Phone for the rider'**
  String get deliveryPhone;

  /// No description provided for @deliverySaveAddress.
  ///
  /// In en, this message translates to:
  /// **'Deliver here'**
  String get deliverySaveAddress;

  /// No description provided for @deliverySaveDetails.
  ///
  /// In en, this message translates to:
  /// **'Save address'**
  String get deliverySaveDetails;

  /// No description provided for @deliveryAdjustPin.
  ///
  /// In en, this message translates to:
  /// **'Adjust marker'**
  String get deliveryAdjustPin;

  /// No description provided for @deliveryAddressSaved.
  ///
  /// In en, this message translates to:
  /// **'Address saved'**
  String get deliveryAddressSaved;

  /// No description provided for @deliveryAddressNotSaved.
  ///
  /// In en, this message translates to:
  /// **'The address wasn\'t saved. Try again.'**
  String get deliveryAddressNotSaved;

  /// No description provided for @deliveryRemoveAddress.
  ///
  /// In en, this message translates to:
  /// **'Remove this address'**
  String get deliveryRemoveAddress;

  /// No description provided for @deliveryRemoveConfirm.
  ///
  /// In en, this message translates to:
  /// **'Remove this address?'**
  String get deliveryRemoveConfirm;

  /// No description provided for @deliveryKeep.
  ///
  /// In en, this message translates to:
  /// **'Keep it'**
  String get deliveryKeep;

  /// No description provided for @deliveryRemoveYes.
  ///
  /// In en, this message translates to:
  /// **'Remove'**
  String get deliveryRemoveYes;

  /// No description provided for @deliveryAddressRemoved.
  ///
  /// In en, this message translates to:
  /// **'Address removed'**
  String get deliveryAddressRemoved;

  /// No description provided for @deliveryAddressNotRemoved.
  ///
  /// In en, this message translates to:
  /// **'The address wasn\'t removed. Try again.'**
  String get deliveryAddressNotRemoved;

  /// No description provided for @deliveryNeedStreet.
  ///
  /// In en, this message translates to:
  /// **'Say the area and street'**
  String get deliveryNeedStreet;

  /// No description provided for @deliveryNeedPhone.
  ///
  /// In en, this message translates to:
  /// **'A phone number the rider can call'**
  String get deliveryNeedPhone;

  /// No description provided for @mapNotLoaded.
  ///
  /// In en, this message translates to:
  /// **'The map didn\'t load.'**
  String get mapNotLoaded;

  /// No description provided for @mapRetry.
  ///
  /// In en, this message translates to:
  /// **'Load it again'**
  String get mapRetry;

  /// No description provided for @problemNotDelivering.
  ///
  /// In en, this message translates to:
  /// **'This branch isn\'t delivering right now.'**
  String get problemNotDelivering;

  /// No description provided for @problemOutOfRange.
  ///
  /// In en, this message translates to:
  /// **'This address is outside the branch\'s delivery area.'**
  String get problemOutOfRange;

  /// No description provided for @problemAreaOff.
  ///
  /// In en, this message translates to:
  /// **'We\'re not delivering to this area right now.'**
  String get problemAreaOff;

  /// No description provided for @problemBelowMinimum.
  ///
  /// In en, this message translates to:
  /// **'Add a little more for delivery.'**
  String get problemBelowMinimum;

  /// No description provided for @problemPinInvalid.
  ///
  /// In en, this message translates to:
  /// **'That marker isn\'t a point on the map.'**
  String get problemPinInvalid;

  /// No description provided for @problemPlaceConflict.
  ///
  /// In en, this message translates to:
  /// **'An order goes to a table or to your door, not both.'**
  String get problemPlaceConflict;

  /// No description provided for @problemTooLong.
  ///
  /// In en, this message translates to:
  /// **'Part of the address is too long. Shorten it.'**
  String get problemTooLong;

  /// No description provided for @orderStagePreparing.
  ///
  /// In en, this message translates to:
  /// **'Being made'**
  String get orderStagePreparing;

  /// No description provided for @orderStageOnTheWay.
  ///
  /// In en, this message translates to:
  /// **'On its way'**
  String get orderStageOnTheWay;

  /// No description provided for @orderStageDelivered.
  ///
  /// In en, this message translates to:
  /// **'Delivered'**
  String get orderStageDelivered;

  /// No description provided for @orderStageNotDelivered.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t be delivered'**
  String get orderStageNotDelivered;

  /// No description provided for @orderOnTheWayNote.
  ///
  /// In en, this message translates to:
  /// **'On its way to you. Pay the rider at the door.'**
  String get orderOnTheWayNote;

  /// No description provided for @orderDeliveredNote.
  ///
  /// In en, this message translates to:
  /// **'Delivered. Enjoy!'**
  String get orderDeliveredNote;

  /// No description provided for @orderPreparingNote.
  ///
  /// In en, this message translates to:
  /// **'Confirmed. {name} is making it for delivery.'**
  String orderPreparingNote(String name);

  /// No description provided for @orderOnTheWayRiderNote.
  ///
  /// In en, this message translates to:
  /// **'{rider} is on the way to you. Pay them at the door.'**
  String orderOnTheWayRiderNote(String rider);

  /// No description provided for @orderNotDeliveredNote.
  ///
  /// In en, this message translates to:
  /// **'The rider couldn\'t deliver it. {name} will be in touch.'**
  String orderNotDeliveredNote(String name);

  /// No description provided for @payAheadLabel.
  ///
  /// In en, this message translates to:
  /// **'How you pay'**
  String get payAheadLabel;

  /// No description provided for @payAheadOnline.
  ///
  /// In en, this message translates to:
  /// **'Pay online'**
  String get payAheadOnline;

  /// No description provided for @payAheadCashDelivery.
  ///
  /// In en, this message translates to:
  /// **'Cash on delivery'**
  String get payAheadCashDelivery;

  /// No description provided for @payAheadCashPickup.
  ///
  /// In en, this message translates to:
  /// **'Pay at pickup'**
  String get payAheadCashPickup;

  /// No description provided for @payAheadFee.
  ///
  /// In en, this message translates to:
  /// **'Online payment fee'**
  String get payAheadFee;

  /// No description provided for @payAheadHeld.
  ///
  /// In en, this message translates to:
  /// **'Your card is only charged once {name} accepts the order.'**
  String payAheadHeld(String name);

  /// No description provided for @payAheadPlace.
  ///
  /// In en, this message translates to:
  /// **'Continue to pay'**
  String get payAheadPlace;

  /// No description provided for @payAheadFinishFromDock.
  ///
  /// In en, this message translates to:
  /// **'Your order is waiting for its payment: pay it from the bar below.'**
  String get payAheadFinishFromDock;

  /// No description provided for @payAheadGettingReady.
  ///
  /// In en, this message translates to:
  /// **'Getting your payment ready…'**
  String get payAheadGettingReady;

  /// No description provided for @payAheadToCheckout.
  ///
  /// In en, this message translates to:
  /// **'Taking you to pay…'**
  String get payAheadToCheckout;

  /// No description provided for @payAheadTitle.
  ///
  /// In en, this message translates to:
  /// **'Pay for your order'**
  String get payAheadTitle;

  /// No description provided for @payAheadWithin.
  ///
  /// In en, this message translates to:
  /// **'Pay within {time} to send it to {name}.'**
  String payAheadWithin(String time, String name);

  /// No description provided for @payAheadOutOfTime.
  ///
  /// In en, this message translates to:
  /// **'Time\'s up for this order.'**
  String get payAheadOutOfTime;

  /// No description provided for @payAheadPay.
  ///
  /// In en, this message translates to:
  /// **'Pay {amount}'**
  String payAheadPay(String amount);

  /// No description provided for @payAheadCancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel order'**
  String get payAheadCancel;

  /// No description provided for @payAheadCancelled.
  ///
  /// In en, this message translates to:
  /// **'Order cancelled. Nothing was charged.'**
  String get payAheadCancelled;

  /// No description provided for @payAheadCancelFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t cancel the order'**
  String get payAheadCancelFailed;

  /// No description provided for @payAheadStartFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t start the payment'**
  String get payAheadStartFailed;

  /// No description provided for @payAheadPaidNote.
  ///
  /// In en, this message translates to:
  /// **'{name} has your order.'**
  String payAheadPaidNote(String name);

  /// No description provided for @payAheadHeldNote.
  ///
  /// In en, this message translates to:
  /// **'{name} has your order. Your card is charged once they accept it.'**
  String payAheadHeldNote(String name);

  /// No description provided for @payAheadFollow.
  ///
  /// In en, this message translates to:
  /// **'Follow your order'**
  String get payAheadFollow;

  /// No description provided for @payAheadOrderCancelled.
  ///
  /// In en, this message translates to:
  /// **'This order was cancelled'**
  String get payAheadOrderCancelled;

  /// No description provided for @payAheadNothingCharged.
  ///
  /// In en, this message translates to:
  /// **'Nothing was charged.'**
  String get payAheadNothingCharged;

  /// No description provided for @payAheadNotFound.
  ///
  /// In en, this message translates to:
  /// **'We couldn\'t find this order to pay'**
  String get payAheadNotFound;

  /// No description provided for @orderStageAwaitingPayment.
  ///
  /// In en, this message translates to:
  /// **'Waiting for payment'**
  String get orderStageAwaitingPayment;

  /// No description provided for @orderPayNow.
  ///
  /// In en, this message translates to:
  /// **'Pay now'**
  String get orderPayNow;

  /// No description provided for @dockPay.
  ///
  /// In en, this message translates to:
  /// **'Pay'**
  String get dockPay;

  /// No description provided for @dockWaiterComing.
  ///
  /// In en, this message translates to:
  /// **'The waiter is on the way'**
  String get dockWaiterComing;

  /// No description provided for @orderPaidOnTheWayNote.
  ///
  /// In en, this message translates to:
  /// **'On its way to you. It is paid: nothing to pay at the door.'**
  String get orderPaidOnTheWayNote;

  /// No description provided for @orderPaidOnTheWayRiderNote.
  ///
  /// In en, this message translates to:
  /// **'{rider} is on the way to you. It is paid: nothing to pay at the door.'**
  String orderPaidOnTheWayRiderNote(String rider);

  /// No description provided for @orderPaidCancelledNote.
  ///
  /// In en, this message translates to:
  /// **'{name} could not take this order. What you paid goes back to you.'**
  String orderPaidCancelledNote(String name);

  /// No description provided for @orderUnpaidCancelledNote.
  ///
  /// In en, this message translates to:
  /// **'Cancelled before it was paid. Nothing was charged.'**
  String get orderUnpaidCancelledNote;

  /// No description provided for @payWhyAtDoor.
  ///
  /// In en, this message translates to:
  /// **'Paid to the rider at the door'**
  String get payWhyAtDoor;

  /// No description provided for @promoOrderNow.
  ///
  /// In en, this message translates to:
  /// **'Order now'**
  String get promoOrderNow;

  /// No description provided for @promoSeeMenu.
  ///
  /// In en, this message translates to:
  /// **'See the menu'**
  String get promoSeeMenu;

  /// No description provided for @promoBookNow.
  ///
  /// In en, this message translates to:
  /// **'Book now'**
  String get promoBookNow;

  /// No description provided for @promoOffers.
  ///
  /// In en, this message translates to:
  /// **'Offers'**
  String get promoOffers;

  /// No description provided for @billShowDetails.
  ///
  /// In en, this message translates to:
  /// **'Show details'**
  String get billShowDetails;

  /// No description provided for @billHideDetails.
  ///
  /// In en, this message translates to:
  /// **'Hide details'**
  String get billHideDetails;

  /// No description provided for @guestOrderToCollect.
  ///
  /// In en, this message translates to:
  /// **'You\'ll collect your order at the counter'**
  String get guestOrderToCollect;

  /// No description provided for @orderToCollect.
  ///
  /// In en, this message translates to:
  /// **'You\'ll collect your order at the counter'**
  String get orderToCollect;

  /// No description provided for @deliveryCardPreparing.
  ///
  /// In en, this message translates to:
  /// **'Preparing your order'**
  String get deliveryCardPreparing;

  /// No description provided for @deliveryCardReady.
  ///
  /// In en, this message translates to:
  /// **'Ready, leaving soon'**
  String get deliveryCardReady;

  /// No description provided for @deliveryCardOnTheWay.
  ///
  /// In en, this message translates to:
  /// **'On the way to you'**
  String get deliveryCardOnTheWay;

  /// No description provided for @deliveryCardNear.
  ///
  /// In en, this message translates to:
  /// **'Almost there'**
  String get deliveryCardNear;

  /// No description provided for @deliveryCardDelivered.
  ///
  /// In en, this message translates to:
  /// **'Delivered'**
  String get deliveryCardDelivered;

  /// No description provided for @deliveryCardNotDelivered.
  ///
  /// In en, this message translates to:
  /// **'Not delivered'**
  String get deliveryCardNotDelivered;

  /// No description provided for @deliveryCardOrder.
  ///
  /// In en, this message translates to:
  /// **'Order #{number}'**
  String deliveryCardOrder(String number);

  /// No description provided for @deliveryCardAbout.
  ///
  /// In en, this message translates to:
  /// **'about {minutes} min'**
  String deliveryCardAbout(String minutes);

  /// No description provided for @deliveryCardBringing.
  ///
  /// In en, this message translates to:
  /// **'{rider} is bringing it'**
  String deliveryCardBringing(String rider);

  /// No description provided for @deliveryCardNearRider.
  ///
  /// In en, this message translates to:
  /// **'{rider} is about a minute away'**
  String deliveryCardNearRider(String rider);

  /// No description provided for @deliveryCardNearNoRider.
  ///
  /// In en, this message translates to:
  /// **'About a minute away'**
  String get deliveryCardNearNoRider;

  /// No description provided for @deliveryCardKnows.
  ///
  /// In en, this message translates to:
  /// **'{rider} knows you are coming down'**
  String deliveryCardKnows(String rider);

  /// No description provided for @deliveryCardKnowsNoRider.
  ///
  /// In en, this message translates to:
  /// **'The rider knows you are coming down'**
  String get deliveryCardKnowsNoRider;

  /// No description provided for @deliveryCardEnjoy.
  ///
  /// In en, this message translates to:
  /// **'Enjoy! How was it?'**
  String get deliveryCardEnjoy;

  /// No description provided for @deliveryCardCall.
  ///
  /// In en, this message translates to:
  /// **'Call rider'**
  String get deliveryCardCall;

  /// No description provided for @deliveryCardComing.
  ///
  /// In en, this message translates to:
  /// **'I\'m coming down'**
  String get deliveryCardComing;

  /// No description provided for @deliveryCardTold.
  ///
  /// In en, this message translates to:
  /// **'✓ Rider told'**
  String get deliveryCardTold;

  /// No description provided for @deliveryCardRate.
  ///
  /// In en, this message translates to:
  /// **'Rate your order'**
  String get deliveryCardRate;

  /// No description provided for @deliveryCardCallCafe.
  ///
  /// In en, this message translates to:
  /// **'Call {name}'**
  String deliveryCardCallCafe(String name);

  /// No description provided for @deliveryCardDoor.
  ///
  /// In en, this message translates to:
  /// **'Your door'**
  String get deliveryCardDoor;

  /// No description provided for @deliveryCardMin.
  ///
  /// In en, this message translates to:
  /// **'min'**
  String get deliveryCardMin;

  /// No description provided for @deliveryCardStale.
  ///
  /// In en, this message translates to:
  /// **'Open the app for the latest'**
  String get deliveryCardStale;

  /// No description provided for @dockCallRider.
  ///
  /// In en, this message translates to:
  /// **'Call'**
  String get dockCallRider;

  /// No description provided for @dockCallWaiter.
  ///
  /// In en, this message translates to:
  /// **'Call waiter'**
  String get dockCallWaiter;

  /// No description provided for @dockAboutMinutes.
  ///
  /// In en, this message translates to:
  /// **'about {n} min'**
  String dockAboutMinutes(int n);

  /// No description provided for @phoneSignInButton.
  ///
  /// In en, this message translates to:
  /// **'Continue with my phone number'**
  String get phoneSignInButton;

  /// No description provided for @phoneSignInTitle.
  ///
  /// In en, this message translates to:
  /// **'Your mobile number?'**
  String get phoneSignInTitle;

  /// No description provided for @phoneSignInHint.
  ///
  /// In en, this message translates to:
  /// **'We\'ll text you a code. No password, no email.'**
  String get phoneSignInHint;

  /// No description provided for @phoneSignInSend.
  ///
  /// In en, this message translates to:
  /// **'Send the code'**
  String get phoneSignInSend;

  /// No description provided for @phoneSignInCodeTitle.
  ///
  /// In en, this message translates to:
  /// **'Enter the code'**
  String get phoneSignInCodeTitle;

  /// No description provided for @phoneSignInCodeHint.
  ///
  /// In en, this message translates to:
  /// **'We sent it to'**
  String get phoneSignInCodeHint;

  /// No description provided for @phoneSignInContinue.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get phoneSignInContinue;

  /// No description provided for @phoneSignInResend.
  ///
  /// In en, this message translates to:
  /// **'Send another code'**
  String get phoneSignInResend;

  /// No description provided for @phoneSignInResendIn.
  ///
  /// In en, this message translates to:
  /// **'Send another in {s}s'**
  String phoneSignInResendIn(int s);

  /// No description provided for @signInOr.
  ///
  /// In en, this message translates to:
  /// **'or'**
  String get signInOr;

  /// No description provided for @phoneSignInChange.
  ///
  /// In en, this message translates to:
  /// **'Change the number'**
  String get phoneSignInChange;

  /// No description provided for @phoneSignInNameTitle.
  ///
  /// In en, this message translates to:
  /// **'What\'s your name?'**
  String get phoneSignInNameTitle;

  /// No description provided for @phoneSignInNameHint.
  ///
  /// In en, this message translates to:
  /// **'So we can call you when your order is ready.'**
  String get phoneSignInNameHint;

  /// No description provided for @phoneSignInNameMissing.
  ///
  /// In en, this message translates to:
  /// **'Write your first and last name.'**
  String get phoneSignInNameMissing;

  /// No description provided for @phoneSignInUnavailable.
  ///
  /// In en, this message translates to:
  /// **'We can\'t send a code to this number yet. Sign in another way.'**
  String get phoneSignInUnavailable;

  /// No description provided for @phoneSignInInvalid.
  ///
  /// In en, this message translates to:
  /// **'That isn\'t a mobile number here.'**
  String get phoneSignInInvalid;

  /// No description provided for @phoneSignInTooSoon.
  ///
  /// In en, this message translates to:
  /// **'A code went out a moment ago. Wait a minute before asking for another.'**
  String get phoneSignInTooSoon;

  /// No description provided for @phoneSignInTooMany.
  ///
  /// In en, this message translates to:
  /// **'Too many codes were sent to this number. Try again in an hour.'**
  String get phoneSignInTooMany;

  /// No description provided for @phoneSignInCodeWrong.
  ///
  /// In en, this message translates to:
  /// **'That isn\'t the code. Try again.'**
  String get phoneSignInCodeWrong;

  /// No description provided for @phoneSignInCodeGone.
  ///
  /// In en, this message translates to:
  /// **'That code is no longer good. Ask for another.'**
  String get phoneSignInCodeGone;

  /// No description provided for @phoneSignInFailed.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t sign you in. Try again.'**
  String get phoneSignInFailed;

  /// No description provided for @phoneProveTitle.
  ///
  /// In en, this message translates to:
  /// **'Confirm your mobile number'**
  String get phoneProveTitle;

  /// No description provided for @phoneProveHint.
  ///
  /// In en, this message translates to:
  /// **'We\'ll send a code to it on WhatsApp, once.'**
  String get phoneProveHint;

  /// No description provided for @phoneSignInTaken.
  ///
  /// In en, this message translates to:
  /// **'This number already has an account. Sign out and sign in with the number.'**
  String get phoneSignInTaken;

  /// The sign-in page's Google button
  ///
  /// In en, this message translates to:
  /// **'Continue with Google'**
  String get signInWithGoogle;

  /// The sign-in page's Apple button
  ///
  /// In en, this message translates to:
  /// **'Continue with Apple'**
  String get signInWithApple;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['ar', 'en'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when language+country codes are specified.
  switch (locale.languageCode) {
    case 'ar':
      {
        switch (locale.countryCode) {
          case '001':
            return AppLocalizationsAr001();
        }
        break;
      }
  }

  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'ar':
      return AppLocalizationsAr();
    case 'en':
      return AppLocalizationsEn();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
