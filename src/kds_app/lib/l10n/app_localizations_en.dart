// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appName => 'Kitchen';

  @override
  String get poweredBy => 'Powered by';

  @override
  String get branches => 'Branches';

  @override
  String get station => 'Station';

  @override
  String get allStations => 'All stations';

  @override
  String get signOut => 'Sign out';

  @override
  String get settings => 'Settings';

  @override
  String get connectTitle => 'Which business is this?';

  @override
  String get connectHint => 'Type your business\'s address, or scan the code on the Apps page of your admin app.';

  @override
  String get businessAddress => 'Business address';

  @override
  String get connect => 'Connect';

  @override
  String get scanConnectCode => 'Scan the code';

  @override
  String get connectInvalidAddress => 'That is not an address.';

  @override
  String get connectUnreachable => 'Nothing answered at that address. Check it, and that the tablet is online.';

  @override
  String get connectNotABusiness => 'That address is not a business on ninja.';

  @override
  String get connectPaused => 'This business is paused. Its owner can see why in the admin app.';

  @override
  String get cancel => 'Cancel';

  @override
  String get thisDevice => 'This device';

  @override
  String get connectedTo => 'Connected to';

  @override
  String get changeBusiness => 'Change business';

  @override
  String get changeBusinessConfirm =>
      'Sign out and forget this business. The tablet starts over at the connect screen.';

  @override
  String get language => 'Language';

  @override
  String get theme => 'Theme';

  @override
  String get themeLight => 'Light';

  @override
  String get themeDark => 'Dark';

  @override
  String get signInFailed => 'Sign-in failed';

  @override
  String get accessDeniedTitle => 'Access denied';

  @override
  String get accessDeniedDescription => 'No access.';

  @override
  String get retry => 'Retry';

  @override
  String get noOrders => 'Nothing to prepare';

  @override
  String get ready => 'Ready';

  @override
  String get recipeUnavailable => 'Recipe not available';

  @override
  String get history => 'History';

  @override
  String get noHistory => 'Nothing ready yet today';

  @override
  String get bringBack => 'Bring back';

  @override
  String get counter => 'Counter';

  @override
  String get pickup => 'Pickup';

  @override
  String get walkIn => 'Walk-in';

  @override
  String newOrderToast(int orderId) {
    return 'New order #$orderId';
  }

  @override
  String newOrderToastFrom(String name, int orderId) {
    return 'New order #$orderId from $name';
  }

  @override
  String get failedToUpdate => 'Could not update the order';

  @override
  String get toastSuccess => 'Success';

  @override
  String get toastError => 'Something went wrong';

  @override
  String get toastInfo => 'Heads up';

  @override
  String get toastWarning => 'Warning';

  @override
  String get somethingWentWrong => 'Something went wrong!';

  @override
  String get email => 'Email';

  @override
  String get enterEmail => 'Enter email address';

  @override
  String get password => 'Password';

  @override
  String get enterPassword => 'Enter your password';

  @override
  String get signIn => 'Sign In';

  @override
  String get error => 'Error';

  @override
  String get invalidCredentials => 'Invalid username or password. Please try again.';

  @override
  String get enterBothFields => 'Please enter both username and password.';

  @override
  String get kiosk => 'Kiosk mode';

  @override
  String get kioskHint =>
      'Pins the kitchen display so Home, Recents and notifications are out of reach. Silent and complete once the tablet is set up with this app as device owner; otherwise Android asks first and a swipe can leave.';

  @override
  String get kioskDeviceOwner => 'Device owner: the display pins itself';

  @override
  String get kioskNotDeviceOwner => 'Not device owner: Android screen pinning only';

  @override
  String get kioskPinned => 'Pinned';

  @override
  String get kioskNotPinned => 'Not pinned';

  @override
  String get startKiosk => 'Start kiosk';

  @override
  String get stopKiosk => 'Stop kiosk';

  @override
  String get noBranchTitle => 'No branch assigned';

  @override
  String get noBranchDescription => 'Ask the owner to assign a branch.';

  @override
  String get kdsNotInPlan => 'The kitchen display is not in your plan';

  @override
  String get kdsNotInPlanNote =>
      'Orders still reach the till as before. Ask the platform to add the kitchen display to your subscription.';

  @override
  String get appVersion => 'App version';

  @override
  String get appVersionHint =>
      'New builds come from the platform\'s download page. The app looks for one when it starts and every few hours, and installs it when it has just started, or overnight on a kiosk tablet. Otherwise tap Install.';

  @override
  String appVersionInstalled(String version, int build) {
    return 'Version $version (build $build)';
  }

  @override
  String get updateUpToDate => 'Up to date';

  @override
  String get updateChecking => 'Checking for updates…';

  @override
  String updateDownloading(int percent) {
    return 'Downloading update… $percent%';
  }

  @override
  String updateReady(String version) {
    return 'Version $version is ready to install';
  }

  @override
  String get updateInstalling => 'Installing… the app reopens by itself';

  @override
  String get updateNeedsPermission =>
      'Allow installs from this app in the settings Android opened, then tap Install again';

  @override
  String get updateFailed => 'Could not check for updates';

  @override
  String get checkForUpdates => 'Check for updates';

  @override
  String get installUpdate => 'Install';

  @override
  String get kitchenPrinting => 'Print kitchen tickets';

  @override
  String get kitchenPrintingHint =>
      'This device prints each station\'s tickets on its printer. One device in the shop is enough; keep it on.';

  @override
  String get kitchenTicketReprint => 'REPRINT';

  @override
  String get kitchenTicketTest => 'TEST';

  @override
  String get kitchenTicketTestBody => 'This station\'s printer works';

  @override
  String kitchenPrinterStuck(String stations) {
    return 'Kitchen tickets are not printing: $stations';
  }

  @override
  String get kitchenPrinterStuckHint => 'Check the printer is on, has paper and its address is right.';

  @override
  String get starting => 'Starting…';

  @override
  String get sourceTalabat => 'Talabat';

  @override
  String platformRiderAt(String time) {
    return 'Rider at $time';
  }

  @override
  String get platformCollect => 'Customer collects';

  @override
  String get platformOwnRider => 'Our rider';

  @override
  String get platformCancelled => 'Cancelled on Talabat';

  @override
  String get orderCancelled => 'Cancelled. Stop making it.';

  @override
  String get cancelledRemove => 'OK, remove';

  @override
  String orderCancelledToast(int orderId) {
    return 'Order #$orderId was cancelled';
  }

  @override
  String get itemCancelled => 'Cancelled';

  @override
  String itemPartCancelled(int count) {
    return '$count cancelled';
  }

  @override
  String waitingToSend(int count) {
    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$count waiting to send',
      one: '1 waiting to send',
    );
    return '$_temp0';
  }
}
