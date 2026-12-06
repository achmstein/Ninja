import { describe, expect, it } from 'vitest'
import type { CatalogItemDto } from '@ninja/api/catalog'
import type { OrderSummary } from '@ninja/api/ordering'
import { linesFromOrder, usualOrderOf } from './usual-order'

const latte = { productId: 1, optionIds: [11], units: 1 }
const cookie = { productId: 2, optionIds: [], units: 2 }
const order = (n: number, day: number, items: object[], status = 'Confirmed'): OrderSummary =>
  ({ orderNumber: n, date: `2026-12-0${day}T10:00:00Z`, status, items }) as OrderSummary

const menu = [
  {
    id: 1,
    name: { en: 'Latte', ar: 'لاتيه' },
    price: 60,
    customizations: [{ id: 5, name: { en: 'Milk' }, options: [{ id: 11, name: { en: 'Oat' }, priceAdjustment: 10 }] }],
  },
  { id: 2, name: { en: 'Cookie', ar: 'كوكيز' }, price: 25, isOnOffer: true, offerPrice: 20 },
] as CatalogItemDto[]

describe('usualOrderOf', () => {
  it('is the order sent most often, the newest of its kind standing for it', () => {
    const usual = usualOrderOf([
      order(1, 1, [latte, cookie]),
      order(2, 2, [cookie]),
      order(3, 3, [cookie, latte]),
      order(4, 4, [latte]),
    ])
    expect(usual?.orderNumber).toBe(3)
  })

  it('is the latest when none repeats, and a turned-down order never counts', () => {
    expect(usualOrderOf([order(1, 1, [latte]), order(2, 2, [cookie])])?.orderNumber).toBe(2)
    expect(usualOrderOf([order(1, 1, [latte]), order(2, 2, [cookie], 'Cancelled')])?.orderNumber).toBe(1)
    expect(usualOrderOf([])).toBeNull()
  })
})

describe('linesFromOrder', () => {
  it('rebuilds the lines at today’s menu and prices, options and all', () => {
    const { lines, dropped } = linesFromOrder([latte, cookie], menu)
    expect(dropped).toBe(0)
    expect(lines[0]).toMatchObject({ productId: 1, nameEn: 'Latte', price: 70, quantity: 1 })
    expect(lines[0].customizations).toEqual([
      expect.objectContaining({ customizationId: 5, optionId: 11, optionNameEn: 'Oat', priceAdjustment: 10 }),
    ])
    expect(lines[1]).toMatchObject({ productId: 2, price: 20, quantity: 2, customizations: [] })
  })

  it('leaves out an item gone from the menu, sold out, or whose option is gone', () => {
    const soldOut = [{ ...menu[0], isOutOfStock: true }, menu[1]] as CatalogItemDto[]
    expect(linesFromOrder([latte, cookie], soldOut).dropped).toBe(1)
    expect(linesFromOrder([{ productId: 9, units: 1 }], menu)).toEqual({ lines: [], dropped: 1 })
    expect(linesFromOrder([{ productId: 1, optionIds: [99], units: 1 }], menu).dropped).toBe(1)
  })
})
