// Generated API number fields are typed `number | string` (the backend
// serializes decimals loosely), so the money helpers accept both.
import { formatMoney, useCurrency } from '@/lib/currency'
import { useLanguage } from '@/lib/i18n'

// Localized currency suffix (EGP / ج.م). Callers all live inside components
// that re-render on language change, so reading the store here stays fresh.
/** A price in the business's currency: `12.50 EGP` / `12.50 ج.م`. */
export function formatEgp(value: number | string | undefined | null, signed = false): string {
  return formatMoney(value, useCurrency.getState().code, useLanguage.getState().language, signed)
}

export function toNumber(value: number | string | null | undefined): number {
  return Number(value ?? 0)
}
