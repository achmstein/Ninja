import { useEffect, useState } from 'react'
import type { Transition } from 'motion/react'

/**
 * The motion language, with the same numbers as the till and the kitchen
 * display (pos_app / kds_app lib/core/motion/motion.dart).
 *
 * One element changes shape instead of cutting to another; springs land
 * with at most a hair of overshoot; every step is 150–350 ms and nothing
 * holds the hand that tapped. Only transform, opacity and size move.
 * Under prefers-reduced-motion, components fall back to plain fades
 * (useReducedMotion from motion/react).
 */
export const duration = {
  /** A colour, a tick, a press */
  fast: 0.15,
  /** Most changes of state */
  base: 0.25,
  /** Things that travel: an entrance, a collapse */
  slow: 0.35,
} as const

export const ease = {
  /** Arriving: quick off the mark, a long soft landing */
  enter: [0.16, 1, 0.3, 1],
  /** Leaving: gathers pace and goes */
  exit: [0.4, 0, 1, 1],
  /** From one place to another, both ends eased */
  move: [0.65, 0, 0.35, 1],
} as const satisfies Record<string, [number, number, number, number]>

/** Damping ratio ≈ 0.93: settles in about 200 ms, a barely-there overshoot */
export const spring: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 38,
  mass: 1,
}

/** The same character, slower, for things that travel further */
export const springSoft: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 30,
  mass: 1,
}

/** A plain fade, what everything becomes under reduced motion */
export const fade: Transition = { duration: duration.fast, ease: 'linear' }

/**
 * A content swap: the new content sharpens in from a small blur and a 92 %
 * scale while the old one goes the other way. Use with AnimatePresence
 * mode='popLayout' (or 'wait' where the two must not overlap).
 */
export function blurSwap(reduced: boolean | null) {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: fade,
    }
  }
  return {
    initial: { opacity: 0, scale: 0.92, filter: 'blur(4px)' },
    animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
    exit: { opacity: 0, scale: 0.92, filter: 'blur(4px)' },
    transition: { duration: duration.base, ease: ease.enter },
  }
}

/**
 * One row turning into the next (the dock's row): the new one rises in from below out of a blur as the
 * old one leaves upward. Use with AnimatePresence mode='popLayout'.
 */
export function rowFlow(reduced: boolean | null) {
  if (reduced) return blurSwap(reduced)
  return {
    initial: { opacity: 0, y: 16, filter: 'blur(6px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    exit: { opacity: 0, y: -16, filter: 'blur(6px)' },
    transition: spring,
  }
}

/**
 * A view opening out of the card it came from, sharing its layout id: a
 * item into its options (components/menu/tune.tsx), a place into its
 * reservation. Quick and firm, so the card seems to become the view.
 */
export const springOpen: Transition = { type: 'spring', stiffness: 380, damping: 36 }

/**
 * Where `v` is inside the window `from`..`to` of a 0–1 progress, as 0–1. One
 * progress can then drive several parts, each with its own entrance and
 * exit, so they come in on their own beats and never overlap.
 */
export function progressWindow(v: number, from: number, to: number): number {
  return Math.min(1, Math.max(0, (v - from) / (to - from)))
}

/**
 * A part of a page stepping back while something opens over it, and coming
 * back as that closes: going is quick and gathers pace; coming back waits
 * a beat for what covered it to start closing, then springs
 */
export const recede = {
  go: { duration: 0.2, ease: ease.exit },
  back: { ...springSoft, delay: 0.12 },
} satisfies Record<string, Transition>

const NUDGE_ORDER = 'ninja:nudge-order'

/**
 * Points the eye at the order's own button: a step of the order was just done (an address chosen) and
 * the customer may think that was the end, when the order has still to be sent
 */
export function nudgeOrder() {
  window.dispatchEvent(new Event(NUDGE_ORDER))
}

/** Counts the nudges asked of the order's button; a new count is a new shake */
export function useOrderNudge(): number {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const on = () => setCount((n) => n + 1)
    window.addEventListener(NUDGE_ORDER, on)
    return () => window.removeEventListener(NUDGE_ORDER, on)
  }, [])
  return count
}
