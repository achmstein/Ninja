import { useQuery } from '@tanstack/react-query'
import { serviceRequestsKey } from '@/api/keys'
import { getOpenReservationsOptions, getPendingOrdersOptions } from '@/api/queries'
import { useFeatures } from '@/lib/brand'
import { sidebarData } from '@/components/layout/data/sidebar-data'
import { useNavContext, visibleNav } from '@/components/layout/nav-visibility'
import { type NavGroup, type NavItem } from '@/components/layout/types'
import { isOpenReservation } from '@/features/places/status'
import { serviceRequestsService } from '@/features/requests/service'

/**
 * The navigation this person sees, with its counts: owner-only pages off an
 * admin's, switched-off features off everyone's, tables off a cloud
 * kitchen's, an add-on's setup once bought; a group left with nothing goes
 * too. The sidebar and the phone's More both draw from it.
 */
export function useNavGroups(): NavGroup[] {
  const features = useFeatures()
  const nav = useNavContext()

  // Pending-order count badge on Live, kept fresh by SignalR
  const { data: pendingOrders = [] } = useQuery({
    ...getPendingOrdersOptions(),
    refetchInterval: 60_000,
  })

  // Open service-request count badge on Live, same freshness
  const { data: serviceRequests = [] } = useQuery({
    queryKey: serviceRequestsKey(),
    queryFn: () => serviceRequestsService.pending(),
    refetchInterval: 60_000,
  })

  // Places held or booked and not yet arrived, on Rooms & Tables: a reservation
  // made from the customer app shows here the moment it lands (RoomStatusChanged
  // refreshes it), whatever page is open
  const { data: reservations = [] } = useQuery({
    ...getOpenReservationsOptions(),
    enabled: features.reservations,
    refetchInterval: 60_000,
  })
  const openReservations = features.reservations ? reservations.filter(isOpenReservation).length : 0

  const badges: Record<string, number> = {
    '/orders/live': pendingOrders.length + serviceRequests.length,
    '/places': openReservations,
  }

  const withBadge = <T extends { url?: string }>(item: T): T => {
    const count = item.url ? badges[String(item.url)] : undefined
    return count ? { ...item, badge: String(count) } : item
  }

  return visibleNav(sidebarData.navGroups, nav).map((group) => ({
    ...group,
    items: group.items.map((item): NavItem => {
      if (item.items) {
        return { ...item, items: item.items.map(withBadge) }
      }
      return withBadge(item)
    }),
  }))
}
