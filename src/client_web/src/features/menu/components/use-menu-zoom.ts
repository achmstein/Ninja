import { useLayoutEffect, useRef, useState } from 'react'
import { animate, useMotionValue, useTransform } from 'motion/react'
import { FLIGHT_SPRING, planFlight, type Flight as PhotoFlight } from './photo-flight'

/**
 * The move between the deck and the whole menu. Both are on screen for it: the one left fades out as
 * the one arrived fades in, and the photos of the cards on screen fly to their tiles (or back from
 * them), all on the one spring; the one left goes once it settles. [beginZoom] starts a move away from
 * a view (false while one is still under way); the flights are planned once [mode] has changed.
 */
export function useMenuZoom(reduced: boolean | null, mode: 'deck' | 'grid') {
  // Between the deck and the whole menu, both are on screen for the move: the one left fades out as
  // the one arrived fades in, and the photos of the cards on screen fly to their tiles (or back from
  // them), all on the one spring. The one left goes once it settles. `zooming` is the view being
  // left, until its flights are planned (after the render that brings the other in)
  const stage = useRef<HTMLDivElement>(null)
  const [leaving, setLeaving] = useState<'deck' | 'grid' | null>(null)
  const [zoomFlights, setZoomFlights] = useState<PhotoFlight[]>([])
  const zooming = useRef<'deck' | 'grid' | null>(null)
  const zoomProgress = useMotionValue(1)
  const arriving = useTransform(zoomProgress, [0, 0.5], [0, 1])
  const going = useTransform(zoomProgress, [0, 0.4], [1, 0])
  /** Starts a move away from `from`; false while one is still under way (they go one at a time) */
  const beginZoom = (from: 'deck' | 'grid') => {
    if (leaving) return false
    if (!reduced) {
      zooming.current = from
      setLeaving(from)
    }
    return true
  }

  // The move planned once the view arrived is on screen, before it is painted: the photos of the deck's
  // cards in view, each with its tile, measured where both are now
  useLayoutEffect(() => {
    const from = zooming.current
    const room = stage.current
    if (!from || !room) return
    zooming.current = null
    const deckView = room.querySelector('[data-view=deck]')
    const gridView = room.querySelector('[data-view=grid]')
    const box = room.getBoundingClientRect()
    const flights = Array.from(deckView?.querySelectorAll<HTMLElement>('[data-photo]') ?? [])
      .filter((card) => {
        const r = card.getBoundingClientRect()
        return r.bottom > box.top && r.top < box.bottom && r.right > box.left && r.left < box.right
      })
      .flatMap((card) => {
        const tile = gridView?.querySelector<HTMLElement>(`[data-photo='${card.dataset.photo}']`) ?? null
        const flight = from === 'deck' ? planFlight(card, tile, room) : planFlight(tile, card, room)
        return flight ? [flight] : []
      })
    setZoomFlights(flights)
    zoomProgress.set(0)
    const run = animate(zoomProgress, 1, FLIGHT_SPRING)
    run.finished.then(() => {
      setLeaving(null)
      setZoomFlights([])
    })
    return () => run.stop()
  }, [mode, zoomProgress])

  return { stage, leaving, zoomFlights, zoomProgress, arriving, going, beginZoom }
}
