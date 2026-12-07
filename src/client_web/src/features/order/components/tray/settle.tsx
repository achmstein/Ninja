import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { SPRING } from './tray-model'

/**
 * A part of the order whose content changes at once (collect it or have it brought swaps the line under
 * the switch; a delivery adds its fee to the receipt): the box round it moves to the new height rather
 * than snapping there, so what stands under it (the items, the foot) glides and does not jump.
 * Not for content that animates its own height: a box following that runs a frame behind it.
 */
export function Settle({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  const inner = useRef<HTMLDivElement>(null)
  const height = useMotionValue<number | string>('auto')
  useLayoutEffect(() => {
    const el = inner.current
    if (!el || reduced || typeof ResizeObserver === 'undefined') return
    let last = el.offsetHeight
    let moving: { stop: () => void } | undefined
    // Before the paint of the frame the content changed in: held at the old height, then on its way
    const observer = new ResizeObserver(() => {
      const next = el.offsetHeight
      if (next === last) return
      moving?.stop()
      if (typeof height.get() !== 'number') height.set(last)
      last = next
      moving = animate(height, next, { ...SPRING, onComplete: () => height.set('auto') })
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      moving?.stop()
      height.set('auto')
    }
  }, [reduced, height])
  return (
    <motion.div style={{ height }} className='overflow-clip'>
      <div ref={inner} className='flex flex-col'>
        {children}
      </div>
    </motion.div>
  )
}
