import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { ensurePushToken, onForegroundMessage, pushConfigured } from '@ninja/web-core/push'
import { allOf } from '@ninja/web-core/query-keys'
import { roomAvailabilitySubscriptionKey } from '@/api/keys'
import {
  getMyReservationsQueryKey,
  getMyStaysQueryKey,
  getOrderQueryKey,
  getOrdersByUserQueryKey,
  listPlacesQueryKey,
} from '../api/queries'
import { useLanguage } from './i18n'
import { subscribe, unsubscribe } from './services/notifications'

/**
 * Registers the signed-in customer for order/session push notifications
 * (mobile parity) and surfaces foreground pushes as query refetches.
 */
export function usePushRegistration() {
  const auth = useAuth()
  const language = useLanguage((s) => s.language)
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!auth.isAuthenticated || !pushConfigured()) return
    let cancelled = false
    let stopForeground: (() => void) | undefined

    ;(async () => {
      const token = await ensurePushToken()
      if (cancelled || !token) return
      // Fire-and-forget; 409 (already subscribed) counts as success
      subscribe('user-orders', token, language)
      subscribe('user-sessions', token, language)

      stopForeground = await onForegroundMessage((data) => {
        const type = data?.type ?? ''
        if (type.startsWith('order')) {
          queryClient.invalidateQueries({
            queryKey: getOrdersByUserQueryKey(),
          })
          queryClient.invalidateQueries({ queryKey: allOf(getOrderQueryKey) })
        } else {
          queryClient.invalidateQueries({
            queryKey: getMyStaysQueryKey(),
          })
          queryClient.invalidateQueries({
            queryKey: getMyReservationsQueryKey(),
          })
          queryClient.invalidateQueries({ queryKey: listPlacesQueryKey() })
          queryClient.invalidateQueries({
            queryKey: roomAvailabilitySubscriptionKey(),
          })
        }
      })
    })()

    return () => {
      cancelled = true
      stopForeground?.()
    }
  }, [auth.isAuthenticated, language, queryClient])
}

/** Called right before sign-out so the device stops receiving pushes. */
export async function unregisterPush(): Promise<void> {
  if (!pushConfigured()) return
  await Promise.allSettled([unsubscribe('user-orders'), unsubscribe('user-sessions')])
}
