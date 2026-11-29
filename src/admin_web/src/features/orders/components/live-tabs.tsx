import { useQuery } from '@tanstack/react-query'
import { serviceRequestsKey } from '@/api/keys'
import { useIsCloudKitchen } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { PageTabs } from '@/components/page-tabs'
import { serviceRequestsService } from '@/features/requests/service'
import { getPendingOrdersOptions } from '../api/queries'

/**
 * Live: everything that needs someone right now, on one screen of two tabs:
 * the orders waiting to be confirmed, and the tables calling for a waiter or
 * the bill, each with how many there are. A cloud kitchen has no tables to
 * call, so no second tab.
 */
export function LiveTabs({ value }: { value: 'orders' | 'calls' }) {
  const t = useT()
  const cloudKitchen = useIsCloudKitchen()
  const { data: pending = [] } = useQuery({
    ...getPendingOrdersOptions(),
    refetchInterval: 60_000,
  })
  const { data: calls = [] } = useQuery({
    queryKey: serviceRequestsKey(),
    queryFn: () => serviceRequestsService.pending(),
    refetchInterval: 30_000,
    enabled: !cloudKitchen,
  })
  if (cloudKitchen) return null
  return (
    <PageTabs
      value={value}
      tabs={[
        {
          value: 'orders',
          label: t('liveOrders'),
          to: '/orders/live',
          badge: pending.length,
        },
        {
          value: 'calls',
          label: t('waiterCalls'),
          to: '/requests',
          badge: calls.length,
        },
      ]}
    />
  )
}
