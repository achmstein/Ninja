import { useRef } from 'react'
import { isAxiosError } from 'axios'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useAuth } from 'react-oidc-context'
import { useGuestStore } from '@/stores/guest-store'
import { useActivePlace, useActivePlaceConfirmed } from '@/stores/place-store'
import { useSelectedBranch } from '@/lib/branch'
import { brandQueryKey, useIsCloudKitchen } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { isModuleOff, problemMessage } from '@/lib/problem'
import { toast } from '@/lib/toast'
import { phoneAccountOn, usePhoneGate, useProfileGate } from '@/features/auth/public'
import { useDelivery, useOrderDestination } from '@/features/delivery/public'
import { usePayAhead } from '@/features/pay/public'
import { useOrderFollowsAddress } from '@/features/places/public'
import { saveUserPreferencesMutation, createOrderMutation } from './api/mutations'
import { getOrdersByUserQueryKey, getUserPreferencesQueryKey } from './api/queries'
import { cartTotal, useCart } from './cart'
import { checkoutBlock, NO_EXTRAS, orderBody, orderSignature, type OrderExtras } from './order-payload'

/**
 * Placing the cart as an order, the one way every surface does it (the cart
 * page, the Counter's tray): the table asked about first when it was carried
 * over, a guest's name and phone or a complete profile, one request id per
 * payload so a retry is deduplicated, the customer's choices saved for next
 * time, the bills read again and the cart cleared. The caller decides what
 * happens after, and when the cart empties: `onPlaced` gets `finish`, which
 * clears it (the cart page holds its tick for a beat first; the Counter
 * clears at once). Without `onPlaced` the cart clears straight away.
 *
 * Render `dialogs` somewhere on the page: the profile and guest gates open there.
 */
export function usePlaceOrder({
  onPlaced,
  onFailed,
}: {
  /** `placed` says which order it became, and whether the customer goes on to pay it online now */
  onPlaced?: (finish: () => void, placed: { orderId: number | null; payOnline: boolean }) => void
  onFailed?: () => void
} = {}) {
  const t = useT()
  const auth = useAuth()
  const queryClient = useQueryClient()
  const destination = useOrderDestination()
  const branch = useSelectedBranch()
  const cloudKitchen = useIsCloudKitchen()
  const ensureGuestId = useGuestStore((s) => s.ensureGuestId)
  const activePlace = useActivePlace()
  const placeConfirmed = useActivePlaceConfirmed()
  const tableUnconfirmed = destination?.kind === 'place' && activePlace != null && !placeConfirmed
  const { ensureProfileComplete, profileGateDialog } = useProfileGate()
  const { signInByPhone, phoneGateDialog } = usePhoneGate()
  const isGuest = !auth.isAuthenticated
  const { lines, clear } = useCart()
  // Brought by the branch's rider, when it delivers and the order is not for a table or a room
  const delivery = useDelivery(destination, cartTotal(lines))
  // The address decides the branch: the order moves to the one that serves it
  useOrderFollowsAddress(delivery.moveTo)
  // Paid ahead online, where the business takes it and the order goes to a door or the counter
  const payAhead = usePayAhead(destination)
  const navigate = useNavigate()

  const block = checkoutBlock({
    isGuest,
    destination,
    delivering: delivery.active,
    takesOrdersToCollect: branch?.takesOrdersToCollect ?? true,
    hasTables: !cloudKitchen,
  })

  const savePreferences = useMutation({
    ...saveUserPreferencesMutation(),
    // The menu's quick adds read the saved ways: the next hold adds this order's
    onSuccess: () => queryClient.invalidateQueries({ queryKey: getUserPreferencesQueryKey() }),
  })
  // One request id per payload, kept in the browser until the order goes through: an answer that never
  // came back (a hang, a closed tab, a phone that lost its signal) is sent again as the same request,
  // which the server answers as placed rather than making a second order or turning it away
  const requestIdRef = useRef<PendingRequest | null>(readPending())

  const mutation = useMutation({
    ...createOrderMutation(),
    onSuccess: (created, variables) => {
      requestIdRef.current = null
      writePending(null)
      // Preferences hang off an account, so there is nothing to save for a guest
      const customized = auth.isAuthenticated ? lines.filter((line) => line.customizations.length > 0) : []
      if (customized.length > 0) {
        savePreferences.mutate({
          body: {
            items: customized.map((line) => ({
              catalogItemId: line.productId,
              selectedOptions: line.customizations.map((c) => ({
                customizationId: c.customizationId,
                optionId: c.optionId,
              })),
            })),
          },
        })
      }
      queryClient.invalidateQueries({ queryKey: getOrdersByUserQueryKey() })
      const payOnline = (variables.body as { payOnline?: boolean }).payOnline === true
      if (onPlaced) onPlaced(clear, { orderId: created?.orderId != null ? Number(created.orderId) : null, payOnline })
      else clear()
      // Paid ahead: straight on to paying it. The same request answered again carries no number; the
      // order is then on the dock, waiting for its payment, with the way to pay it
      if (payOnline) {
        const orderId = created?.orderId != null ? Number(created.orderId) : null
        if (orderId)
          void navigate({ to: '/pay/order/$orderId', params: { orderId: String(orderId) }, search: { start: true } })
        else toast.info(t('payAheadFinishFromDock'))
      }
    },
    onError: (error) => {
      onFailed?.()
      // The last order is still waiting for the till (a guest has one at a time): say that, not a failure
      if (isAxiosError(error) && error.response?.status === 409) {
        toast.info(t('orderStillWaiting'))
        return
      }
      // Delivery was switched off under the open order: the brand says so everywhere, and the tray drops it
      if (isModuleOff(error)) queryClient.invalidateQueries({ queryKey: brandQueryKey() })
      // An order the branch turned down says why (too far, too little, not delivering now, no table),
      // in the customer's language from the code it was refused with
      toast.error(problemMessage(error, t, 'failedToPlaceOrder'))
    },
  })

  /** Sends the order; resolves false when a gate stopped it before anything was sent. */
  const submit = async (extras: OrderExtras = NO_EXTRAS): Promise<boolean> => {
    // An account it needs: the phone and its code where the platform can send one (components/auth/phone-gate),
    // back signed in with the order open as they left it; otherwise the tray's sign-in, Google or Apple
    if (block === 'account') {
      if (phoneAccountOn()) {
        const phone = (delivery.active && delivery.address?.phone) || undefined
        signInByPhone({ phone })
      }
      return false
    }
    if (block) return false
    if (tableUnconfirmed) {
      toast.info(t('confirmTableFirst'))
      return false
    }
    // The tray says what stands in the way and holds the button; this is the last word
    if (delivery.active && !delivery.ready) return false
    if (!isGuest && !(await ensureProfileComplete(delivery.active ? delivery.address?.phone : null))) return false
    // At a table without an account: the device's own id, minted now, is how the order stays theirs
    const guestId = isGuest ? ensureGuestId() : null

    const deliverTo = delivery.active ? delivery.address : null
    const payOnline = payAhead.online
    const signature = orderSignature(lines, extras, guestId, destination, deliverTo, payOnline)
    if (!requestIdRef.current || requestIdRef.current.signature !== signature) {
      requestIdRef.current = { signature, id: crypto.randomUUID() }
      writePending(requestIdRef.current)
    }
    mutation.mutate({
      body: orderBody({
        lines,
        extras,
        isGuest,
        profile: auth.user?.profile,
        guestContact: null,
        destination,
        delivery: deliverTo,
        payOnline,
      }),
      headers: { 'x-requestid': requestIdRef.current.id },
    })
    return true
  }

  return {
    submit,
    isPending: mutation.isPending,
    isSuccess: mutation.isSuccess,
    reset: mutation.reset,
    block,
    isGuest,
    /** A guest where there are tables: the table's code is another way to order, beside signing in */
    canScan: isGuest && !cloudKitchen && !destination,
    destination,
    delivery,
    payAhead,
    tableUnconfirmed,
    activePlace,
    dialogs: (
      <>
        {profileGateDialog}
        {phoneGateDialog}
      </>
    ),
  }
}

type PendingRequest = { signature: string; id: string }

/** Where the order being sent keeps its request id, until it goes through */
const PENDING_KEY = 'ninja-pending-order'

function readPending(): PendingRequest | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : null
    return parsed && typeof parsed === 'object' && 'signature' in parsed && 'id' in parsed
      ? (parsed as PendingRequest)
      : null
  } catch {
    return null
  }
}

function writePending(pending: PendingRequest | null) {
  try {
    if (pending) localStorage.setItem(PENDING_KEY, JSON.stringify(pending))
    else localStorage.removeItem(PENDING_KEY)
  } catch {
    // No storage: the id lives as long as the page, as before
  }
}
