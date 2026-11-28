import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import {
  animate,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
  type PanInfo,
} from 'motion/react'
import { usePullDown } from '@/lib/use-pull-down'
import { SPRING, TUCK, trayOpensAfterDrag } from './tray-model'
import { type Seat } from './tray-seats'

/**
 * The order sheet rising out of the dock, and the items' circles flying
 * between the dock and their rows. The sheet is mounted while open, opening,
 * closing, peeking or under a finger; y is how far it sits below open, and
 * [openness] follows it for the dimming behind. Under a finger it follows the
 * finger; on release it springs open or back down by how far and how fast it
 * was pulled ([pan], and a pull anywhere on the order while its list is at
 * the top). The first item in lets it peek out once ([hint]).
 */
export function useTraySheet({
  expanded,
  onExpandedChange,
  empty,
  openness,
  reduced,
  hint,
  targetRef,
  bump,
}: {
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  empty: boolean
  openness: MotionValue<number>
  reduced: boolean | null
  hint: { showing: boolean }
  targetRef: RefObject<HTMLDivElement | null>
  bump: number
}) {
  // The sheet: mounted while open, opening, closing, peeking or under a finger; y is how far it sits below open
  const [sheetOn, setSheetOn] = useState(false)
  const [peek, setPeek] = useState(false)
  const y = useMotionValue(0)
  const sheetRef = useRef<HTMLDivElement>(null)
  const height = useRef(0)
  // The sheet's height as a value the handle follows: the order grows and shrinks while it is open
  // (an item added from its suggestion, one swiped away), and the handle must stay on its edge
  const sheetHeight = useMotionValue(0)
  const dragging = useRef(false)
  useMotionValueEvent(y, 'change', (v) =>
    openness.set(height.current > 0 ? Math.max(0, Math.min(1, 1 - v / height.current)) : 0)
  )

  // Opened from outside a drag (a tap): the sheet mounts, tucked in the dock, and rises
  const [wasExpanded, setWasExpanded] = useState(expanded)
  if (expanded !== wasExpanded) {
    setWasExpanded(expanded)
    if (expanded && !empty) setSheetOn(true)
  }
  // The first item in: the order peeks out of the dock once and tucks back
  const [wasHinting, setWasHinting] = useState(hint.showing)
  if (hint.showing !== wasHinting) {
    setWasHinting(hint.showing)
    if (hint.showing && !reduced && !expanded && !empty) {
      setPeek(true)
      setSheetOn(true)
    }
  }

  // The items' circles: on the way up they leave the dock and fly to their rows; on the way down, back
  const [seats, setSeats] = useState<Seat[]>([])
  const dockRef = useRef<HTMLDivElement>(null)
  const measureSeats = () => {
    const sheet = sheetRef.current
    const dock = dockRef.current
    if (!sheet || !dock || reduced) return
    const clip = sheet.parentElement?.getBoundingClientRect()
    const dockThumbs = new Map<string, DOMRect>()
    dock
      .querySelectorAll<HTMLElement>('[data-thumb]')
      .forEach((el) => dockThumbs.set(el.dataset.thumb ?? '', el.getBoundingClientRect()))
    const stack = dockThumbs.values().next().value as DOMRect | undefined
    const offset = y.get()
    const next: Seat[] = []
    sheet.querySelectorAll<HTMLElement>('[data-seat]').forEach((el) => {
      const key = el.dataset.seat ?? ''
      const r = el.getBoundingClientRect()
      const to = { x: r.left, y: r.top - offset, width: r.width, height: r.height }
      // Only the rows the open sheet shows; the rest are simply there when it is open
      if (clip && to.y + to.height > clip.bottom - 4) return
      const from = dockThumbs.get(key) ?? stack
      if (!from) return
      next.push({
        key,
        from: { x: from.left, y: from.top, width: from.width, height: from.height },
        to,
        src: el.dataset.src || null,
        label: el.dataset.label ?? '',
        fromDock: dockThumbs.has(key),
      })
    })
    setSeats(next)
  }
  // Leaving fully open (a pull on the handle, a tap on the dock): the rows may have scrolled, so measure again
  const wasOpen = useRef(false)
  useMotionValueEvent(openness, 'change', (v) => {
    if (wasOpen.current && v < 0.999) measureSeats()
    wasOpen.current = v >= 0.999
  })
  const dockThumbsShown = useTransform(openness, (v): number => (v <= 0.001 ? 1 : 0))
  // Open, the dock is just the total: the circles' place closes up, the count goes and the total grows into the room
  const thumbsWidth = useRef(0)
  // Measured whenever the stack changes while the tray is shut, so an order opening (on a tap, or a
  // pull already under way) closes up from the stack as it is now: measured only as the sheet
  // mounted, a frame late, it was missing or out of date, and the total stood still, then jumped
  useLayoutEffect(() => {
    const el = targetRef.current
    if (!el) return
    const measure = () => {
      if (openness.get() <= 0.001) thumbsWidth.current = el.offsetWidth
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
    // The stack is a new element on every bump (its key), so the observer follows it
  }, [targetRef, openness, bump])
  const thumbsSize = useTransform(openness, (v): number | string =>
    v <= 0.001 || !thumbsWidth.current ? 'auto' : thumbsWidth.current * (1 - v)
  )
  // A little room past the stack at rest (its +N badge hangs over its end), closing up as the sheet opens
  const thumbsGap = useTransform(openness, (v) => 6 - 18 * v)
  const countOpacity = useTransform(openness, (v) => Math.max(0, 1 - v * 2.5))
  const countHeight = useTransform(openness, (v): number | string => (v <= 0.001 ? 'auto' : 16 * (1 - v)))
  const totalScale = useTransform(openness, (v) => 1 + 0.3 * v)
  const seatShown = useTransform(openness, (v): number => (reduced || v >= 0.999 ? 1 : 0))
  // The one grab handle rides the order's top edge: it stays on the dock until the rising sheet reaches
  // it, then goes up with the sheet (under a finger too) and comes back down with it as it closes
  const handleY = useTransform([y, sheetHeight], ([v, h]: number[]) => Math.min(0, TUCK - h + v))

  const settle = (to: 'open' | 'shut') => {
    const target = to === 'open' ? 0 : height.current
    const run = reduced ? Promise.resolve(y.jump(target)) : animate(y, target, SPRING)
    void Promise.resolve(run).then(() => {
      if (to === 'shut' && !dragging.current) setSheetOn(false)
    })
  }

  // A freshly mounted sheet starts tucked in the dock: measure it and put it there
  useLayoutEffect(() => {
    const sheet = sheetRef.current
    if (!sheetOn || !sheet) return
    height.current = sheet.offsetHeight
    sheetHeight.set(height.current)
    y.jump(height.current)
    // Where each circle will sit, once the sheet has laid out its rows
    const frame = requestAnimationFrame(() => measureSeats())
    // And again whenever its rows change the sheet's height: a shut sheet stays tucked at its new height,
    // an open one stays open, and the handle rides its edge either way
    const observer = new ResizeObserver(() => {
      const next = sheet.offsetHeight
      if (!next || next === height.current) return
      const shut = y.get() >= height.current - 0.5
      height.current = next
      sheetHeight.set(next)
      if (shut && !dragging.current) y.jump(next)
    })
    observer.observe(sheet)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measures once per mount, then follows the sheet
  }, [sheetOn, y])

  // Then it goes where it is meant to be, unless a finger or the peek has it
  useEffect(() => {
    if (!sheetOn || dragging.current || peek) return
    settle(expanded && !empty ? 'open' : 'shut')
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follows the switch, not every render
  }, [sheetOn, expanded, empty, peek])

  useEffect(() => {
    if (!peek || !sheetOn) return
    const h = height.current
    const run = animate(y, [h, h - 56, h, h - 28, h], { duration: 1.1, ease: 'easeOut', delay: 0.15 })
    void run.then(() => setPeek(false))
    return () => run.stop()
  }, [peek, sheetOn, y])

  // Pulling the dock up, or the open sheet down by its handle
  const pan = {
    start: () => {
      if (empty) return
      dragging.current = true
      if (!sheetOn) setSheetOn(true)
      else if (!expanded) {
        height.current = sheetRef.current?.offsetHeight ?? height.current
        sheetHeight.set(height.current)
      }
    },
    move: (from: 'dock' | 'sheet', info: PanInfo) => {
      if (!dragging.current || !height.current) return
      const base = from === 'dock' && !expanded ? height.current : 0
      y.set(Math.max(0, Math.min(height.current, base + info.offset.y)))
    },
    end: (from: 'dock' | 'sheet', info: PanInfo) => {
      if (!dragging.current) return
      dragging.current = false
      const open = trayOpensAfterDrag(from === 'sheet' || expanded, info.offset.y, info.velocity.y)
      if (open !== expanded) onExpandedChange(open)
      settle(open ? 'open' : 'shut')
    },
  }

  // Or from anywhere on the order while its list is at the top, as the handle does (lib/use-pull-down.ts)
  usePullDown(sheetRef, sheetOn && expanded && !empty, {
    onStart: () => pan.start(),
    onMove: (offsetY) => pan.move('sheet', { offset: { x: 0, y: offsetY } } as PanInfo),
    onEnd: (offsetY, velocityY) =>
      pan.end('sheet', { offset: { x: 0, y: offsetY }, velocity: { x: 0, y: velocityY } } as PanInfo),
  })

  return {
    sheetOn,
    y,
    sheetRef,
    seats,
    dockRef,
    dockThumbsShown,
    thumbsSize,
    thumbsGap,
    countOpacity,
    countHeight,
    totalScale,
    seatShown,
    handleY,
    pan,
  }
}
