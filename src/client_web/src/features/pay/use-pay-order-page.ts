import { useEffect, useRef, useState } from 'react'
import { isAxiosError } from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useAuth } from 'react-oidc-context'
import { getOrdersByUserQueryKey } from '@/api/queries'
import { useGuestStore } from '@/stores/guest-store'
import { useBrandName } from '@/lib/brand'
import { useSecondTick } from '@/lib/clock'
import { useT } from '@/lib/i18n'
import { problemMessage } from '@/lib/problem'
import { toast } from '@/lib/toast'
import { cancelUnpaidOrderMutation, startOrderPaymentMutation } from './api/mutations'
import { getOrderToPayOptions } from './api/queries'

/** Sales hears of a new order a moment after it is placed: asked again this often, for this long */
const POLL_MS = 1_500
const GIVE_UP_MS = 30_000

/**
 * An order paid ahead online, while it waits for its payment (a delivery or an order to collect;
 * pay-ahead.ts), as any theme draws it. Just placed (`start`), it goes straight on to the
 * provider's checkout once Sales has it priced; come back to (the dock's Pay now, a checkout that
 * failed), it says what it comes to and how long is left, with Pay and the way to cancel it. Paid,
 * it is with the business and the dock follows it; let go, nothing was charged.
 */
export function usePayOrderPage(id: number, start: boolean) {
  const t = useT()
  const business = useBrandName()
  const auth = useAuth()
  const contact = useGuestStore((s) => s.contact)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [gaveUp, setGaveUp] = useState(false)
  const autoStarted = useRef(false)

  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), GIVE_UP_MS)
    return () => clearTimeout(timer)
  }, [])

  const options = getOrderToPayOptions({ path: { orderId: id } })
  const query = useQuery({
    ...options,
    // 404 until Sales has heard of it: asked again rather than given up on
    retry: (count, error) =>
      !gaveUp && isAxiosError(error) && error.response?.status === 404 && count < GIVE_UP_MS / POLL_MS,
    retryDelay: POLL_MS,
    // While it waits, its time and the provider's word can change it
    refetchInterval: (q) => (q.state.data?.status === 'Due' ? 10_000 : false),
  })
  const order = query.data
  const due = order?.status === 'Due'

  const pay = useMutation({
    ...startOrderPaymentMutation(),
    // Off to the provider's checkout (or a demo's own page); the page comes back to /pay/{key}
    onSuccess: (started) => window.location.assign(started.checkoutUrl),
    onError: (error) => {
      toast.error(problemMessage(error, t, 'payAheadStartFailed'))
      void queryClient.invalidateQueries({ queryKey: options.queryKey })
    },
  })
  const startPaying = () =>
    pay.mutate({
      path: { orderId: id },
      // A guest's name and phone, as given at the checkout; a signed-in customer is known from the token
      body: auth.isAuthenticated ? {} : { payerName: contact?.name ?? null, payerPhone: contact?.phone ?? null },
    })

  // Just placed: on to paying at once, once
  useEffect(() => {
    if (!start || !due || autoStarted.current) return
    autoStarted.current = true
    startPaying()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, due])

  const cancel = useMutation({
    ...cancelUnpaidOrderMutation(),
    onSuccess: () => {
      toast.success(t('payAheadCancelled'))
      void queryClient.invalidateQueries({ queryKey: getOrdersByUserQueryKey() })
      void navigate({ to: '/', replace: true })
    },
    onError: (error) => {
      toast.error(problemMessage(error, t, 'payAheadCancelFailed'))
      void queryClient.invalidateQueries({ queryKey: options.queryKey })
    },
  })

  const now = useSecondTick(due)
  const notFound =
    !order && query.isError && (gaveUp || !(isAxiosError(query.error) && query.error.response?.status === 404))

  return {
    /** The business, by name */
    business,
    order,
    status: !order
      ? notFound
        ? ('notFound' as const)
        : ('gettingReady' as const)
      : order.status === 'Paid'
        ? ('paid' as const)
        : !due
          ? ('cancelled' as const)
          : pay.isPending || pay.isSuccess
            ? ('toCheckout' as const)
            : ('due' as const),
    /** Seconds left to pay in, while it waits */
    secondsLeft: order ? Math.max(0, (Date.parse(order.dueBy) - now) / 1000) : 0,
    pay: startPaying,
    cancel: () => cancel.mutate({ path: { orderId: id } }),
    cancelling: cancel.isPending,
  }
}

export type PayOrderPage = ReturnType<typeof usePayOrderPage>
