import { describe, expect, it } from 'vitest'
import type { CartLine } from '@/features/order/cart'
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
  const base = { isGuest: true, destination: null, guestOrdersAnywhere: false, requireSignInForTableOrders: false }

  it('lets a signed-in customer through wherever they are', () => {
    expect(checkoutBlock({ ...base, isGuest: false })).toBeNull()
  })

  it('asks a guest with no table to scan one, unless the business takes guest orders anywhere', () => {
    expect(checkoutBlock(base)).toBe('table')
    expect(checkoutBlock({ ...base, guestOrdersAnywhere: true })).toBeNull()
  })

  it('asks a guest at a table to sign in where the branch wants a name', () => {
    expect(checkoutBlock({ ...base, destination: table })).toBeNull()
    expect(checkoutBlock({ ...base, destination: table, requireSignInForTableOrders: true })).toBe('account')
  })

  it('asks a guest to sign in for delivery where the branch delivers to accounts only', () => {
    expect(checkoutBlock({ ...base, delivering: true })).toBeNull()
    expect(checkoutBlock({ ...base, delivering: true, requireSignInForDelivery: true })).toBe('account')
    // Collecting it, or a signed-in customer, is not held to it
    expect(checkoutBlock({ ...base, guestOrdersAnywhere: true, requireSignInForDelivery: true })).toBeNull()
    expect(checkoutBlock({ ...base, isGuest: false, delivering: true, requireSignInForDelivery: true })).toBeNull()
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

  it('lets a guest order without a table: the address anchors it', () => {
    const base = { isGuest: true, destination: null, guestOrdersAnywhere: false, requireSignInForTableOrders: false }
    expect(checkoutBlock({ ...base, delivering: true })).toBeNull()
  })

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
