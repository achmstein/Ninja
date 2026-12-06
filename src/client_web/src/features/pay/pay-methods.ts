import { type PayOptionsView } from '@ninja/api/sales'

/** A way to pay the checkout can open on (Sales PaymentSettings.IntegrationIdsFor) */
export type PayMethod = 'card' | 'wallet' | 'applepay'

const KEY = 'ninja-pay-method'

/** Apple Pay is only there on an Apple device's browser */
const applePayHere = () => typeof window !== 'undefined' && 'ApplePaySession' in window

/** The ways this business takes, as this phone can use them; a demo business pays by a pretend card */
export function methodsOf(options: PayOptionsView, applePay = applePayHere()): PayMethod[] {
  if (options.simulated) return ['card']
  return [
    ...(options.card ? (['card'] as const) : []),
    ...(options.wallet ? (['wallet'] as const) : []),
    ...(options.applePay && applePay ? (['applepay'] as const) : []),
  ]
}

/** The way chosen last time, where it is still taken; else the first */
export function startMethod(ways: readonly PayMethod[]): PayMethod {
  let last: string | null = null
  try {
    last = localStorage.getItem(KEY)
  } catch {
    // A private window keeps nothing
  }
  return ways.find((w) => w === last) ?? ways[0] ?? 'card'
}

export function rememberMethod(method: PayMethod) {
  try {
    localStorage.setItem(KEY, method)
  } catch {
    // A private window keeps nothing
  }
}
