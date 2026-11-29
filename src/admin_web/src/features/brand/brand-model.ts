import { AxiosError } from 'axios'
import { type TenantFeatures, type TenantThemeDto } from '@ninja/api/tenant'
import { ARABIC_FONTS, knownFont, LATIN_FONTS } from '@ninja/web-core/brand-fonts'
import { type ImageSlot } from '@/lib/brand-slots'
import { type TranslationKey } from '@/lib/i18n'

export const FEATURE_ROWS: {
  key: keyof TenantFeatures
  label: TranslationKey
  needsPlaces?: boolean
  addon?: boolean
  /** Another module it works through: off, this one cannot be switched on */
  needs?: keyof TenantFeatures
  needsLabel?: TranslationKey
}[] = [
  // Both hang off a place: a cloud kitchen, with none, is not offered them
  { key: 'reservations', label: 'featureReservations', needsPlaces: true },
  { key: 'timeBilling', label: 'featureTimeBilling', needsPlaces: true },
  { key: 'loyalty', label: 'featureLoyalty' },
  { key: 'tabs', label: 'featureTabs' },
  { key: 'inventory', label: 'featureInventory' },
  { key: 'finance', label: 'featureFinance' },
  { key: 'payroll', label: 'featurePayroll' },
  { key: 'kds', label: 'featureKds' },
  // An add-on on every plan: not offered at all until it is bought
  { key: 'onlinePayments', label: 'featureOnlinePayments', addon: true },
  // Delivery and pickup orders paid before the branch sees them; with online payments only
  {
    key: 'payAhead',
    label: 'featurePayAhead',
    addon: true,
    needs: 'onlinePayments',
    needsLabel: 'featureNeedsOnlinePayments',
  },
  { key: 'delivery', label: 'featureDelivery', addon: true },
  // Every AI helper and the owner's assistant: in Pro, bought on top of the others
  { key: 'ai', label: 'featureAi' },
  // Staff given every branch take the phone orders for all of them; bought on its own
  { key: 'callCentre', label: 'featureCallCentre', addon: true },
]

/** The two slots every business fills and the cover photo, then the four variants behind a disclosure. */
export const MAIN_SLOTS: { slot: ImageSlot; label: TranslationKey }[] = [
  { slot: 'logo', label: 'brandLogo' },
  { slot: 'wordmark-en', label: 'brandWordmarkEn' },
]

export const VARIANT_SLOTS: { slot: ImageSlot; label: TranslationKey }[] = [
  { slot: 'logo-dark', label: 'brandLogoDark' },
  { slot: 'wordmark-en-dark', label: 'brandWordmarkEnDark' },
  { slot: 'wordmark-ar', label: 'brandWordmarkAr' },
  { slot: 'wordmark-ar-dark', label: 'brandWordmarkArDark' },
]

export const RADIUS_LABELS: Record<string, TranslationKey> = {
  none: 'radiusNone',
  sm: 'radiusSm',
  md: 'radiusMd',
  lg: 'radiusLg',
  xl: 'radiusXl',
}

export const DEFAULT_COLOR = '#18181b'

export const NONE = '__default__'

/** The server's one-line reason, when the error carried ProblemDetails. */
export function problemDetail(e: unknown): string | undefined {
  if (!(e instanceof AxiosError)) return undefined
  const data = e.response?.data as { detail?: string } | undefined
  return data?.detail
}

export type ThemeForm = {
  accent: string
  surface: string
  radius: string
  headerSize: string
  mode: string
  fontLatin: string
  fontArabic: string
  darkPrimary: string
  darkAccent: string
  darkSurface: string
  /** The dock's colour: '' a deep shade of the brand colour, 'neutral' black */
  slab: string
  /** How the menu lists the items: '' the swiped cards; 'row' a list, 'card' a photo grid, 'compact' text rows, 'hero' magazine cards */
  menuItem: string
  /** How the Book tab lists the places: '' a big card each, 'list' a slim row each, 'grid' two small tiles a row */
  places: string
}

export const toThemeForm = (t: TenantThemeDto): ThemeForm => ({
  accent: t.accent ?? '',
  surface: t.surface ?? '',
  radius: t.radius ?? '',
  headerSize: t.headerSize ?? '',
  mode: t.mode ?? '',
  // A family the catalog no longer has shows (and saves) as the default
  fontLatin: knownFont(t.fontLatin, LATIN_FONTS) ?? '',
  fontArabic: knownFont(t.fontArabic, ARABIC_FONTS) ?? '',
  darkPrimary: t.dark?.primary ?? '',
  darkAccent: t.dark?.accent ?? '',
  darkSurface: t.dark?.surface ?? '',
  slab: t.slab === 'neutral' ? 'neutral' : '',
  // Rows are what a business gets when it chooses nothing, so a saved 'row' reads as that
  menuItem: ['card', 'compact', 'hero', 'deck', 'tiles'].includes(t.layout?.menuItem ?? '')
    ? (t.layout?.menuItem ?? '')
    : '',
  // Cards are what a business gets when it chooses nothing, so a saved 'cards' reads as that
  places: ['list', 'grid'].includes(t.layout?.places ?? '') ? (t.layout?.places ?? '') : '',
})

export const orNull = (v: string) => v.trim().toLowerCase() || null

export const fromThemeForm = (f: ThemeForm): TenantThemeDto => {
  const dark = {
    primary: orNull(f.darkPrimary),
    accent: orNull(f.darkAccent),
    surface: orNull(f.darkSurface),
  }
  return {
    accent: orNull(f.accent),
    surface: orNull(f.surface),
    radius: f.radius || null,
    headerSize: f.headerSize || null,
    mode: f.mode || null,
    fontLatin: f.fontLatin || null,
    fontArabic: f.fontArabic || null,
    dark: dark.primary || dark.accent || dark.surface ? dark : null,
    // Ninja is the only style for now, worn whole
    style: 'ninja',
    slab: f.slab || null,
    // The parts the business picks for now: the menu's style and the Book tab's
    layout:
      f.menuItem || f.places
        ? {
            menuItem: f.menuItem || null,
            categories: null,
            header: null,
            buttons: null,
            surface: null,
            density: null,
            places: f.places || null,
          }
        : null,
  }
}

export type TillItems = 'photos' | 'compact'

/** A stored style the till draws; anything else (none yet, an older stack) is photos. */
export const tillItemsOf = (v: string | null | undefined): TillItems => (v === 'compact' ? 'compact' : 'photos')
