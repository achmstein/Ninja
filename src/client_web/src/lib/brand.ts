import { useEffect } from 'react'
import { useQuery, type QueryClient } from '@tanstack/react-query'
import { create } from 'zustand'
import { type TenantFeatures, type TenantResponse, type TenantWordmark } from '@ninja/api/tenant'
import { useArabicStyle, useLanguage, type Language } from '@/lib/i18n'
import { useBusinessTheme } from '@/context/theme-provider'
import { useTheme, type ResolvedTheme } from '@/context/theme-provider'
import { getTenantOptions } from '../api/queries'
import { applyBrandTheme, type BrandThemeInput } from './brand-theme'
import { formatPhone, telHref } from './phone'
import { draftedTheme, onDraftedTheme } from './preview'

/**
 * The tenant this stack runs for: name, color, logo, feature switches.
 * Read once at boot (anonymous endpoint), kept in the query cache for the
 * session and mirrored to localStorage so the next boot paints the brand
 * before the network answers.
 */
export type Brand = TenantResponse
export type FeatureKey = keyof TenantFeatures

const CACHE_KEY = 'ninja-brand'
const APP = 'client'
const BOOT_TIMEOUT_MS = 2500

export const ALL_FEATURES: TenantFeatures = {
  reservations: true,
  timeBilling: true,
  loyalty: true,
  tabs: true,
  inventory: true,
  finance: true,
  payroll: true,
  kds: true,
  onlinePayments: true,
  delivery: true,
  // A call centre waits to be bought: branch tills keep offering the nearer branch
  callCentre: false,
}

export const brandQueryOptions = () => ({
  ...getTenantOptions(),
  staleTime: Infinity,
  gcTime: Infinity,
})

export const brandQueryKey = () => getTenantOptions().queryKey

function readCachedBrand(): Brand | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    const brand = raw ? (JSON.parse(raw) as Partial<Brand>) : null
    // A cache written by an older build lacks fields this one reads
    return brand?.wordmarks ? (brand as Brand) : null
  } catch {
    return null
  }
}

function writeCachedBrand(brand: Brand) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(brand))
  } catch {
    // Private mode or a full quota: the next boot just waits for the network
  }
}

/**
 * Before the first render: the cached brand goes straight into the cache and
 * onto the page, and the network copy replaces it when it arrives. With no
 * cache we wait for the network, briefly, so the first paint is not unbranded.
 */
/**
 * Whether the edge said the business is paused: its stack is off and every API
 * call answers 503 { code: "paused" }. Set from the boot fetch, whenever it
 * lands; the app then shows a notice instead of a menu that cannot load.
 */
/**
 * Where this business is, for reading a phone number (lib/phone reads one
 * against its country, however it is typed), and a mobile written the way the
 * country writes it, to show in the field. The tenant sends both with the rest
 * of its locale; until they land, only a number with its country code reads.
 */
export function usePhoneRule(): { country: string; placeholder: string } {
  const locale = useBrand()?.locale
  return { country: locale?.country ?? '', placeholder: locale?.phonePlaceholder ?? '' }
}

/** The business's country for code outside React, from the brand as the cache holds it */
const phoneCountryNow = (): string => brandNow()?.locale.country ?? ''

let brandCache: QueryClient | null = null

/** The brand as the cache holds it now, for code outside React; undefined before it is known */
export function brandNow(): Brand | undefined {
  return brandCache?.getQueryData<Brand>(brandQueryKey())
}

/**
 * A kept number as people here write it (010 12345678, or +44 … for one from
 * abroad), for showing. Inside a left-to-right isolate, so in an Arabic line
 * its groups keep their order; a field's value takes formatPhone instead.
 */
export const showPhone = (stored: string | null | undefined): string => {
  const shown = formatPhone(stored, phoneCountryNow())
  return shown ? `\u2066${shown}\u2069` : shown
}

/** The tel: link that dials a kept number. */
export const callHref = (stored: string | null | undefined): string => telHref(stored, phoneCountryNow())

export const usePaused = create<{ paused: boolean; set: (paused: boolean) => void }>((set) => ({
  paused: false,
  set: (paused) => set({ paused }),
}))

function pausedBy(error: unknown): boolean {
  const response = (error as { response?: { status?: number; data?: { code?: string } } } | null)?.response
  return response?.status === 503 && response.data?.code === 'paused'
}

declare global {
  interface Window {
    /** The brand index.html asked for as the page arrived; null when that failed */
    __brandRequest?: Promise<Brand | null>
  }
}

export async function bootBrand(queryClient: QueryClient) {
  brandCache = queryClient
  const cached = readCachedBrand()
  if (cached) {
    queryClient.setQueryData(brandQueryKey(), cached)
    applyBrand(cached)
  } else if (window.__brandRequest) {
    // A first visit: the answer to the request index.html started while the script was on its way, most often
    // in hand already, is drawn from at once, the way the last visit's would be; the query below still checks it
    const early = await window.__brandRequest
    if (early) {
      queryClient.setQueryData(brandQueryKey(), early)
      writeCachedBrand(early)
      useLanguage.getState().followBusiness(early.locale)
      applyBrand(early)
      void queryClient.prefetchQuery({ ...brandQueryOptions(), staleTime: 0 })
      return
    }
  }

  // Mirrored to localStorage the moment it lands, not only from
  // useBrandEffects after the first render: the OIDC config reads the
  // tenant's authority from there before anything mounts, so a first visit
  // must not fall back to the build's realm.
  const fetching = queryClient.prefetchQuery({ ...brandQueryOptions(), staleTime: 0 }).then(() => {
    // prefetchQuery never throws: a failure sits on the query's state
    const error = queryClient.getQueryState(brandQueryKey())?.error
    if (error) {
      if (pausedBy(error)) usePaused.getState().set(true)
      return
    }
    const fresh = queryClient.getQueryData<Brand>(brandQueryKey())
    if (fresh) {
      writeCachedBrand(fresh)
      // A first visit waits for this: the business's language before the first render
      useLanguage.getState().followBusiness(fresh.locale)
    }
  })
  if (!cached) {
    await Promise.race([fetching, new Promise((resolve) => setTimeout(resolve, BOOT_TIMEOUT_MS))])
  }
}

/** Head tags and theme tokens for this brand. */
export function applyBrand(brand: Brand) {
  // The language the business's setting allows: its only one, else its default until the customer picks
  const language = useLanguage.getState().followBusiness(brand.locale)
  // Which Arabic the business speaks, and the light or dark a person who never chose starts in
  useArabicStyle.getState().set(brand.locale?.arabicStyle)
  useBusinessTheme.getState().set(brand.theme?.mode)
  setLink('icon', brand.icons.favicon, 'image/png')
  setLink('apple-touch-icon', brand.icons.appleTouch)
  setLink('manifest', `/api/tenant/manifest?app=${APP}&lang=${language}`)
  // Under a preview, the panel's unsaved seeds paint over the saved ones
  paint(draftedTheme() ?? brand)
}

/** The seeds as tokens on the page, so a draft moves them too. */
function paint(input: BrandThemeInput | null | undefined) {
  applyBrandTheme(input)
}

function setLink(rel: string, href: string, type?: string) {
  let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!link) {
    link = document.createElement('link')
    link.rel = rel
    document.head.appendChild(link)
  }
  if (type) link.type = type
  if (link.getAttribute('href') !== href) link.setAttribute('href', href)
}

export function useBrand(): Brand | undefined {
  return useQuery(brandQueryOptions()).data
}

/** Keeps the page's head and theme in step with the brand and the language. Mount once. */
export function useBrandEffects() {
  const brand = useBrand()
  const language = useLanguage((s) => s.language)
  useEffect(() => {
    if (!brand) return
    applyBrand(brand)
    writeCachedBrand(brand)
  }, [brand, language])
  useEffect(() => onDraftedTheme((input) => paint(input ?? brand)), [brand])
}

/** The tenant's name in the current language. */
export function useBrandName(): string {
  const brand = useBrand()
  const language = useLanguage((s) => s.language)
  return brandDisplayName(brand, language)
}

export function brandDisplayName(brand: Brand | undefined, language: Language): string {
  if (!brand) return ''
  return (language === 'ar' ? brand.name.ar : brand.name.en) || brand.name.en || brand.name.ar || ''
}

/**
 * The wide lockup for a language and colour scheme, falling back the way
 * the slots are meant to: the dark one to the light one, Arabic to English,
 * and null when the tenant has none (the mark and the name stand in).
 */
export function wordmarkFor(
  brand: Brand | undefined,
  language: Language,
  scheme: ResolvedTheme
): TenantWordmark | null {
  if (!brand) return null
  const w = brand.wordmarks
  const order =
    language === 'ar'
      ? scheme === 'dark'
        ? [w.arDark, w.ar, w.enDark, w.en]
        : [w.ar, w.en]
      : scheme === 'dark'
        ? [w.enDark, w.en]
        : [w.en]
  return order.find((x) => x != null) ?? null
}

/** The square mark for a colour scheme; the dark one falls back to the light one. */
export function logoFor(brand: Brand | undefined, scheme: ResolvedTheme): string | null {
  if (!brand) return null
  return (scheme === 'dark' ? brand.logoDarkUrl : null) ?? brand.logoUrl ?? null
}

export function useBrandWordmark(): TenantWordmark | null {
  const brand = useBrand()
  const language = useLanguage((s) => s.language)
  const { resolvedTheme } = useTheme()
  return wordmarkFor(brand, language, resolvedTheme)
}

export function useBrandLogo(): string | null {
  const { resolvedTheme } = useTheme()
  return logoFor(useBrand(), resolvedTheme)
}

/** Every switch on until the brand is known, so nothing flashes off and back. */
export function useFeatures(): TenantFeatures {
  return useBrand()?.features ?? ALL_FEATURES
}

/**
 * A cloud kitchen has no tables: nothing to scan, every order is
 * collected. Said by the kind of place the business was created as.
 */
export function useIsCloudKitchen(): boolean {
  return useBrand()?.businessType === 'cloud_kitchen'
}

/** Where customers open the menu; this origin when provisioning has not said. */
export function useCustomerOrigin(): string {
  return useBrand()?.customerUrl ?? window.location.origin
}
