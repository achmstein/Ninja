import { toNumber } from '@/lib/money'

/** A stored rate (0.125) as the percent a cashier reads (12.5), to two places */
export const ratePercent = (rate: number | string | undefined) => Math.round(toNumber(rate) * 10000) / 100

/**
 * The bill's rules, with no screen in them (docs/frontend-architecture-plan.md,
 * "rules are pure and tested"): who its lines are for, what may be done to it,
 * and where a chosen line's customer is named.
 */

type Num = number | string | null | undefined

export type BillLine = {
  id?: Num
  orderId?: Num
  total?: Num
  customerId?: string | null
  guestId?: string | null
  customerName?: string | null
}

export type PersonGroup<L> = { key: string | null; name: string | null; lines: L[]; total: number }

/**
 * Lines in arrival order, grouped by whoever they were rung up for. One person is one
 * group however they were named: an account holder by their account, a guest by the id
 * Ordering gave them, a name the till was only told by the name itself. Insertion order
 * keeps the first person named at the top instead of reshuffling the bill every time
 * someone orders again.
 */
export function groupByPerson<L extends BillLine>(lines: L[]): PersonGroup<L>[] {
  const groups: PersonGroup<L>[] = []
  for (const line of lines) {
    const key = line.customerId
      ? `account:${line.customerId}`
      : line.guestId
        ? `guest:${line.guestId}`
        : line.customerName
          ? `name:${line.customerName}`
          : null
    const group = groups.find((g) => g.key === key)
    if (group) {
      group.lines.push(line)
      group.total += toNumber(line.total)
      group.name ??= line.customerName || null
    } else {
      groups.push({ key, name: line.customerName || null, lines: [line], total: toNumber(line.total) })
    }
  }
  return groups
}

/**
 * Chosen lines, and where their customer is named. A whole order goes through
 * Ordering: the customer owns the order and its points, so naming it moves the points
 * with it. Anything less is a Sales-side snapshot on just those lines. Lines with no
 * order behind them (manual, session time) are left out.
 */
export function assignmentFor(
  lines: BillLine[],
  chosen: ReadonlySet<number>
): { orderIds: number[]; lineIds: number[] } {
  const byOrder = new Map<number, BillLine[]>()
  for (const line of lines) {
    if (line.orderId == null) continue
    const key = toNumber(line.orderId)
    byOrder.set(key, [...(byOrder.get(key) ?? []), line])
  }
  const orderIds: number[] = []
  const lineIds: number[] = []
  for (const [orderId, orderLines] of byOrder) {
    const picked = orderLines.filter((l) => chosen.has(toNumber(l.id)))
    if (picked.length === 0) continue
    if (picked.length === orderLines.length) orderIds.push(orderId)
    else lineIds.push(...picked.map((l) => toNumber(l.id)))
  }
  return { orderIds, lineIds }
}

/** The one customer every given line is for, by name: none when a line is nobody's or there are two */
export function oneCustomer(lines: { customerId?: string | null; customerName?: string | null }[]): string | null {
  let key: string | null = null
  let name: string | null = null
  for (const line of lines) {
    const n = (line.customerName ?? '').trim()
    if (!n) return null
    const k = line.customerId ? String(line.customerId) : n
    if (key !== null && k !== key) return null
    key = k
    name = n
  }
  return name
}

export type BillFacts = {
  type?: string | null
  sessionEndedAt?: string | null
  lineCount: number
  /** Lines charged onto it that the server has not confirmed yet */
  sendsCount: number
  isOpen: boolean
  isOwner: boolean
}

/**
 * What may be done to the bill as a whole. Nothing on it yet means nothing to audit,
 * so any cashier can discard it; a room's only once its session ended with nothing on
 * it (while it runs, there is time still to come). Once a line lands, only an owner's
 * void (with its reason) takes it off the floor. An open bill with something on it can
 * go on paper before it is paid.
 */
export function billActions(bill: BillFacts) {
  const canDiscard =
    bill.lineCount === 0 && bill.sendsCount === 0 && (bill.type !== 'Room' || bill.sessionEndedAt != null)
  return {
    canDiscard,
    canVoid: !canDiscard && bill.isOwner,
    canPrintBill: bill.isOpen && bill.lineCount > 0,
  }
}

/** The bill has parts worth a breakdown: a discount, a service charge, VAT or money given back */
export function hasParts(bill: { discount?: Num; serviceCharge?: Num; vat?: Num; refundedTotal?: Num }): boolean {
  return (
    toNumber(bill.discount) > 0 ||
    toNumber(bill.serviceCharge) > 0 ||
    toNumber(bill.vat) > 0 ||
    toNumber(bill.refundedTotal) > 0
  )
}
