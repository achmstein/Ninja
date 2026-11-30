import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { allOf } from '@ninja/web-core/query-keys'
import {
  getBillToPayQueryKey,
  getMyBillsQueryKey,
  getOrderToPayQueryKey,
  getOrdersByUserQueryKey,
  getPlaceBillToPayQueryKey,
} from '@/api/queries'
import { useBackTo } from '@/lib/back-to'
import { useBrandName } from '@/lib/brand'
import { getOnlinePaymentOptions } from './api/queries'

/** How long the page waits on the provider's word before it stops asking. */
const GIVE_UP_MS = 120_000
const POLL_MS = 2_000

/**
 * Where the provider's checkout sends the guest back to (/pay/{key}). The
 * trip back proves nothing (anyone can type the address), so the page
 * asks Sales until the provider's signed callback has settled the payment
 * one way or the other (Sales asks the provider itself when the callback is
 * late), then shows the receipt or the way back to try again. Past two
 * minutes it stops asking and says the bill will tell. A share of a bill goes
 * back to the bills; an order paid ahead goes on to the menu, where the dock
 * follows it, or back to paying it. As any theme draws it.
 */
export function usePayReturnPage(key: string, simulate: boolean) {
  const business = useBrandName()
  const queryClient = useQueryClient()
  const [gaveUp, setGaveUp] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), GIVE_UP_MS)
    return () => clearTimeout(timer)
  }, [])

  const query = useQuery({
    ...getOnlinePaymentOptions({ path: { key } }),
    retry: 2,
    refetchInterval: (q) => (!gaveUp && (q.state.data == null || q.state.data.status === 'Pending') ? POLL_MS : false),
  })
  const payment = query.data
  const status = payment?.status
  const orderId = payment?.orderId != null ? Number(payment.orderId) : null

  // Once the payment is settled, the browser's back goes to the menu: behind this page is only the provider's checkout
  useBackTo('/', !!status && status !== 'Pending')

  // The bill (or the order) has moved on: what shows it reads it again
  useEffect(() => {
    if (status && status !== 'Pending') {
      void queryClient.invalidateQueries({ queryKey: getMyBillsQueryKey() })
      void queryClient.invalidateQueries({ queryKey: allOf(getBillToPayQueryKey) })
      void queryClient.invalidateQueries({ queryKey: allOf(getPlaceBillToPayQueryKey) })
      void queryClient.invalidateQueries({ queryKey: getOrdersByUserQueryKey() })
      void queryClient.invalidateQueries({ queryKey: allOf(getOrderToPayQueryKey) })
    }
  }, [status, queryClient])

  return {
    business,
    payment,
    /** The order this paid ahead; null for a share of a bill */
    orderId,
    stage:
      query.isError && !payment
        ? ('notFound' as const)
        : simulate && payment && status === 'Pending'
          ? ('demo' as const)
          : !payment || status === 'Pending'
            ? gaveUp
              ? ('stillConfirming' as const)
              : ('confirming' as const)
            : status === 'Paid' || status === 'Authorized'
              ? ('paid' as const)
              : ('failed' as const),
  }
}

export type PayReturnPage = ReturnType<typeof usePayReturnPage>
