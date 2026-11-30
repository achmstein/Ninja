import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { useProfilePage } from '@/features/account/screens'

export const Route = createFileRoute('/profile')({
  component: ProfilePage,
})

/** The You tab, drawn by the business's theme */
function ProfilePage() {
  return useThemedScreen('profile', useProfilePage())
}
