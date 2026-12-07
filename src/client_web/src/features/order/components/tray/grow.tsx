import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { TURN } from './tray-model'

/**
 * The sheet's height through the turn of a page: the addresses page is shorter than the order, and a
 * sheet that snapped between the two heights made the turn a jump. The box round the pages is held at
 * the height the old page had and brought to the new one's as the pages slide. Outside a turn it is
 * 'auto': anything else that changes the height (a line added, the code's field opening) moves by
 * itself, and a box measured a frame behind it shook the foot.
 */
export function Grow({ page, children }: { page: string; children: ReactNode }) {
  const reduced = useReducedMotion()
  const inner = useRef<HTMLDivElement>(null)
  const height = useMotionValue<number | string>('auto')
  const shown = useRef(page)
  // The height the page had at rest, kept for the turn to start from
  const rest = useRef(0)
  const turning = useRef(false)
  const moving = useRef<{ stop: () => void } | undefined>(undefined)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el || typeof ResizeObserver === 'undefined') return
    rest.current = el.offsetHeight
    const observer = new ResizeObserver(() => {
      if (!turning.current) rest.current = el.offsetHeight
      else {
        // The new page settling (its picture loaded, its list came): on to that height
        moving.current?.stop()
        moving.current = animate(height, el.offsetHeight, TURN)
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [height])
  useLayoutEffect(() => {
    const el = inner.current
    if (shown.current === page || !el || reduced) {
      shown.current = page
      return
    }
    shown.current = page
    turning.current = true
    // The old page is out of the flow by now (it slides away over the new one's side): the box is held
    // at the height it had, and goes to the new page's
    height.set(rest.current)
    moving.current?.stop()
    moving.current = animate(height, el.offsetHeight, TURN)
    const done = setTimeout(() => {
      turning.current = false
      moving.current?.stop()
      height.set('auto')
      rest.current = el.offsetHeight
    }, 420)
    return () => {
      clearTimeout(done)
      turning.current = false
      moving.current?.stop()
      height.set('auto')
    }
  }, [page, reduced, height])
  return (
    // overflow-clip, not hidden: the order's foot still sticks to the sheet's own scroll
    <motion.div style={{ height }} className='shrink-0 overflow-clip'>
      <div ref={inner} className='relative flex flex-col'>
        {children}
      </div>
    </motion.div>
  )
}
