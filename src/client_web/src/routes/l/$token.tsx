import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { useShareLocationPage } from '@/features/delivery/screens'

export const Route = createFileRoute('/l/$token')({
  component: ShareLocationPage,
})

/** A caller sharing where they are, from the link the cashier sent, drawn by the business's theme */
function ShareLocationPage() {
  const { token } = Route.useParams()
  return useThemedScreen('shareLocation', useShareLocationPage(token))
}
