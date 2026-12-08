import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { type OrderSummary } from '@ninja/api/ordering'
import { type BillView } from '@ninja/api/sales'
import { getOrdersByUserOptions } from './api/queries'
import { closedAt, isOpen, useMyBills, useNow } from './bills'

/** A round sent but not on its bill yet: the till has still to confirm it, or has and the bill is catching up */
export type PendingStage = 'waiting' | 'adding'

/** An order of the customer's on its way to a bill */
export type PendingRound = { orderId: number; date: string | null | undefined; stage: PendingStage }

/** What of an order says how it is paid and how far a delivery has got */
type DoorOrder = Pick<OrderSummary, 'delivery' | 'paysOnline'>

/** A delivery paid to the rider at the door, not ahead online */
const toTheDoor = (order: DoorOrder | undefined) => order?.delivery != null && !order.paysOnline

/** Handed over, or never to be: nothing more happens at the door */
const DOOR_OVER = ['Delivered', 'Failed', 'Returned']

/** The orders whose rounds are on a bill */
const ordersOn = (bill: BillView) => [
  ...new Set((bill.lines ?? []).map((line) => Number(line.orderId ?? 0)).filter((id) => id > 0)),
]

/**
 * A bill the rider collects at the door: the till says so, and so do its rounds where it does not yet
 * (every one a delivery's, not paid ahead). It is never paid from the phone.
 */
export function paidAtDoor(bill: BillView, ordersById: ReadonlyMap<number, DoorOrder>): boolean {
  if (bill.collectsAtDoor) return true
  const orders = ordersOn(bill)
  return orders.length > 0 && orders.every((id) => toTheDoor(ordersById.get(id)))
}

/**
 * A door bill with nothing left for the customer on it: every delivery on it was handed over (the rider
 * was paid) or will not be. The till keeps it open until the rider's cash is in, which is the till's
 * business; to the customer it is done. An order from before today is over too.
 */
export function doorSettled(bill: BillView, ordersById: ReadonlyMap<number, DoorOrder>): boolean {
  if (!paidAtDoor(bill, ordersById)) return false
  return ordersOn(bill).every((id) => {
    const order = ordersById.get(id)
    return order == null || DOOR_OVER.includes(order.delivery?.stage ?? '')
  })
}

/**
 * A door bill the rider was paid for, as the customer sees it: paid, at the moment it was handed over.
 * The till's copy stays open until the rider's cash is counted in, and for all that while it was on
 * neither list here: gone from the open bills, not yet among the paid ones. Null for any other bill,
 * and for one whose deliveries all failed or came back (nothing was paid; the till cancels it).
 */
export function paidToRider(bill: BillView, ordersById: ReadonlyMap<number, DoorOrder>): BillView | null {
  if (bill.status !== 'Open' || !doorSettled(bill, ordersById)) return null
  const known = ordersOn(bill).flatMap((id) => ordersById.get(id) ?? [])
  const delivered = known.filter((order) => order.delivery?.stage === 'Delivered')
  // An order from before today is not read here: its bill, still open at the till, was handed over then
  if (known.length > 0 && delivered.length === 0) return null
  const at = delivered
    .map((order) => order.delivery?.deliveredAt)
    .filter((when) => when != null)
    .sort()
    .at(-1)
  return { ...bill, status: 'Settled', settledAt: at ?? bill.settledAt ?? bill.openedAt }
}

/** The id of a bill the till has not opened yet: the card a first round waits on */
export const FORMING_BILL = 'forming'

/** How long a round turned down stays in sight, ms */
const TURNED_DOWN_MS = 30 * 60_000

/**
 * The customer's bills as the app shows them, read once for the dock's
 * live bill and the bills history alike:
 * - `open`: the bills open now, each with the rounds on their way to it, and whether the rider collects
 *   it at the door (`door`);
 * - `forming`: a bill the till has not opened yet, made of the first rounds
 *   on their way, named after where they were sent and adding up to them;
 * - `closed`: the paid and voided ones, today's first, then back three months; a delivery's bill is
 *   paid once it is handed over, though the till keeps it open until the rider's cash is in;
 * - `turnedDown`: rounds the till turned down in the last half hour.
 * An order still on its way is already on its bill as a round, and the
 * bill re-reads itself every two seconds while the till has confirmed an
 * order that Sales has not put on it yet.
 */
export function useLiveBills() {
  // Open bills whatever their age (last night's unpaid table is still today's) and closed ones back to the history
  const billsQuery = useMyBills()
  const { dayStart } = billsQuery
  const read = billsQuery.data ?? []
  // The orders are read for what is not on a bill yet (sent and waiting, or turned down) and for the stars on each
  const ordersQuery = useQuery({
    ...getOrdersByUserOptions({
      query: { pageIndex: 0, pageSize: 50, fromDate: dayStart.toISOString() },
    }),
    // As the bills: only someone the till could know
    enabled: billsQuery.known,
  })
  const orders = ordersQuery.data?.items ?? []
  const status = (order: OrderSummary) => order.status?.toLowerCase()
  const waiting = orders.filter((order) => status(order) !== 'confirmed' && status(order) !== 'cancelled')
  // Confirmed, but Sales has not put it on a bill yet: it does so off its own copy of the event,
  // a moment after this page hears the order was confirmed
  const onBills = new Set(read.flatMap((bill) => (bill.lines ?? []).map((line) => Number(line.orderId ?? 0))))
  const adding = orders.filter((order) => status(order) === 'confirmed' && !onBills.has(Number(order.orderNumber)))
  const catchingUp = adding.length > 0
  const refetchBills = billsQuery.refetch
  useEffect(() => {
    if (!catchingUp) return
    const timer = setInterval(() => void refetchBills(), 2000)
    return () => clearInterval(timer)
  }, [catchingUp, refetchBills])

  const now = useNow()
  const turnedDown = orders.filter(
    (order) => status(order) === 'cancelled' && order.date && now - new Date(order.date).getTime() < TURNED_DOWN_MS
  )
  const ordersById = new Map(orders.map((order) => [Number(order.orderNumber), order]))
  // A delivery the rider was paid for is a paid bill to the customer, whatever the till still waits for
  // (once the orders are read: until then nothing says how far a delivery has got)
  const ordersRead = ordersQuery.data != null
  const bills = ordersRead ? read.map((bill) => paidToRider(bill, ordersById) ?? bill) : read
  const today = bills.filter((bill) => {
    const closed = closedAt(bill)
    return closed == null || closed >= dayStart
  })
  const before = bills.filter((bill) => {
    const closed = closedAt(bill)
    return closed != null && closed < dayStart
  })

  // Every open bill, last night's unpaid table included, but for a delivery that failed or came back
  const open = bills.filter((bill) => isOpen(bill) && !(ordersRead && doorSettled(bill, ordersById)))
  const { byBill, forming } = placeRounds(open, waiting, adding)

  return {
    loading: billsQuery.isLoading || ordersQuery.isLoading,
    failed: billsQuery.isError && ordersQuery.isError,
    retry: () => {
      void billsQuery.refetch()
      void ordersQuery.refetch()
    },
    open: open.map((bill) => ({
      bill,
      pending: byBill.get(String(bill.id)) ?? [],
      door: paidAtDoor(bill, ordersById),
    })),
    forming,
    closed: [...today.filter((bill) => !isOpen(bill)), ...before],
    turnedDown,
    ordersById,
  }
}

export type LiveBills = ReturnType<typeof useLiveBills>

/**
 * The rounds on their way, each put with the open bill it will land on: the
 * one at the same place, else the first open one. With no open bill at all
 * they wait on a bill of their own the till has not opened yet.
 */
function placeRounds(open: BillView[], waiting: OrderSummary[], adding: OrderSummary[]) {
  const byBill = new Map<string, PendingRound[]>()
  const orphans: Array<{ round: PendingRound; order: OrderSummary }> = []
  const all = [
    ...waiting.map((order) => ({ order, stage: 'waiting' as const })),
    ...adding.map((order) => ({ order, stage: 'adding' as const })),
  ].sort((x, y) => new Date(y.order.date ?? 0).getTime() - new Date(x.order.date ?? 0).getTime())
  for (const { order, stage } of all) {
    const round: PendingRound = { orderId: Number(order.orderNumber), date: order.date, stage }
    const bill = open.find((b) => b.placeId != null && String(b.placeId) === String(order.placeId)) ?? open[0]
    if (bill) byBill.set(String(bill.id), [...(byBill.get(String(bill.id)) ?? []), round])
    else orphans.push({ round, order })
  }
  if (orphans.length === 0) return { byBill, forming: null }
  // Rounds on their way to a door make a bill the rider collects
  const first = orphans[0].order
  const bill: BillView = {
    id: FORMING_BILL,
    status: 'Open',
    placeId: first.placeId,
    placeKind: first.placeKind,
    locationName: first.placeName,
    lines: [],
    total: orphans.reduce((sum, o) => sum + Number(o.order.total ?? 0) - Number(o.order.loyaltyDiscount ?? 0), 0),
  }
  return {
    byBill,
    forming: { bill, rounds: orphans.map((o) => o.round), door: orphans.every((o) => toTheDoor(o.order)) },
  }
}
