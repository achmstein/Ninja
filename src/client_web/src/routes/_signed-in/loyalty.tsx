import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { useLoyaltyPage } from '@/features/loyalty/screens'

export const Route = createFileRoute('/_signed-in/loyalty')({
  staticData: { feature: 'loyalty' },
  component: LoyaltyPage,
})

/** The customer's points, drawn by the business's theme */
function LoyaltyPage() {
  return useThemedScreen('loyalty', useLoyaltyPage())
}
