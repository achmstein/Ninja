import type { KitchenOrder } from '@ninja/api/ordering/types.gen'

/** One Ready or Bring back, kept on this screen until the server has it */
export type Press = {
  /** The request id, the same on every try: a repeat the server already has is a no-op */
  id: string
  orderNumber: number
  ready: boolean
  /** The station's screen it was pressed on; null on the pass */
  stationId: number | null
  /** When it was pressed (ISO, by the server's clock), sent with it so a late arrival keeps the cook's time */
  at: string
}

/** What sending one press came to */
export type SendResult = { kind: 'sent' } | { kind: 'wait' } | { kind: 'refused'; reason: string | null }

export type Outcome = { press: Press; refused: false } | { press: Press; refused: true; reason: string | null }

/**
 * What the kitchen pressed, kept on this screen (localStorage) and delivered oldest first,
 * whatever the line is doing; the same design as the tablet's (ninja_app_core Outbox).
 *
 * A press shows on the board at once and the screen never waits for the network. One the
 * server cannot be reached for waits, and so does everything after it, until the line is
 * back or `deliver` is called (every poll does). One the server turns down is taken out and
 * reported, since sending it again would only be refused again.
 */
export function createOutbox(storageKey: string, send: (press: Press) => Promise<SendResult>) {
  let entries: Press[] = read()
  let delivering: Promise<void> | null = null
  const listeners = new Set<() => void>()
  const outcomeListeners = new Set<(outcome: Outcome) => void>()

  function read(): Press[] {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? (JSON.parse(raw) as Press[]) : []
    } catch {
      return []
    }
  }

  function set(next: Press[]) {
    entries = next
    if (next.length === 0) localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey, JSON.stringify(next))
    listeners.forEach((listener) => listener())
  }

  function drop(press: Press) {
    set(entries.filter((entry) => entry.id !== press.id))
  }

  async function run() {
    while (entries.length > 0) {
      const press = entries[0]
      const result = await send(press)
      if (result.kind === 'wait') return
      const outcome: Outcome =
        result.kind === 'sent' ? { press, refused: false } : { press, refused: true, reason: result.reason }
      // Said before it leaves the list: the board takes it over first, so it is never missing
      // from both for a moment (a card flicking back onto the board)
      outcomeListeners.forEach((listener) => listener(outcome))
      drop(press)
    }
  }

  function deliver(): Promise<void> {
    delivering ??= run().finally(() => {
      delivering = null
    })
    return delivering
  }

  return {
    /** Keeps the press and starts delivering; nothing to wait for */
    add(press: Press) {
      set([...entries, press])
      void deliver()
    },
    deliver,
    /** What the server has not had yet, oldest first (a stable array, for useSyncExternalStore) */
    entries: () => entries,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    /** Each press as it leaves: taken, or turned down with why */
    onOutcome(listener: (outcome: Outcome) => void) {
      outcomeListeners.add(listener)
      return () => {
        outcomeListeners.delete(listener)
      }
    },
  }
}

export type Outbox = ReturnType<typeof createOutbox>

/**
 * The server's board with this screen's presses over it, oldest first so the last one wins: a
 * card marked Ready stays off the board until the server has it, through any outage.
 */
export function overlay(orders: KitchenOrder[], presses: Press[], stationId: number | null): KitchenOrder[] {
  const pressed = new Map<number, Press>()
  for (const press of presses) {
    if (press.stationId === stationId) pressed.set(press.orderNumber, press)
  }
  if (pressed.size === 0) return orders
  return orders.map((order) => {
    const press = pressed.get(Number(order.orderNumber))
    if (!press) return order
    if (press.ready && order.readyAt == null) return { ...order, readyAt: press.at }
    if (!press.ready && order.readyAt != null) return { ...order, readyAt: null }
    return order
  })
}
