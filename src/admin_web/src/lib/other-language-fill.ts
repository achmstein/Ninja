import { createContext } from 'react'
import { type LocalizedValue } from './localized-value'

/**
 * Filling the other language of a two-language text: whether there is an assistant to ask,
 * whether it is asking, and the text with its empty language filled (what was typed stays)
 */
export type OtherLanguageFill = {
  available: boolean
  isPending: boolean
  fill: (label: string, value: LocalizedValue, long: boolean) => Promise<LocalizedValue>
}

const none: OtherLanguageFill = { available: false, isPending: false, fill: async (_label, value) => value }

/**
 * The hook a shared field asks for it with. The assistant feature gives the real one at the app's
 * root (main.tsx); without it a field has no assistant. One stable function, so it is a hook like any other
 */
export const OtherLanguageFillHook = createContext<() => OtherLanguageFill>(() => none)
