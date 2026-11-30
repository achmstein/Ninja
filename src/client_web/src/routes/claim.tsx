import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { readClaimToken } from '@/features/auth/public'
import { useClaimPage } from '@/features/auth/screens'

export const Route = createFileRoute('/claim')({
  component: ClaimPage,
  // ?token=…: the one-time link the cashier showed as a QR or sent on WhatsApp
  validateSearch: (search: Record<string, unknown>): { token?: string } => {
    const token = readClaimToken(search.token)
    return token ? { token } : {}
  },
})

/** A customer added at the counter taking their account over, drawn by the business's theme */
function ClaimPage() {
  const { token } = Route.useSearch()
  return useThemedScreen('claim', useClaimPage(token))
}
