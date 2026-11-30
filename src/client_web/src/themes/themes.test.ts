import { describe, expect, it } from 'vitest'
import { screenOf, themeOf, type Theme } from '.'
import { ninja } from './ninja'

describe('themes', () => {
  it('a business with no theme, or one of the old styles, gets Ninja', () => {
    expect(themeOf(undefined)).toBe(ninja)
    expect(themeOf(null)).toBe(ninja)
    expect(themeOf('classic')).toBe(ninja)
    expect(themeOf('ninja')).toBe(ninja)
  })

  it('a page a theme leaves out is drawn by Ninja', () => {
    const own = () => null
    const partial: Theme = { key: 'ninja', name: { en: 'Partial', ar: 'جزئي' }, screens: { item: own } }
    expect(screenOf(partial, 'item')).toBe(own)
    expect(screenOf(partial, 'menu')).toBe(ninja.screens.menu)
  })

  it('Ninja draws every page', () => {
    for (const screen of Object.values(ninja.screens)) expect(typeof screen).toBe('function')
  })
})
