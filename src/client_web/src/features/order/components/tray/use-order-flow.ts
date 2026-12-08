import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ORDER_PROFILE, pretendSend, useProfileFields, useSignInPreview } from '@/features/auth/public'
import { chooseAddress, showDeliveryNote } from '@/features/delivery/public'
import { onItsWay, orderNeed, shownPage, type FlowPage } from './order-flow'
import { needsSignIn, type TrayOrder } from './tray-model'

/**
 * Getting the open order sent, in one place: what it still needs (order-flow.ts), which of the sheet's
 * pages that shows, and what a press of its button does. A customer who presses and is sent to sign in
 * or to prove their number has said "send" once: back on the order, it goes by itself.
 *
 * The preview (`?preview-sign-in`) is the same flow fed pretend facts, and its Send sends nothing.
 */
export function useOrderFlow(order: TrayOrder, { open, canOrder }: { open: boolean; canOrder: boolean }) {
  const queryClient = useQueryClient()
  const profile = useProfileFields(order.delivery.active ? order.delivery.address?.phone : null)
  const previewIn = useSignInPreview((p) => p.signedIn)
  const previewMustProve = useSignInPreview((p) => p.mustProve)
  const pretend = previewIn && order.isGuest

  const need = orderNeed({
    canOrder,
    tablesOnly: order.block === 'table',
    needsAccount: needsSignIn(order),
    pretendIn: pretend,
    delivery: {
      active: order.delivery.active,
      ready: order.delivery.ready,
      waitsOnSignIn: order.delivery.problem === 'signIn',
    },
    accountRead: profile.ready,
    mustProve: pretend ? previewMustProve : profile.mustProve,
    lacksDetails: profile.fields != null,
  })

  const [page, setPage] = useState<FlowPage>('order')
  // The customer pressed to order and was sent off for something first: it goes when that is done
  const [onWay, setOnWay] = useState(false)
  const shown = shownPage(page, need)
  if (page !== shown) setPage(shown)
  // Shut, it opens next time on the order, and nothing is on its way
  if (!open && (page !== 'order' || onWay)) {
    setPage('order')
    setOnWay(false)
  }

  const send = async () => {
    if (!(await profile.save())) return
    if (pretend) pretendSend()
    else void order.submit()
  }

  // An order on its way, back on its page: it turns to proving the number where that is owed, and stops
  // for what only the customer can give
  const next = onWay && open && shown === 'order' ? onItsWay(need) : null
  if (next === 'prove') setPage('prove')
  if (next === 'stop') setOnWay(false)
  // And goes when nothing is owed: once for each time the customer set it on its way
  const gone = useRef(false)
  useEffect(() => {
    if (next !== 'send' || gone.current) return
    gone.current = true
    void send().finally(() => setOnWay(false))
    // send is this render's: it reads the same order and profile the need was worked out from
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next])

  return {
    need,
    /** The sheet's page for it: the order itself, signing in, or proving the number */
    page: shown,
    /** What the account lacks, asked over the button */
    fields: profile.fields,
    busy: order.isPending || profile.saving,
    /** The foot's button, pressed */
    press: () => {
      switch (need) {
        case 'delivery':
          if (order.delivery.problem === 'address') chooseAddress()
          else showDeliveryNote()
          return
        case 'signIn':
          gone.current = false
          setOnWay(true)
          setPage('signIn')
          return
        case 'prove':
          gone.current = false
          setOnWay(true)
          setPage('prove')
          return
        case 'none':
        case 'table':
          return
        default:
          void send()
      }
    },
    /** The back arrow of a page: the order again, and nothing on its way */
    back: () => {
      setPage('order')
      setOnWay(false)
    },
    /** The code was right: said so here at once (the profile is read again behind it), so the order goes on */
    proved: (phone: string) => {
      queryClient.setQueriesData<{ phoneProved?: boolean; phoneNumber?: string | null }>(
        { queryKey: ORDER_PROFILE },
        (old) => old && { ...old, phoneProved: true, phoneNumber: phone }
      )
      void queryClient.invalidateQueries({ queryKey: ORDER_PROFILE })
    },
  }
}

export type OrderFlow = ReturnType<typeof useOrderFlow>
