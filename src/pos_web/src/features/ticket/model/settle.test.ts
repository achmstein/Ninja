import { describe, expect, it } from 'vitest'
import { holderShare, settleHolders, settleReceiptPayments, settleSignature, unnamedLines } from './settle'

describe('settleHolders', () => {
  it("puts the room's people first, someone who ordered nothing too, then whoever has lines", () => {
    const holders = settleHolders(
      [
        { customerId: 'u2', customerName: 'Sara', total: 60 },
        { customerId: 'u1', total: 40 },
        { customerId: 'u1', source: 'SessionTime', total: 200 },
        { total: 30 },
      ],
      [{ customerId: 'u1', customerName: 'Ahmed' }, { customerId: 'u3' }, { customerName: 'Told only' }]
    )
    expect(holders).toEqual([
      // The room's time is nobody's share
      { id: 'u1', name: 'Ahmed', subtotal: 40 },
      { id: 'u3', name: '', subtotal: 0 },
      { id: 'u2', name: 'Sara', subtotal: 60 },
    ])
  })
})

describe('unnamedLines', () => {
  it("leaves out the room's time, money off, and anything named", () => {
    const lines = [
      { id: 1, total: 30 },
      { id: 2, total: 50, customerName: 'Omar' },
      { id: 3, total: 200, source: 'SessionTime' },
      { id: 4, total: -10 },
    ]
    expect(unnamedLines(lines).map((l) => l.id)).toEqual([1])
  })
})

describe('holderShare', () => {
  it("is the person's items, capped at what is left, and nothing for nobody", () => {
    expect(holderShare({ id: 'u1', name: 'A', subtotal: 60 }, 100)).toBe('60')
    expect(holderShare({ id: 'u1', name: 'A', subtotal: 60 }, 45.5)).toBe('45.5')
    expect(holderShare({ id: 'u3', name: '', subtotal: 0 }, 100)).toBe('')
    expect(holderShare(null, 100)).toBe('')
  })
})

describe('settleReceiptPayments', () => {
  it('lists the tenders taken, then the parts taken earlier, then what was paid online', () => {
    expect(
      settleReceiptPayments(
        [{ tenderName: 'Cash', amount: 50 }],
        [{ tender: 'Card', amount: '30', payerName: 'Mona' }],
        [
          { status: 'Paid', amount: 20 },
          { status: 'Pending', amount: 99 },
        ]
      )
    ).toEqual([
      { tender: 'Cash', amount: 50, customerName: undefined },
      { tender: 'Card', amount: 30, customerName: 'Mona' },
      { tender: 'Online', amount: 20 },
    ])
  })
})

describe('settleSignature', () => {
  it('is the same for the same payments, and changes with a tab or an amount', () => {
    const cash = { tenderValue: 0, amount: 50 }
    expect(settleSignature([cash])).toBe(settleSignature([{ ...cash }]))
    expect(settleSignature([cash])).not.toBe(settleSignature([{ ...cash, amount: 51 }]))
    expect(settleSignature([cash])).not.toBe(settleSignature([{ ...cash, customerId: 'u1' }]))
  })
})
