import { useQuery } from '@tanstack/react-query'
import { type PayView } from '@ninja/api/sales'
import { useFeatures } from '@/lib/brand'
import { getBillToPayOptions, getPlaceBillToPayOptions } from './api/queries'
import { offersPay } from './pay'

/** Which bill to pay: one the guest is on, or whatever is open at the
 *  table they sit at (a guest who ordered nothing themselves). */
export type PaySource = { ticketId: number } | { placeId: number; branchId: number }

/** Every guest at the table sees the others' shares land, so an open view
 *  is re-read this often. */
const LIVE_MS = 4_000

/** Nothing will change for the guest: the business takes no payments here, or
 *  the bill is closed. */
const settled = (view: PayView | undefined) => view != null && (!offersPay(view.why) || view.why === 'closed')

/**
 * The bill as a guest pays it, re-read every few seconds while `live`.
 * A 404 (nothing open at the table, or not their bill) is an answer, not
 * something to retry.
 */
export function usePayView(source: PaySource | null, { live = true, enabled = true, every = LIVE_MS } = {}) {
  const byTicket = source != null && 'ticketId' in source
  const options = byTicket
    ? getBillToPayOptions({
        path: { ticketId: source.ticketId },
      })
    : getPlaceBillToPayOptions({
        path: { placeId: source?.placeId ?? 0 },
        query: { branchId: source?.branchId ?? 0 },
      })
  return useQuery({
    ...(options as ReturnType<typeof getBillToPayOptions>),
    enabled: enabled && source != null,
    retry: false,
    refetchInterval: (query) => (live && !query.state.error && !settled(query.state.data) ? every : false),
  })
}

/** The dock looks less often than an open pay sheet */
const DOCK_MS = 10_000

/**
 * What the dock may say about paying a bill from the phone. `canPay`: the server takes a payment for it
 * now, which is never so where the business takes none online, for a delivery paid at the door, a
 * clock still running, or a bill already covered. `paying`: someone else is paying their share right
 * now (their checkout open, not yet through), `name` what they gave. Nothing is asked of the server
 * where the business takes no payments online.
 */
export function useDockPay(ticketId: number | null): { canPay: boolean; paying: boolean; name: string | null } {
  const { onlinePayments } = useFeatures()
  const { data } = usePayView(ticketId != null ? { ticketId } : null, {
    enabled: onlinePayments && ticketId != null,
    every: DOCK_MS,
  })
  const share = data?.shares.find((s) => !s.isMine && s.status !== 'Paid')
  return {
    canPay: onlinePayments === true && data?.canPay === true,
    paying: share != null,
    name: share?.payerName?.trim() || null,
  }
}
