import { motion, useTransform, type MotionValue } from 'motion/react'
import { ItemPhoto } from '../../../menu/components/item-photo'
import { type traySummary } from './tray-model'

export function Thumbs({
  summary,
  shown,
}: {
  summary: ReturnType<typeof traySummary>
  shown: MotionValue<number> | number
}) {
  return (
    // space-x is logical in Tailwind v4: it overlaps the right way in Arabic without a reverse
    <motion.span className='relative flex items-center -space-x-3' style={{ opacity: shown }}>
      {summary.thumbs.map((thumb) => (
        <span
          key={thumb.key}
          data-thumb={thumb.key}
          className='bg-background/15 ring-foreground relative size-11 shrink-0 overflow-hidden rounded-full ring-2'
        >
          <ItemPhoto src={thumb.pictureUrl} />
        </span>
      ))}
      {summary.more > 0 && (
        <span className='bg-primary text-primary-foreground ring-foreground text-micro absolute -end-1.5 -bottom-1 z-10 grid h-5 min-w-5 place-items-center rounded-full px-1 font-bold ring-2'>
          +{summary.more}
        </span>
      )}
    </motion.span>
  )
}

export type Seat = {
  key: string
  from: { x: number; y: number; width: number; height: number }
  to: { x: number; y: number; width: number; height: number }
  src: string | null
  label: string
  /** Its own circle in the dock; the others come out from behind the stack */
  fromDock: boolean
}

/**
 * The circles in flight between the dock and the rows, driven by how far
 * the sheet is open, so they follow a finger and come back the way they went.
 * Visible only between shut and open; at either end the real ones show.
 */
export function SeatFlights({ seats, openness }: { seats: Seat[]; openness: MotionValue<number> }) {
  const visible = useTransform(openness, (v): number => (v > 0.001 && v < 0.999 ? 1 : 0))
  return (
    <motion.div aria-hidden className='pointer-events-none fixed inset-0 z-50' style={{ opacity: visible }}>
      {seats.map((seat, i) => (
        <SeatFlight key={seat.key} seat={seat} openness={openness} order={i} count={seats.length} />
      ))}
    </motion.div>
  )
}

function SeatFlight({
  seat,
  openness,
  order,
  count,
}: {
  seat: Seat
  openness: MotionValue<number>
  order: number
  count: number
}) {
  // Each circle leaves a touch after the one below it, so they fan out instead of moving as a block
  const lag = count > 1 ? ((count - 1 - order) / (count - 1)) * 0.25 : 0
  const progress = useTransform(openness, (v) => {
    const t = Math.max(0, Math.min(1, (v - lag) / (1 - lag)))
    return t * t * (3 - 2 * t)
  })
  const { from, to } = seat
  const lerp = (a: number, b: number) => (p: number) => a + (b - a) * p
  const x = useTransform(progress, lerp(from.x, to.x))
  // A small rise in the middle of the flight, the same arc an item takes into the tray
  const y = useTransform(progress, (p) => lerp(from.y, to.y)(p) - Math.sin(p * Math.PI) * 18)
  const width = useTransform(progress, lerp(from.width, to.width))
  const height = useTransform(progress, lerp(from.height, to.height))
  const opacity = useTransform(progress, (p) => (seat.fromDock ? 1 : Math.min(1, p * 3)))
  return (
    <motion.span
      className='slab ring-foreground text-note absolute top-0 left-0 grid place-items-center overflow-hidden font-bold shadow-lg ring-2'
      // A circle the whole way, as in the dock and on the row: only its size changes
      style={{ x, y, width, height, borderRadius: '50%', opacity }}
    >
      <ItemPhoto src={seat.src} />
    </motion.span>
  )
}
