import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { usePayOrderPage } from '@/features/pay/screens'

export const Route = createFileRoute('/pay/order/$orderId')({
  // start: just placed, so straight on to paying it, with nothing to press
  validateSearch: (search: Record<string, unknown>): { start?: boolean } =>
    search.start === 1 || search.start === '1' || search.start === true ? { start: true } : {},
  component: PayOrderPage,
})

/** An order paid ahead online, while it waits for its payment, drawn by the business's theme */
function PayOrderPage() {
  const { orderId } = Route.useParams()
  const { start } = Route.useSearch()
  return useThemedScreen('payOrder', usePayOrderPage(Number(orderId), start ?? false))
}
