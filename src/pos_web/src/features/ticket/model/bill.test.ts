import { describe, expect, it } from 'vitest'
import { assignmentFor, billActions, groupByPerson, hasParts, oneCustomer, ratePercent } from './bill'

const line = (id: number, extra: Record<string, unknown> = {}) => ({ id, total: 10, ...extra })

describe('groupByPerson', () => {
  it('keeps one person in one group however they were named, in arrival order', () => {
    const groups = groupByPerson([
      line(1, { customerId: 'u1', customerName: 'Mona' }),
      line(2, { guestId: 'g1', customerName: 'Guest' }),
      line(3),
      line(4, { customerId: 'u1' }),
      line(5, { customerName: 'Ali' }),
    ])
    expect(groups.map((g) => [g.key, g.name, g.lines.length, g.total])).toEqual([
      ['account:u1', 'Mona', 2, 20],
      ['guest:g1', 'Guest', 1, 10],
      [null, null, 1, 10],
      ['name:Ali', 'Ali', 1, 10],
    ])
  })
})

describe('assignmentFor', () => {
  it('names a whole order through Ordering and part of one on its lines, leaving lines with no order', () => {
    const lines = [
      line(1, { orderId: 7 }),
      line(2, { orderId: 7 }),
      line(3, { orderId: 8 }),
      line(4, { orderId: 8 }),
      line(5),
    ]
    expect(assignmentFor(lines, new Set([1, 2, 3, 5]))).toEqual({ orderIds: [7], lineIds: [3] })
    expect(assignmentFor(lines, new Set())).toEqual({ orderIds: [], lineIds: [] })
  })
})

describe('oneCustomer', () => {
  it('names the one customer, none for nobody or two people', () => {
    expect(
      oneCustomer([
        { customerName: 'Mona', customerId: 'u1' },
        { customerName: 'Mona', customerId: 'u1' },
      ])
    ).toBe('Mona')
    expect(oneCustomer([{ customerName: 'Mona' }, { customerName: '' }])).toBeNull()
    expect(
      oneCustomer([
        { customerName: 'Mona', customerId: 'u1' },
        { customerName: 'Mona', customerId: 'u2' },
      ])
    ).toBeNull()
  })
})

describe('billActions', () => {
  const open = { lineCount: 0, sendsCount: 0, isOpen: true, isOwner: false }

  it('lets anyone discard an empty bill, a room only once its session ended', () => {
    expect(billActions(open).canDiscard).toBe(true)
    expect(billActions({ ...open, type: 'Room' }).canDiscard).toBe(false)
    expect(billActions({ ...open, type: 'Room', sessionEndedAt: '2026-11-28' }).canDiscard).toBe(true)
    expect(billActions({ ...open, sendsCount: 1 }).canDiscard).toBe(false)
  })

  it('leaves a bill with lines to an owner to void, and prints it while open', () => {
    expect(billActions({ ...open, lineCount: 2 })).toEqual({ canDiscard: false, canVoid: false, canPrintBill: true })
    expect(billActions({ ...open, lineCount: 2, isOwner: true }).canVoid).toBe(true)
    expect(billActions({ ...open, lineCount: 2, isOpen: false }).canPrintBill).toBe(false)
  })
})

describe('hasParts', () => {
  it('is any discount, service, VAT or refund', () => {
    expect(hasParts({ discount: 0, serviceCharge: '0', vat: null, refundedTotal: 0 })).toBe(false)
    expect(hasParts({ discount: 0, serviceCharge: 0, vat: '1.5', refundedTotal: 0 })).toBe(true)
  })
})

describe('ratePercent', () => {
  it('reads a stored rate as a percent to two places', () => {
    expect(ratePercent(0.125)).toBe(12.5)
    expect(ratePercent('0.33333')).toBe(33.33)
    expect(ratePercent(undefined)).toBe(0)
  })
})
