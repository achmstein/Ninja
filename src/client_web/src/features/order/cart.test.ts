import { describe, expect, it } from 'vitest'
import { CART_KEEP_MS, keptCart, type CartLine } from './cart'

const latte: CartLine = { productId: 2, nameEn: 'Latte', nameAr: 'لاتيه', price: 50, quantity: 1, customizations: [] }
const now = 1_800_000_000_000

describe('keptCart', () => {
  it('an order touched today is there on the next visit', () => {
    const touchedAt = now - CART_KEEP_MS + 60_000
    expect(keptCart({ lines: [latte], touchedAt }, now)).toEqual({ lines: [latte], touchedAt })
  })

  it('an order untouched for more than a day is forgotten', () => {
    expect(keptCart({ lines: [latte], touchedAt: now - CART_KEEP_MS - 1 }, now).lines).toEqual([])
  })

  it('an order stored before times were kept counts from this visit', () => {
    expect(keptCart({ lines: [latte] }, now)).toEqual({ lines: [latte], touchedAt: now })
  })

  it('nothing stored is an empty order', () => {
    expect(keptCart(undefined, now).lines).toEqual([])
  })
})
