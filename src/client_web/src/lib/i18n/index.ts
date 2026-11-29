import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { LocalizedText } from '@ninja/api/catalog'
import { formatMoney, formatMoneyWhole, useCurrencyCode } from '@/lib/currency'
import { openingLanguage } from '@/lib/opening-language'
import { preview } from '@/lib/preview'
import { arStandard } from '../i18n.ar-standard'
import { messages, messagesArStandard, type Message } from '../i18n.gen'
// Strings that only exist on the web (the mobile app has no equivalent —
// e.g. it is always authenticated, so it never asks visitors to sign in).
import { appMessages } from './app'
import { authMessages } from './auth'
import { billsMessages } from './bills'
import { commonMessages } from './common'
import { componentsMessages } from './components'
import { computedMessages } from './computed'
import { deliveryMessages } from './delivery'
import { installMessages } from './install'
import { libMessages } from './lib'
import { menuMessages } from './menu'
import { orderMessages } from './order'
import { payMessages } from './pay'
import { placesMessages } from './places'
import { routesMessages } from './routes'
import { sharedMessages } from './shared'
import { shellMessages } from './shell'

export type Language = 'en' | 'ar'

// Each area keeps its own strings beside the others (lib/i18n/<area>.ts)
const webExtras = {
  ...appMessages,
  ...authMessages,
  ...billsMessages,
  ...commonMessages,
  ...componentsMessages,
  ...computedMessages,
  ...deliveryMessages,
  ...installMessages,
  ...libMessages,
  ...menuMessages,
  ...orderMessages,
  ...payMessages,
  ...placesMessages,
  ...routesMessages,
  ...sharedMessages,
  ...shellMessages,
}

const dictionary = { ...messages, ...webExtras }

export type TranslationKey = keyof typeof dictionary

type LanguageState = {
  language: Language
  /** The customer picked the language on the settings page; the business's default never overrides that */
  chosen: boolean
  setLanguage: (language: Language) => void
  /** The business's brand is known: its only language, else its default unless the customer chose */
  followBusiness: (
    locale: { language?: string | null; contentLanguages?: string | null } | null | undefined
  ) => Language
}

/** Under the control panel's preview the choice lives in memory only, so the frame never changes a real visitor's language */
const memoryStorage = (() => {
  const store = new Map<string, string>()
  return {
    getItem: (name: string) => store.get(name) ?? null,
    setItem: (name: string, value: string) => void store.set(name, value),
    removeItem: (name: string) => void store.delete(name),
  }
})()

export const useLanguage = create<LanguageState>()(
  persist(
    (set, get) => ({
      language: preview.language ?? 'ar',
      chosen: false,
      setLanguage: (language) => {
        applyDirection(language)
        set({ language, chosen: true })
      },
      followBusiness: (locale) => {
        const { language: current, chosen } = get()
        const language = openingLanguage({
          contentLanguages: locale?.contentLanguages,
          businessDefault: locale?.language,
          chosen: chosen ? current : null,
          previewLanguage: preview.language,
        })
        if (language !== current) {
          applyDirection(language)
          set({ language })
        }
        return language
      },
    }),
    {
      name: 'ninja-language',
      storage: createJSONStorage(() => (preview.active ? memoryStorage : localStorage)),
      onRehydrateStorage: () => (state) => {
        applyDirection(state?.language ?? preview.language ?? 'ar')
      },
    }
  )
)

function applyDirection(language: Language) {
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
  document.documentElement.lang = language
}

export type TranslateParams = Record<string, string | number>

/**
 * Which Arabic the business speaks, from its brand: the dictionary's own Arabic
 * is Egyptian; Modern Standard lives in ./i18n.ar-standard and wins when
 * the business chose it.
 */
export const useArabicStyle = create<{ standard: boolean; set: (style: string | null | undefined) => void }>()(
  (set) => ({
    standard: false,
    set: (style) => set({ standard: style === 'standard' }),
  })
)

function standardArabic(key: string, language: Language) {
  return language === 'ar' && useArabicStyle.getState().standard
    ? (arStandard[key] ?? (messagesArStandard as Record<string, string | Record<string, string>>)[key])
    : undefined
}

function format(entry: Message, language: Language, params?: TranslateParams, key?: string): string {
  const standard = key ? standardArabic(key, language) : undefined
  let template: string
  if ('plural' in entry) {
    const count = Number(params?.[entry.plural] ?? 0)
    const forms = typeof standard === 'object' ? standard : entry[language]
    template = forms[`=${count}`] ?? forms.other ?? ''
  } else {
    template = (typeof standard === 'string' ? standard : entry[language]) || entry.en
  }
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (whole, name) => (name in params ? String(params[name]) : whole))
}

export function useT() {
  const language = useLanguage((s) => s.language)
  // Re-render when the business's Arabic arrives with its brand
  useArabicStyle((s) => s.standard)
  return (key: TranslationKey, params?: TranslateParams) => format(dictionary[key], language, params, key)
}

// For code living outside the React tree (the toast adapter)
export function translate(key: TranslationKey, params?: TranslateParams): string {
  return format(dictionary[key], useLanguage.getState().language, params, key)
}

// A price in the tenant's currency, matching the mobile app ("12.00 EGP" / "12.00 ج.م"),
// with its rate form ("12 EGP") and its discount form ("-12.00 EGP")
export function usePrice() {
  const language = useLanguage((s) => s.language)
  const currency = useCurrencyCode()
  type Value = number | string | null | undefined
  const price = (value: Value) => formatMoney(value, currency, language)
  return Object.assign(price, {
    whole: (value: Value) => formatMoneyWhole(value, currency, language),
    discount: (value: Value) => `-${price(value)}`,
  })
}

// Picks the right side of a LocalizedText for the active language
export function useLocalized() {
  const language = useLanguage((s) => s.language)
  return (text: LocalizedText | null | undefined): string =>
    (language === 'ar' ? text?.ar : text?.en) || text?.en || text?.ar || ''
}
