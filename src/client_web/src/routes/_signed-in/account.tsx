import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { useAccountPage } from '@/features/account/screens'

export const Route = createFileRoute('/_signed-in/account')({
  staticData: { feature: 'tabs' },
  component: AccountPage,
})

/** The house tab, drawn by the business's theme */
function AccountPage() {
  return useThemedScreen('account', useAccountPage())
}
