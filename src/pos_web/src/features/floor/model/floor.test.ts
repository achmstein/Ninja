import { describe, expect, it } from 'vitest'
import { billCounts, filterBills, sortBills } from './floor'

const places = [{ id: 10 }, { id: 2 }, { id: 7 }]
const bills = [
  { id: 1, type: 'Counter', openedAt: '2026-11-29T20:00:00Z', label: 'Mona' },
  { id: 2, type: 'Table', placeId: 7 },
  { id: 3, type: 'Room', placeId: 2, openedAt: '2026-11-29T19:00:00Z' },
  { id: 4, type: 'Room', placeId: 10, openedAt: '2026-11-29T18:00:00Z' },
  { id: 5, type: 'Counter', openedAt: '2026-11-29T17:00:00Z', label: 'Omar' },
  { id: 6, type: 'Table', placeId: 99 },
]

describe('sortBills', () => {
  it('goes rooms, tables, counter tabs; each by its place, then the oldest', () => {
    expect(sortBills(bills, places).map((b) => b.id)).toEqual([4, 3, 2, 6, 5, 1])
  })
})

describe('billCounts', () => {
  it('counts each kind for its chip', () => {
    expect(billCounts(bills)).toEqual({ all: 6, Room: 2, Table: 2, Counter: 2 })
  })
})

describe('filterBills', () => {
  const nameOf = (b: (typeof bills)[number]) => b.label ?? ''
  it('keeps a kind, and a name or number searched for', () => {
    expect(filterBills(bills, 'Counter', '', nameOf).map((b) => b.id)).toEqual([1, 5])
    expect(filterBills(bills, 'all', ' omar ', nameOf).map((b) => b.id)).toEqual([5])
    expect(filterBills(bills, 'all', '3', nameOf).map((b) => b.id)).toEqual([3])
  })
})
