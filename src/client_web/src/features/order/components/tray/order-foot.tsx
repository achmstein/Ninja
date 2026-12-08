import { useEffect, useRef } from 'react'
import { useT, usePrice } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { pillAction } from '@/components/ui/ninja-sheet'
import {
  keepOrderOpen,
  pretendSend,
  SignInOptions,
  useProfileFields,
  usePhoneSignIn,
  useSignInPreview,
} from '@/features/auth/public'
import { chooseAddress, showDeliveryNote } from '@/features/delivery/public'
import { ScanTableButton } from '@/features/places/public'
import { OnSlab } from './on-slab'
import { StepButton, type StepAction } from './step-button'
import { needsSignIn, type TrayOrder } from './tray-model'

/**
 * The foot of the card, kept in sight over a long order: the button that sends it. A customer who has to
 * sign in first has the ways in here instead, one tap from the order; a delivery short of something
 * keeps the button pressable, and a press shows what is missing (or opens the addresses, with none
 * chosen). An order that cannot be taken here has no foot.
 */
export function OrderFoot({
  order,
  canOrder,
  total,
  onSignIn,
  onProve,
  sendNow = false,
  onSendNow,
}: {
  order: TrayOrder
  canOrder: boolean
  total: number
  /** The sheet turns to its sign-in page */
  onSignIn: () => void
  /** The sheet turns to the page where a signed-in customer's number is proved */
  onProve: () => void
  /** Back from proving the number after Send was pressed: it is pressed again for them */
  sendNow?: boolean
  /** Taken up: the sheet forgets it */
  onSendNow?: () => void
}) {
  const phone = usePhoneSignIn()
  const t = useT()
  const price = usePrice()
  // The preview's pretend sign-in (features/auth/phone-code): the steps were walked, the button is shown
  const previewIn = useSignInPreview((p) => p.signedIn)
  if (!canOrder) return null
  if (order.block === 'table')
    return (
      <OnSlab className='sticky bottom-0 z-10 px-4 pt-2 pb-4'>
        <ScanTableButton className='h-14 w-full rounded-full' />
      </OnSlab>
    )
  // One thing at a time, the order's own first: a delivery with no door yet, or one the branch cannot
  // take (too far, too little), says so on its button before anyone is asked who they are
  const { delivery } = order
  const unsettled = delivery.active && !delivery.ready && delivery.problem !== 'signIn'
  // The ways in are a sheet's own, in its scheme: not the dock's
  if (needsSignIn(order) && !unsettled && !previewIn)
    return (
      // Kept short: the order is what the sheet is for. Where the phone is a way in, one button to the
      // sheet's sign-in page, which has the room for a number and its code; otherwise Google and Apple
      // side by side. For someone sitting in the shop, a quiet line to their table's code
      <div className='bg-background border-foreground/10 sticky bottom-0 z-10 flex flex-col gap-2.5 border-t px-4 pt-3 pb-4'>
        {phone ? (
          <button type='button' className={cn(pillAction, 'h-14 w-full')} onClick={onSignIn}>
            {t(order.block === 'account' ? 'signInToOrder' : 'deliveryNeedsAccount')}
          </button>
        ) : (
          <>
            <p className='text-note text-center font-semibold'>
              {t(order.block === 'account' ? 'signInToOrder' : 'deliveryNeedsAccount')}
            </p>
            <SignInOptions compact onLeave={keepOrderOpen} />
          </>
        )}
        {/* Not for a delivery: whoever has it brought is not at a table */}
        {order.block === 'account' && order.canScan && !order.delivery.active && (
          <div className='text-caption text-muted-foreground -mb-1.5 flex items-center justify-center gap-1'>
            {t('orAtTable')}
            <ScanTableButton className='text-foreground text-caption h-8 w-auto rounded-full bg-transparent px-2 font-semibold underline underline-offset-4 shadow-none hover:bg-transparent' />
          </div>
        )}
      </div>
    )
  return (
    <SendFoot
      order={order}
      total={price(total)}
      pretend={previewIn && order.isGuest}
      onProve={onProve}
      sendNow={sendNow}
      onSendNow={onSendNow}
    />
  )
}

/**
 * Signed in: the button that sends it. An account that still lacks something (a phone; a name, from
 * Apple) is asked for it right here, over the button, where the ways in just stood: the press saves
 * it and sends the order, with no dialog over the sheet.
 */
function SendFoot({
  order,
  total,
  pretend,
  onProve,
  sendNow,
  onSendNow,
}: {
  order: TrayOrder
  total: string
  pretend: boolean
  onProve: () => void
  sendNow: boolean
  onSendNow?: () => void
}) {
  const profile = useProfileFields(order.delivery.active ? order.delivery.address?.phone : null)
  // The preview's pretend Google or Apple: the number is proved first, as for real
  const previewMustProve = useSignInPreview((p) => p.mustProve)
  // The preview is never really signed in, so a delivery still waits on it: the pretend sign-in counts
  const held = order.delivery.active && !order.delivery.ready && !(pretend && order.delivery.problem === 'signIn')
  const press = async () => {
    if (held) {
      if (order.delivery.problem === 'address') chooseAddress()
      else showDeliveryNote()
    } else if (pretend && previewMustProve) onProve()
    else if (pretend) pretendSend()
    // In by Google or Apple, the number not yet shown to be theirs: that first, on its own page
    else if (profile.mustProve) onProve()
    else if (await profile.save()) void order.submit()
  }
  // Signed in, or back from proving the number, on the way to sending: pressed for them once the account
  // has been read. A number still to prove turns to that page (and the order goes when they are back); a
  // name Apple did not give is asked here, and waits for their press
  const stillToProve = pretend ? previewMustProve : profile.mustProve
  const ready = pretend || profile.ready
  const pressed = useRef(false)
  useEffect(() => {
    if (!sendNow || !ready || pressed.current) return
    pressed.current = true
    if (!stillToProve) onSendNow?.()
    void press()
  })
  const action: StepAction = order.isPending || profile.saving ? 'busy' : order.payAhead.online ? 'pay' : 'send'
  return (
    <div className='sticky bottom-0 z-10'>
      {profile.fields && (
        <div className='bg-background border-foreground/10 border-t px-4 pt-3 pb-1'>{profile.fields}</div>
      )}
      <OnSlab className='px-4 pt-2 pb-4'>
        <StepButton action={action} total={total} disabled={order.tableUnconfirmed} held={held} onPress={press} />
      </OnSlab>
    </div>
  )
}
