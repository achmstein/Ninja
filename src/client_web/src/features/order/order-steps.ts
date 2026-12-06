import { useState } from 'react'
import type { CheckoutBlock } from './order-payload'

/** What the order still needs before it goes: the customer signed in, the door it is brought to, then sending it */
export type OrderStep = 'order' | 'signIn' | 'address' | 'send'

/** The step the order is at now: the first thing still missing, else sending it */
export function currentStep(s: { block: CheckoutBlock; delivering: boolean; addressMissing: boolean }): OrderStep {
  if (s.block === 'account') return 'signIn'
  if (s.delivering && s.addressMissing) return 'address'
  return 'send'
}

/**
 * The steps of this opening of the order, in order: the order itself, each step it needed at any point
 * since it opened (a step done stays on the track, so the bar fills rather than shrinks), and sending it.
 */
export function stepTrack(seen: ReadonlySet<OrderStep>): OrderStep[] {
  return ['order', ...(['signIn', 'address'] as const).filter((step) => seen.has(step)), 'send']
}

/**
 * The order's steps while its sheet is open: which it is at, the track it is on and how far along it
 * is (1-based: the order itself is the first step and done once open, so sending is the last).
 */
export function useOrderSteps(open: boolean, current: OrderStep) {
  const [seen, setSeen] = useState<ReadonlySet<OrderStep>>(() => new Set([current]))
  const [wasOpen, setWasOpen] = useState(open)
  // Opened again, the track starts again from what is missing now
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setSeen(new Set([current]))
  } else if (!seen.has(current)) {
    setSeen(new Set([...seen, current]))
  }
  const steps = stepTrack(seen.has(current) ? seen : new Set([...seen, current]))
  return { current, steps, at: steps.indexOf(current) + 1, of: steps.length }
}
