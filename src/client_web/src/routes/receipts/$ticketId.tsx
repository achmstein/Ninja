import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { useAuth } from 'react-oidc-context'
import { useGuestStore } from '@/stores/guest-store'
import { RequireAuth } from '@/features/auth/components/require-auth'
import { useReceiptPage } from '@/features/bills/screens'

export const Route = createFileRoute('/receipts/$ticketId')({
  component: ReceiptRoute,
})

/** Open to a guest with a guest id, like the bills page: their bills are
 *  theirs to see. Anyone else is asked to sign in. */
function ReceiptRoute() {
  const auth = useAuth()
  const guestId = useGuestStore((s) => s.guestId)
  if (!auth.isAuthenticated && guestId) return <ReceiptPage />
  return (
    <RequireAuth>
      <ReceiptPage />
    </RequireAuth>
  )
}

/** The bill, on its own page, drawn by the business's theme */
function ReceiptPage() {
  const { ticketId } = Route.useParams()
  return useThemedScreen('receipt', useReceiptPage(Number(ticketId)))
}
