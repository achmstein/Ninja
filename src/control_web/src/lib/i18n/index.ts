// The whole control-panel dictionary. The console is Ninja's own, not a
// tenant surface, so it speaks English only: a business's Arabic lives in the
// tenant data this edits, never in the chrome around it.
import { commonMessages } from './common'
import { componentsMessages } from './components'
import { computedMessages } from './computed'
import { libMessages } from './lib'
import { platformMessages } from './platform'
import { routesMessages } from './routes'
import { sharedMessages } from './shared'
import { tenantsMainMessages } from './tenants-main'
import { tenantsTabsMessages } from './tenants-tabs'

type PluralForms = Record<string, string>

type Message = string | { plural: string; forms: PluralForms }

// Each area keeps its own strings beside the others (lib/i18n/<area>.ts)
const dictionary = {
  ...commonMessages,
  ...componentsMessages,
  ...computedMessages,
  ...libMessages,
  ...platformMessages,
  ...routesMessages,
  ...sharedMessages,
  ...tenantsMainMessages,
  ...tenantsTabsMessages,
} satisfies Record<string, Message>

export type TranslationKey = keyof typeof dictionary

export type TranslateParams = Record<string, string | number>

const pluralRules = new Intl.PluralRules('en-US')

function format(entry: Message, params?: TranslateParams): string {
  let template: string
  if (typeof entry === 'string') {
    template = entry
  } else {
    const count = Number(params?.[entry.plural] ?? 0)
    template = entry.forms[`=${count}`] ?? entry.forms[pluralRules.select(count)] ?? entry.forms.other ?? ''
  }
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (whole, name) => (name in params ? String(params[name]) : whole))
}

export function useT() {
  return (key: TranslationKey, params?: TranslateParams) => format(dictionary[key], params)
}

// For code living outside the React tree (query-cache error handlers)
export function translate(key: TranslationKey, params?: TranslateParams): string {
  return format(dictionary[key], params)
}

/** The BCP 47 tag every Intl formatter and toLocale*() call should use. */
export function useLocale(): string {
  return 'en-US'
}
