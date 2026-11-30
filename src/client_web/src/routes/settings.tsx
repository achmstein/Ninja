import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { useSettingsPage } from '@/features/settings/screens'

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
})

/** The settings, drawn by the business's theme */
function SettingsPage() {
  return useThemedScreen('settings', useSettingsPage())
}
