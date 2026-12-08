import { describe, expect, it } from 'vitest'
import { type BillView } from '@ninja/api/sales'
import { doorSettled, paidAtDoor, paidToRider } from './live-bills'

// A delivery's bill is the rider's to collect. The till keeps it open until the rider's cash is in, but to
// the customer it is never something to pay from the phone, and it is done with once it is handed over.

const bill = (orders: number[], more: Partial<BillView> = {}): BillView => ({
  id: 1,
  status: 'Open',
  total: 310,
  lines: orders.map((orderId, i) => ({ id: i + 1, orderId, total: 100 })),
  ...more,
})

const orders = (...list: Array<[number, { stage?: string; paysOnline?: boolean; deliveredAt?: string } | null]>) =>
  new Map(
    list.map(([id, delivery]) => [
      id,
      delivery
        ? { delivery: { stage: delivery.stage, deliveredAt: delivery.deliveredAt }, paysOnline: delivery.paysOnline }
        : { delivery: null },
    ])
  )

describe('paidAtDoor', () => {
  it('is what the till says', () => {
    expect(paidAtDoor(bill([7], { collectsAtDoor: true }), new Map())).toBe(true)
  })

  it('is a bill whose every round is a delivery not paid ahead, where the till does not say yet', () => {
    expect(paidAtDoor(bill([7]), orders([7, { stage: 'Placed' }]))).toBe(true)
    expect(paidAtDoor(bill([7, 8]), orders([7, { stage: 'Placed' }], [8, { stage: 'OnTheWay' }]))).toBe(true)
  })

  it('is not a table or counter bill, a delivery paid ahead online, or a bill with nothing on it', () => {
    expect(paidAtDoor(bill([7]), orders([7, null]))).toBe(false)
    expect(paidAtDoor(bill([7, 8]), orders([7, { stage: 'Placed' }], [8, null]))).toBe(false)
    expect(paidAtDoor(bill([7]), orders([7, { stage: 'Placed', paysOnline: true }]))).toBe(false)
    expect(paidAtDoor(bill([]), new Map())).toBe(false)
    expect(paidAtDoor(bill([7]), new Map())).toBe(false)
  })
})

describe('doorSettled', () => {
  it('is a delivery handed over: the rider was paid, though the till has not closed it', () => {
    expect(doorSettled(bill([7]), orders([7, { stage: 'Delivered' }]))).toBe(true)
  })

  it('is one that will not be handed over', () => {
    expect(doorSettled(bill([7]), orders([7, { stage: 'Failed' }]))).toBe(true)
    expect(doorSettled(bill([7]), orders([7, { stage: 'Returned' }]))).toBe(true)
  })

  it('is not one still being made or on its way', () => {
    for (const stage of ['Placed', 'Assigned', 'OnTheWay']) {
      expect(doorSettled(bill([7]), orders([7, { stage }]))).toBe(false)
    }
  })

  it('waits for every delivery on the bill', () => {
    const both = orders([7, { stage: 'Delivered' }], [8, { stage: 'OnTheWay' }])
    expect(doorSettled(bill([7, 8]), both)).toBe(false)
  })

  it('is a door bill left from another day, its orders no longer read', () => {
    expect(doorSettled(bill([7], { collectsAtDoor: true }), new Map())).toBe(true)
  })

  it('is never a bill the customer settles themselves', () => {
    expect(doorSettled(bill([7]), orders([7, null]))).toBe(false)
    expect(doorSettled(bill([7]), new Map())).toBe(false)
  })
})

describe('paidToRider', () => {
  it('is a paid bill, from when it was handed over, while the till still waits for the cash', () => {
    const seen = paidToRider(bill([7]), orders([7, { stage: 'Delivered', deliveredAt: '2026-12-08T20:00:00Z' }]))
    expect(seen?.status).toBe('Settled')
    expect(seen?.settledAt).toBe('2026-12-08T20:00:00Z')
  })

  it('is one for a delivery from before today, which is not read: by when the bill was opened', () => {
    const seen = paidToRider(bill([7], { collectsAtDoor: true, openedAt: '2026-12-07T19:00:00Z' }), new Map())
    expect(seen?.settledAt).toBe('2026-12-07T19:00:00Z')
  })

  it("is not one on its way, failed or back, or for a bill that is not the rider's", () => {
    expect(paidToRider(bill([7]), orders([7, { stage: 'OnTheWay' }]))).toBeNull()
    expect(paidToRider(bill([7]), orders([7, { stage: 'Failed' }]))).toBeNull()
    expect(paidToRider(bill([7]), orders([7, { stage: 'Returned' }]))).toBeNull()
    expect(paidToRider(bill([7]), orders([7, null]))).toBeNull()
    expect(paidToRider(bill([7], { status: 'Voided' }), orders([7, { stage: 'Delivered' }]))).toBeNull()
  })
})
