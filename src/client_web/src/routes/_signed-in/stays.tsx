import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { useStaysPage } from '@/features/places/screens'

export const Route = createFileRoute('/_signed-in/stays')({
  staticData: { feature: 'timeBilling' },
  component: StaysPage,
})

/** The customer's time at the business's rooms and stations, drawn by the business's theme */
function StaysPage() {
  return useThemedScreen('stays', useStaysPage())
}
