import { useT, usePrice } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { pillAction } from '@/components/ui/ninja-sheet'
import { keepOrderOpen, SignInOptions, usePhoneSignIn } from '@/features/auth/public'
import { ScanTableButton } from '@/features/places/public'
import { OnSlab } from './on-slab'
import { StepButton, type StepAction } from './step-button'
import type { TrayOrder } from './tray-model'
import type { OrderFlow } from './use-order-flow'

/**
 * The foot of the card, kept in sight over a long order. It shows what the order still needs
 * (order-flow.ts) and nothing more: the table's code, the ways in, or the button that sends it, with
 * what the account lacks asked over that button. What a press does is the flow's (use-order-flow.ts).
 */
export function OrderFoot({ order, total, flow }: { order: TrayOrder; total: number; flow: OrderFlow }) {
  const phone = usePhoneSignIn()
  const t = useT()
  const price = usePrice()
  if (flow.need === 'none') return null
  if (flow.need === 'table')
    return (
      <OnSlab className='sticky bottom-0 z-10 px-4 pt-2 pb-4'>
        <ScanTableButton className='h-14 w-full rounded-full' />
      </OnSlab>
    )
  // The ways in are a sheet's own, in its scheme: not the dock's
  if (flow.need === 'signIn') {
    const why = t(order.block === 'account' ? 'signInToOrder' : 'deliveryNeedsAccount')
    return (
      // Kept short: the order is what the sheet is for. Where the phone is a way in, one button to the
      // sheet's sign-in page, which has the room for a number and its code; otherwise Google and Apple
      // side by side. For someone sitting in the shop, a quiet line to their table's code
      <div className='bg-background border-foreground/10 sticky bottom-0 z-10 flex flex-col gap-2.5 border-t px-4 pt-3 pb-4'>
        {phone ? (
          <button type='button' className={cn(pillAction, 'h-14 w-full')} onClick={flow.press}>
            {why}
          </button>
        ) : (
          <>
            <p className='text-note text-center font-semibold'>{why}</p>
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
  }
  // The button that sends it. A delivery short of something keeps it pressable: the press says what is
  // missing, or opens the addresses with none chosen
  const action: StepAction = flow.busy ? 'busy' : order.payAhead.online ? 'pay' : 'send'
  return (
    <div className='sticky bottom-0 z-10'>
      {flow.fields && <div className='bg-background border-foreground/10 border-t px-4 pt-3 pb-1'>{flow.fields}</div>}
      <OnSlab className='px-4 pt-2 pb-4'>
        <StepButton
          action={action}
          total={price(total)}
          disabled={order.tableUnconfirmed}
          held={flow.need === 'delivery'}
          onPress={flow.press}
        />
      </OnSlab>
    </div>
  )
}
