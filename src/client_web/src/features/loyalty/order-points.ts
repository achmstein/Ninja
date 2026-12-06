import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { useFeatures } from '@/lib/brand'
import { getAccountOptions, getTransactionsOptions } from './api/queries'

/**
 * The points an order earned (Loyalty records them as the order is confirmed, by its number) and the
 * balance now: for the dock to say on the paid order. Null while unknown, without loyalty, for a guest,
 * or when the order earned nothing.
 */
export function useOrderPoints(orderNumber: number | null): { points: number; balance: number } | null {
  const { loyalty } = useFeatures()
  const auth = useAuth()
  const userId = auth.user?.profile?.sub ?? ''
  const on = loyalty && !!userId && orderNumber != null
  const { data: account } = useQuery({ ...getAccountOptions({ path: { userId } }), enabled: on, retry: false })
  const { data: moves = [] } = useQuery({
    ...getTransactionsOptions({ path: { userId }, query: { max: 20 } }),
    enabled: on && account != null,
  })
  if (!on || !account) return null
  const points = moves
    .filter((m) => m.type === 'Purchase' && m.referenceId === String(orderNumber))
    .reduce((sum, m) => sum + Number(m.points ?? 0), 0)
  return points > 0 ? { points, balance: Number(account.pointsBalance ?? 0) } : null
}
