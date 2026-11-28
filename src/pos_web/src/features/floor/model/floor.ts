import { toNumber } from '@/lib/money'

type Bill = {
  id?: number | string | null
  type?: string | null
  placeId?: number | string | null
  openedAt?: string | null
  label?: string | null
}

const typeRank = (type?: string | null) => (type === 'Room' ? 0 : type === 'Table' ? 1 : 2)

/**
 * Bills in the order of their places: rooms, then tables, then counter tabs, each in the order of
 * [places] (counter tabs first among theirs, a place no longer listed after all), oldest first
 * within a place. The tablet's billOrder is the same.
 */
export function sortBills<B extends Bill>(
  bills: readonly B[],
  places: readonly { id?: number | string | null }[]
): B[] {
  const placeOrder = new Map(places.map((p, i) => [toNumber(p.id), i]))
  const placeRank = (bill: B) =>
    bill.type === 'Counter' ? 0 : (placeOrder.get(toNumber(bill.placeId)) ?? places.length)
  return [...bills].sort(
    (a, b) =>
      typeRank(a.type) - typeRank(b.type) ||
      placeRank(a) - placeRank(b) ||
      new Date(a.openedAt ?? 0).getTime() - new Date(b.openedAt ?? 0).getTime()
  )
}

export type BillFilter = 'all' | 'Room' | 'Table' | 'Counter'

/** How many bills each filter chip stands for */
export const billCounts = (bills: readonly Bill[]): Record<BillFilter, number> => ({
  all: bills.length,
  Room: bills.filter((b) => b.type === 'Room').length,
  Table: bills.filter((b) => b.type === 'Table').length,
  Counter: bills.filter((b) => b.type === 'Counter').length,
})

/** The bills a filter chip and the search leave: by kind, then by name ([nameOf]) or number */
export function filterBills<B extends Bill>(
  bills: readonly B[],
  filter: BillFilter,
  search: string,
  nameOf: (bill: B) => string
): B[] {
  const query = search.trim().toLowerCase()
  return bills
    .filter((b) => filter === 'all' || b.type === filter)
    .filter((b) => {
      if (!query) return true
      return nameOf(b).toLowerCase().includes(query) || String(toNumber(b.id)).includes(query)
    })
}
