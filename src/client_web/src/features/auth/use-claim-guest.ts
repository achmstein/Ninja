import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { useGuestStore } from '@/stores/guest-store'
import { claimGuestOrders } from './api/mutations'
import { getMyBillsQueryKey, getOrdersByUserQueryKey } from './api/queries'

/**
 * A guest who signs in takes their orders with them. The device still
 * holds the guest id it ordered under; once there is an account, Ordering
 * assigns every unclaimed order under that id to it (Sales and Loyalty
 * follow by event), and the guest identity is dropped so this browser
 * stops ordering as a guest. A failed claim leaves the id in place, so the
 * next load tries again.
 */
export function useClaimGuestOrders() {
  const auth = useAuth()
  const guestId = useGuestStore((s) => s.guestId)
  const clear = useGuestStore((s) => s.clear)
  const queryClient = useQueryClient()
  const claiming = useRef(false)

  useEffect(() => {
    if (!auth.isAuthenticated || !guestId || claiming.current) return
    claiming.current = true
    claimGuestOrders({
      body: { guestId },
      throwOnError: true,
    })
      .then(() => {
        clear()
        void queryClient.invalidateQueries({ queryKey: getOrdersByUserQueryKey() })
        void queryClient.invalidateQueries({ queryKey: getMyBillsQueryKey() })
      })
      .catch(() => {})
      .finally(() => {
        claiming.current = false
      })
  }, [auth.isAuthenticated, guestId, clear, queryClient])
}
