import { createFileRoute } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { usePayReturnPage } from '@/features/pay/screens'

export const Route = createFileRoute('/pay/$key')({
  // simulate: a demo business's pretend checkout, which is this page itself
  validateSearch: (search: Record<string, unknown>): { simulate?: boolean } =>
    search.simulate === 1 || search.simulate === '1' || search.simulate === true ? { simulate: true } : {},
  component: PayReturnPage,
})

/** Where the provider's checkout sends the customer back to, drawn by the business's theme */
function PayReturnPage() {
  const { key } = Route.useParams()
  const { simulate } = Route.useSearch()
  return useThemedScreen('payReturn', usePayReturnPage(key, simulate ?? false))
}
