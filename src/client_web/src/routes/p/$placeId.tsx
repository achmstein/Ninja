import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { usePlaceLink } from '@/features/places/screens'

export const Route = createFileRoute('/p/$placeId')({
  component: PlaceLinkPage,
})

/** What a place's QR opens: sent on at once, the business's theme drawing the moment it loads */
function PlaceLinkPage() {
  const { placeId } = Route.useParams()
  return useThemedScreen('placeLink', usePlaceLink(Number(placeId)))
}
