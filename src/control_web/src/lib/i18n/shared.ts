// The strings more than one area uses, as the web alone has them (lib/i18n/index.ts)
export const sharedMessages = {
  // Brand / chrome
  tenants: 'Tenants',
  themeLight: 'Light',
  themeDark: 'Dark',
  businessType: 'What kind of place is it?',
  businessTypeHint:
    'Picks the modules the business starts with and the add-ons ticked below. The owner can change any of them later in admin.',
  businessCoffeeShop: 'Coffee shop',
  businessRestaurant: 'Restaurant',
  businessCloudKitchen: 'Cloud kitchen',
  businessGameStation: 'Game station',
  businessOther: 'Something else',
  backToTenants: 'Back to tenants',

  // Tenants list
  newTenant: 'New tenant',
  name: 'Name',
  slug: 'Slug',
  kind: 'Kind',
  status: 'Status',
  lastError: 'Last error',
  subscriptionStatus: 'Subscription',
  upgradeAll: 'Upgrade all',
  upgradeAllNote:
    '{count} running tenants, one after another; each is backed up first and rolls back on its own if it does not come up.',

  // Updates: where a stack stands against what its tag points to now
  updateAvailable: 'Update available',
  version: 'Version',
  socialSignIn: 'Google & Apple sign-in',
  socialSignInHint:
    "Customers sign in with Google or Apple through Ninja's own apps; nothing to set up for the business. Off leaves the phone number's code.",
  googleMaps: 'Google Maps',
  googleMapsHint:
    "Address search and Google's map in the business's apps, on Ninja's keys (each search is billed to Ninja). Off keeps the free map and a pasted link.",
  googleMapsNoKeys:
    'The platform has no Google Maps keys yet (Platform page, Google Maps tab): turned on, the business keeps the free map until they are saved.',
  cancel: 'Cancel',
  optional: 'Optional',
  start: 'Start',

  // Errors / generic
  somethingWentWrong: 'Something went wrong!',
  save: 'Save',
  refresh: 'Refresh',
  more: 'More',
  none: 'None',
  english: 'English',
  arabic: 'Arabic',
  light: 'Light',
  dark: 'Dark',
  tabAudit: 'Audit',
  tabQueue: 'Queue',
  nodeRoom: 'Room',
  email: 'Email',
  laneRunning: 'running',
  tabBackups: 'Backups',

  // Capacity
  capacity: 'Capacity',
  memory: 'Memory',
  stackFootprint: 'Per stack',

  // Audit
  audit: 'Audit',
  at: 'When',
  source: 'Source',
  detail: 'Details',
  plan: 'Plan',
  timeZone: 'Time zone',

  // Brand
  brand: 'Brand',
  defaultOption: 'Default',
  featureReservations: 'Reservations',
  featureTimeBilling: 'Time billing',
  featureLoyalty: 'Loyalty points',
  featureTabs: 'Customer tabs',
  featureInventory: 'Inventory',
  featureFinance: 'Finance',
  featurePayroll: 'Payroll',
  featureKds: 'Kitchen display',
  featureOnlinePayments: 'Online payments',
  featureDelivery: 'Delivery',
  featureAi: 'Ninja AI',
  featureCallCentre: 'Call centre',
  previewLive: 'Live',
  image: 'Image',

  // Backups
  backups: 'Backups',
  createBackup: 'Back up now',
  download: 'Download',
  size: 'Size',
  offsite: 'Off the box',
  connections: 'Postgres connections',
}
