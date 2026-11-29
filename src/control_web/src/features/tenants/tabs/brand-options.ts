import { type TranslationKey } from '@/lib/i18n'

/** The menu's styles the business may choose (the brand's menu item part); none is the classic list */
export const MENU_LAYOUTS: { key: string; label: TranslationKey }[] = [
  { key: 'card', label: 'menuLayoutGrid' },
  { key: 'compact', label: 'menuLayoutCompact' },
  { key: 'hero', label: 'menuLayoutMagazine' },
  { key: 'deck', label: 'menuLayoutCards' },
  { key: 'tiles', label: 'menuLayoutTiles' },
]

/** How the Book tab may list the places (the brand's places part); none is a big card each */
export const PLACES_LAYOUTS: { key: string; label: TranslationKey }[] = [
  { key: 'list', label: 'placesLayoutList' },
  { key: 'grid', label: 'placesLayoutGrid' },
]

export const RADIUS_LABELS: Record<string, TranslationKey> = {
  none: 'radiusNone',
  sm: 'radiusSm',
  md: 'radiusMd',
  lg: 'radiusLg',
  xl: 'radiusXl',
}
