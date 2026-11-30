import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { ScanSheet } from '@/features/places/components/scan-sheet'
import { usePlacesPage } from '@/features/places/screens'

export const Route = createFileRoute('/places')({
  component: PlacesPage,
  // ?scan={placeId}: a timed place's code just opened; the tab answers it
  // with a sheet from the bottom instead of a page of its own
  validateSearch: (search: Record<string, unknown>): { scan?: number } =>
    Number(search.scan) > 0 ? { scan: Number(search.scan) } : {},
})

/** The places to book, drawn by the business's theme */
function PlacesPage() {
  const screen = useThemedScreen('places', usePlacesPage())
  const { scan } = Route.useSearch()
  const navigate = useNavigate()
  return (
    <>
      {screen}
      {/* The scan's sheet sits over whatever the tab shows, whatever the theme, and the address forgets
          the scan once it has been answered */}
      {scan ? <ScanSheet placeId={scan} onDone={() => navigate({ to: '/places', search: {}, replace: true })} /> : null}
    </>
  )
}
