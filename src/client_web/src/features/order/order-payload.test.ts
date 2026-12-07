import { describe, expect, it } from 'vitest'
import type { CartLine } from './cart'
import { checkoutBlock, NO_EXTRAS, orderBody, orderSignature } from './order-payload'

const table = {
  kind: 'place' as const,
  placeId: 7,
  placeKind: 2,
  name: { en: 'Table 7', ar: 'ترابيزة ٧' },
  sessionId: null,
}

const line: CartLine = {
  productId: 1,
  nameEn: 'Latte',
  nameAr: 'لاتيه',
  price: 70,
  quantity: 2,
  customizations: [
    { customizationId: 3, customizationNameEn: 'Size', optionId: 9, optionNameEn: 'Double', priceAdjustment: 15 },
  ],
}

describe('checkoutBlock', () => {
  const table = { kind: 'place', placeId: 4 } as unknown as Parameters<typeof checkoutBlock>[0]['destination']

  it('lets anyone order at a table, signed in or not, even where the branch takes tables only', () => {
    expect(checkoutBlock({ isGuest: true, destination: table })).toBeNull()
    expect(checkoutBlock({ isGuest: false, destination: table, takesOrdersToCollect: false })).toBeNull()
  })

  it('asks a guest away from a table to scan one, or to sign in where there are no tables', () => {
    expect(checkoutBlock({ isGuest: true, destination: null })).toBe('account')
    expect(checkoutBlock({ isGuest: true, destination: null, takesOrdersToCollect: false })).toBe('table')
    expect(checkoutBlock({ isGuest: true, destination: null, hasTables: false })).toBe('account')
  })

  it('brings orders to accounts only', () => {
    expect(checkoutBlock({ isGuest: true, destination: null, delivering: true })).toBe('account')
    expect(
      checkoutBlock({ isGuest: false, destination: null, delivering: true, takesOrdersToCollect: false })
    ).toBeNull()
  })

  it('takes no order to collect at a branch that takes them at its tables only', () => {
    expect(checkoutBlock({ isGuest: false, destination: null })).toBeNull()
    expect(checkoutBlock({ isGuest: false, destination: null, takesOrdersToCollect: false })).toBe('table')
  })
})

describe('orderSignature', () => {
  it('is the same for the same order, and changes with the place or the guest', () => {
    const a = orderSignature([line], NO_EXTRAS, 'g1', table)
    expect(orderSignature([line], NO_EXTRAS, 'g1', table)).toBe(a)
    expect(orderSignature([line], NO_EXTRAS, 'g2', table)).not.toBe(a)
    expect(orderSignature([line], NO_EXTRAS, 'g1', null)).not.toBe(a)
    expect(orderSignature([{ ...line, quantity: 3 }], NO_EXTRAS, 'g1', table)).not.toBe(a)
  })
})

describe('orderBody', () => {
  it('sends the lines, the place and the guest as the cart page does', () => {
    const body = orderBody({
      lines: [line],
      extras: { note: '  by the window ', points: 100, promo: 'SAVE', loyaltyDiscount: 5 },
      isGuest: true,
      profile: undefined,
      guestContact: { name: 'Mona', phone: '01000000000' },
      destination: table,
      newId: () => 'id',
    })
    expect(body).toMatchObject({
      guestName: 'Mona',
      placeId: 7,
      customerNote: 'by the window',
      promoCode: 'SAVE',
      // A guest never redeems points
      pointsToRedeem: 0,
      loyaltyDiscount: 0,
    })
    expect(body.items[0]).toMatchObject({
      id: 'id',
      productId: 1,
      // The cart's 70 is the latte and its +15 double; Ordering adds the option back
      unitPrice: 55,
      quantity: 2,
      productName: { en: 'Latte', ar: 'لاتيه' },
      selectedCustomizations: [{ optionId: 9, priceAdjustment: 15, optionName: { en: 'Double', ar: null } }],
    })
  })

  it('lets an account redeem points', () => {
    const body = orderBody({
      lines: [line],
      extras: { ...NO_EXTRAS, points: 100, loyaltyDiscount: 5 },
      isGuest: false,
      profile: { sub: 'u1', name: 'Ali' },
      guestContact: null,
      destination: null,
    })
    expect(body).toMatchObject({
      userId: 'u1',
      userName: 'Ali',
      pointsToRedeem: 100,
      loyaltyDiscount: 5,
      placeId: null,
    })
  })

  it('sends a name the business wrote in one language as that language only', () => {
    const arabicOnly: CartLine = {
      productId: 2,
      nameEn: '',
      nameAr: 'شاي',
      price: 20,
      quantity: 1,
      customizations: [
        {
          customizationId: 4,
          customizationNameEn: '',
          customizationNameAr: 'السكر',
          optionId: 11,
          optionNameEn: '',
          optionNameAr: 'زيادة',
          priceAdjustment: 0,
        },
      ],
    }
    const body = orderBody({
      lines: [arabicOnly],
      extras: NO_EXTRAS,
      isGuest: true,
      profile: undefined,
      guestContact: null,
      destination: { ...table, name: { ar: 'ترابيزة ٧' } },
    })
    // The table goes by its id: the site never says what it is called
    expect(body.placeId).toBe(table.placeId)
    expect(body).not.toHaveProperty('placeName')
    expect(body).not.toHaveProperty('placeKind')
    expect(body.items[0]).toMatchObject({
      productName: { en: null, ar: 'شاي' },
      selectedCustomizations: [{ customizationName: { en: null, ar: 'السكر' }, optionName: { en: null, ar: 'زيادة' } }],
    })
  })
})

describe('a delivery', () => {
  const tahrir = {
    latitude: 30.0444,
    longitude: 31.2357,
    address: 'Tahrir St',
    building: '12',
    floor: '',
    apartment: null,
    directions: 'Blue gate',
    phone: null,
  }

  it('goes with the address, and the guest phone for the door when the address has none', () => {
    const body = orderBody({
      lines: [line],
      extras: NO_EXTRAS,
      isGuest: true,
      profile: undefined,
      guestContact: { name: 'Mona', phone: '01000000000' },
      destination: null,
      delivery: tahrir,
      newId: () => 'id',
    })
    expect(body.placeId).toBeNull()
    expect(body.delivery).toEqual({
      latitude: 30.0444,
      longitude: 31.2357,
      address: 'Tahrir St',
      building: '12',
      floor: null,
      apartment: null,
      directions: 'Blue gate',
      phone: '01000000000',
    })
  })

  it('is a different order when it goes somewhere else', () => {
    const a = orderSignature([line], NO_EXTRAS, null, null, tahrir)
    expect(orderSignature([line], NO_EXTRAS, null, null, tahrir)).toBe(a)
    expect(orderSignature([line], NO_EXTRAS, null, null, { ...tahrir, latitude: 30.05 })).not.toBe(a)
    expect(orderSignature([line], NO_EXTRAS, null, null, null)).not.toBe(a)
  })
})

describe('paying ahead', () => {
  it('asks for it only on an order to a door or the counter, and makes it a different order', () => {
    const base = {
      lines: [line],
      extras: NO_EXTRAS,
      isGuest: false,
      profile: { sub: 'u' },
      guestContact: null,
      newId: () => 'id',
    }
    expect(orderBody({ ...base, destination: null, payOnline: true }).payOnline).toBe(true)
    expect(orderBody({ ...base, destination: table, payOnline: true }).payOnline).toBe(false)
    expect(orderSignature([line], NO_EXTRAS, null, null, null, true)).not.toBe(
      orderSignature([line], NO_EXTRAS, null, null, null, false)
    )
  })
})
