import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useThemedScreen } from '@/themes'
import { useBillsPage } from '@/features/bills/screens'
import { PaySheet } from '@/features/pay/components/pay-sheet'

export const Route = createFileRoute('/bills')({
  // ?pay=<ticketId> opens the pay sheet on that bill: where a guest comes
  // back to after a payment that did not go through
  validateSearch: (search: Record<string, unknown>): { pay?: number } => {
    const pay = Number(search.pay)
    return Number.isInteger(pay) && pay > 0 ? { pay } : {}
  },
  component: BillsRoute,
})

/** Your bills, drawn by the business's theme */
function BillsRoute() {
  const screen = useThemedScreen('bills', useBillsPage())
  return (
    <>
      {screen}
      <RetryPay />
    </>
  )
}

/** The pay sheet on the bill a failed payment came back from, whatever the theme. Read by the
 *  bill's id, which works for anyone who paid a share of it, so a guest who paid from the table
 *  (not on the bill otherwise) gets it too. */
function RetryPay() {
  const { pay } = Route.useSearch()
  const navigate = useNavigate()
  if (pay == null) return null
  return (
    <PaySheet
      source={{ ticketId: pay }}
      start='any'
      open
      onOpenChange={(open) => {
        if (!open) void navigate({ to: '/bills', search: {}, replace: true })
      }}
    />
  )
}
