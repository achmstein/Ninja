import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { useGuestStore } from '@/stores/guest-store'
import { takeAfterPayment, useBackTo } from '@/lib/back-to'
import { useFeatures } from '@/lib/brand'
import { getMyAccountOptions } from '@/features/account/public'
import { useLiveBills } from './live-bills'

/**
 * Your bills, as any theme draws them (docs/visit-tab.html): open to guests, since Sales and Ordering
 * know one by the id this browser sends; only a visitor with neither an account nor a guest id has
 * nothing to show. The bills open now, the orders turned down, the history, and what the customer
 * owes on their tab (only for an account that owes: no sum of the open bills, since the app cannot
 * know their part of an unsettled room's time).
 */
export function useBillsPage() {
  const auth = useAuth()
  const guestId = useGuestStore((s) => s.guestId)
  const features = useFeatures()
  const live = useLiveBills()
  // Opened from a payment's outcome: back goes to the menu, not to that outcome again
  const [afterPayment] = useState(takeAfterPayment)
  useBackTo('/', afterPayment)

  const accountQuery = useQuery({
    ...getMyAccountOptions(),
    enabled: auth.isAuthenticated && features.tabs,
    retry: false,
  })
  const balance = accountQuery.isError ? 0 : Number(accountQuery.data?.balance ?? 0)

  return {
    /** Nobody to show bills for: the way to sign in instead */
    signedOut: !auth.isAuthenticated && !auth.isLoading && !guestId,
    live,
    /** What the customer owes on their tab; 0 when nothing, or the business keeps no tabs */
    owed: features.tabs && balance > 0 ? balance : 0,
  }
}

export type BillsPage = ReturnType<typeof useBillsPage>
