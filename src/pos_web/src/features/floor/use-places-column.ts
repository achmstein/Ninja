import { useState } from 'react'

/**
 * The places column collapses so a busy floor gets the whole width; the choice is remembered on
 * this till (localStorage may be blocked: then it starts open and the toggle works this session)
 */
export function usePlacesColumn() {
  // The places column collapses so a busy floor gets the whole width; the
  // choice is remembered on this till (localStorage may be blocked — default open)
  const [placesOpen, setPlacesOpen] = useState(() => {
    try {
      return localStorage.getItem('pos.floor.places') !== 'closed'
    } catch {
      return true
    }
  })
  const togglePlaces = () => {
    setPlacesOpen((open) => {
      const next = !open
      try {
        localStorage.setItem('pos.floor.places', next ? 'open' : 'closed')
      } catch {
        // A private window or blocked storage — the toggle still works this session
      }
      return next
    })
  }
  return { placesOpen, togglePlaces }
}
