import { describe, expect, it } from 'vitest'
import { nextPage, pagesOf } from './order-steps'

describe('order pages', () => {
  it('the order first, then signing in, then the door; the last page sends it', () => {
    const pages = pagesOf({ signIn: true, address: true }, new Set())
    expect(pages).toEqual(['order', 'signIn', 'address'])
    expect(nextPage(pages, 'order')).toBe('signIn')
    expect(nextPage(pages, 'signIn')).toBe('address')
    expect(nextPage(pages, 'address')).toBeNull()
  })

  it('collected by a signed-in customer, the order is the only page and sends it', () => {
    const pages = pagesOf({ signIn: false, address: false }, new Set())
    expect(pages).toEqual(['order'])
    expect(nextPage(pages, 'order')).toBeNull()
  })

  it('a delivery always goes by its door, even one already chosen', () => {
    expect(pagesOf({ signIn: false, address: true }, new Set())).toEqual(['order', 'address'])
  })

  it('signing in passed through stays on the track, so the bar fills rather than shrinks', () => {
    expect(pagesOf({ signIn: false, address: true }, new Set(['order', 'signIn']))).toEqual([
      'order',
      'signIn',
      'address',
    ])
  })
})
