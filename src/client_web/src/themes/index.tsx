import { createElement, type ComponentProps, type ComponentType, type ReactElement } from 'react'
import { useBrand } from '@/lib/brand'
import { ninja } from './ninja'
import type { Screens, Theme, ThemeKey } from './types'

export type { Screens, Theme } from './types'

/** Every theme a business can pick, by its key */
const themes: Record<ThemeKey, Theme> = { ninja }

/** The theme a key names; Ninja for none, or for a key this build does not know (the old styles) */
export function themeOf(key: string | null | undefined): Theme {
  return (key && key in themes ? themes[key as ThemeKey] : undefined) ?? ninja
}

/** The screen a theme draws a page with, else Ninja's */
export function screenOf<K extends keyof Screens>(theme: Theme, page: K): Screens[K] {
  return (theme.screens[page] ?? ninja.screens[page]) as Screens[K]
}

/**
 * A page drawn by the business's theme, with the data its feature's hook gave. The screen is the
 * registry's own function, the same one for as long as the business keeps its theme, so React keeps
 * its state; it is created with createElement because the compiler cannot see that from a variable.
 */
export function useThemedScreen<K extends keyof Screens>(page: K, props: ComponentProps<Screens[K]>): ReactElement {
  // The page's own screen type for its own props: TypeScript cannot follow K through createElement
  const screen = screenOf(themeOf(useBrand()?.theme?.style), page) as ComponentType<object>
  return createElement(screen, props as object)
}
