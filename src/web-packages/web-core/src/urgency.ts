/** How late something waiting on staff is: fresh, worth a look, or late */
export type Urgency = 'fresh' | 'warning' | 'delayed'

/** Late by its age: a warning after [warnAfter] minutes since [since], late after [delayedAfter] */
export function urgencyFor(
  since: string | null | undefined,
  nowMs: number,
  warnAfter: number,
  delayedAfter: number
): Urgency {
  if (!since) return 'fresh'
  const minutes = (nowMs - new Date(since).getTime()) / 60_000
  if (minutes >= delayedAfter) return 'delayed'
  if (minutes >= warnAfter) return 'warning'
  return 'fresh'
}

// An order waiting at the till or on the back office's board, matched to the backend's reminder
// escalation (drinks move fast): a warning after 2 minutes, late once it is the 3-minute order the
// reminders are already ringing about
const ORDER_WARN_MINUTES = 2
const ORDER_DELAYED_MINUTES = 3

/** How late a waiting order is, the same at the till and on the board */
export function orderUrgency(placedAt: string | null | undefined, nowMs: number): Urgency {
  return urgencyFor(placedAt, nowMs, ORDER_WARN_MINUTES, ORDER_DELAYED_MINUTES)
}
