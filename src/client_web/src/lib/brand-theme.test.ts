import { describe, expect, it } from 'vitest'
import { brandColors, brandTokens } from './brand-theme'

describe('the slab', () => {
  it('is a deep shade of the brand colour, raised on dark', () => {
    const { light, dark } = brandColors({ primaryColor: '#1e6f5c' })
    expect(light.slab?.l).toBeCloseTo(0.23)
    expect(dark.slab?.l).toBeCloseTo(0.28)
    expect(light.slab?.h).toBeCloseTo(light.primary!.h)
    // Its ink is the light one, on either scheme
    expect(light.slabInk?.l).toBeGreaterThan(0.9)
    expect(dark.slabInk?.l).toBeGreaterThan(0.9)
  })

  it('reaches the page as --slab and --slab-ink', () => {
    const tokens = brandTokens({ primaryColor: '#b4452c' })
    expect(tokens.light['--slab']).toMatch(/^oklch\(0\.230 /)
    expect(tokens.dark['--slab-ink']).toBeDefined()
  })

  it('stays near-black when the business wants its dock neutral, the buttons keeping the colour', () => {
    const tokens = brandTokens({ primaryColor: '#b4452c', theme: { slab: 'neutral' } })
    expect(tokens.light['--slab']).toBeUndefined()
    expect(tokens.light['--primary']).toBeDefined()
  })

  it('is left to the neutral theme when the brand sets no colour', () => {
    expect(brandTokens({}).light['--slab']).toBeUndefined()
  })
})

describe('brand theme fonts', () => {
  it('reads a family outside the catalog as the default', () => {
    const tokens = brandTokens({ theme: { fontLatin: 'Nunito', fontArabic: 'Readex Pro' } })
    expect(tokens.fontLatin).toBeNull()
    expect(tokens.light['--font-latin']).toBeUndefined()
    expect(tokens.light['--font-arabic']).toBe("'Readex Pro'")
  })

  it('keeps the brand colour on the slab only where it stands out there', () => {
    // A yellow stands out on the near-black slab
    const yellow = brandColors({ primaryColor: '#f5c518', theme: { slab: 'neutral' } })
    expect(yellow.light.slabPrimary).toEqual(yellow.light.primary)
    // A dark brown on its own deep shade does not: the slab's ink stands in
    const brown = brandColors({ primaryColor: '#3b2416' })
    expect(brown.light.slabPrimary).toEqual(brown.light.slabInk)
    expect(brandTokens({ primaryColor: '#3b2416' }).light['--slab-primary']).toBeDefined()
  })
})
