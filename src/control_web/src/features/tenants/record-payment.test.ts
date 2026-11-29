import { describe, expect, it } from 'vitest'
import { recordPaymentSchema } from './record-payment'

const typed = { amount: '1500', currency: 'egp', periodEnd: '2026-12-31', reference: '  ', note: ' first month ' }

describe('a recorded payment', () => {
  it('reads the amount as a number, the currency in capitals, and drops what is left blank', () => {
    expect(recordPaymentSchema.parse(typed)).toEqual({
      amount: 1500,
      currency: 'EGP',
      periodEnd: '2026-12-31',
      reference: undefined,
      note: 'first month',
    })
  })

  it('takes a decimal comma as a point', () => {
    expect(recordPaymentSchema.parse({ ...typed, amount: '99,5' }).amount).toBe(99.5)
  })

  it('wants an amount above nothing, three letters for the currency and a period end', () => {
    expect(recordPaymentSchema.safeParse({ ...typed, amount: '0' }).success).toBe(false)
    expect(recordPaymentSchema.safeParse({ ...typed, amount: 'abc' }).success).toBe(false)
    expect(recordPaymentSchema.safeParse({ ...typed, currency: 'EG' }).success).toBe(false)
    expect(recordPaymentSchema.safeParse({ ...typed, currency: 'E1P' }).success).toBe(false)
    expect(recordPaymentSchema.safeParse({ ...typed, periodEnd: '' }).success).toBe(false)
  })
})
