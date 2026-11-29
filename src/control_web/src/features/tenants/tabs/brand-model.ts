import type { BrandDto } from '@ninja/api/control'
import { type BrandImages } from '@/lib/brand-slots'
import { MENU_LAYOUTS, PLACES_LAYOUTS } from './brand-options'

export const DEFAULT = '__default__'

export const menuLayoutOf = (v: string | null | undefined) => (MENU_LAYOUTS.some((m) => m.key === v) ? v! : DEFAULT)

export const placesLayoutOf = (v: string | null | undefined) => (PLACES_LAYOUTS.some((m) => m.key === v) ? v! : DEFAULT)

export const imagesOf = (brand: BrandDto): BrandImages => ({
  logoUrl: brand.logoUrl,
  logoDarkUrl: brand.logoDarkUrl,
  wordmarks: brand.wordmarks,
  cover: brand.cover?.url ?? null,
})
