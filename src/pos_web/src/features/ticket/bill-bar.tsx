import { ArrowRightLeft, Loader2, Printer, Undo2, UserPlus } from 'lucide-react'
import type { StayViewModel } from '@ninja/api/spaces'
import { Button } from '@ninja/ui/button'
import { useT } from '@/lib/i18n'
import { useMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { TimeSoFar } from '@/features/places/public'

// Side by side in the bar, every action the main action's height; the main one wide
// enough to be the obvious one
const actionClass = (main = false) =>
  cn(
    'h-14 gap-2 max-sm:min-w-0 max-sm:flex-1 max-sm:px-3 max-sm:text-base',
    main ? 'min-w-60 px-6 text-lg' : 'min-w-40 px-5 text-base'
  )

export type BillBarMode =
  | { kind: 'voided' }
  | { kind: 'settled'; canRefund: boolean; onPrint: () => void; onRefund: () => void }
  | {
      kind: 'choosing'
      noneChosen: boolean
      assignPending: boolean
      movePending: boolean
      onAssign: () => void
      onMove: () => void
    }
  | { kind: 'open'; settleDisabled: boolean; confirming: boolean; onSettle: () => void }

/**
 * The bar across every bill's foot, room or table alike: the money at the start, and at
 * the end what is done with the bill: Settle; while lines are picked, where they go;
 * once paid, Print and an owner's Refund. A phone puts several actions on a row of their
 * own.
 */
export function BillBar({
  choosing,
  selectedCount,
  onBreakdown,
  total,
  discount,
  discountPercent,
  online,
  runningStay,
  mode,
}: {
  choosing: boolean
  selectedCount: number
  /** The bill's parts are one tap away; null when it has none */
  onBreakdown: (() => void) | null
  total: number | string | null | undefined
  /** The discount on the bill; null when there is none */
  discount: number | string | null
  discountPercent: number | null
  /** What guests paid from their phones, while the bill is open; null otherwise */
  online: { paid: number; covered: boolean; remaining: number; pending: boolean; pendingPayer: string | null } | null
  runningStay: StayViewModel | undefined
  mode: BillBarMode
}) {
  const t = useT()
  const money = useMoney()

  return (
    <div className='flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'>
      <div className='min-w-0 flex-1'>
        <div className='flex h-10 items-center gap-1'>
          {/* While lines are picked, how many, where the actions for them are */}
          <span className='text-muted-foreground type-detail truncate'>
            {choosing ? t('selectedLinesCount', { count: selectedCount }) : t('total')}
          </span>
          {onBreakdown && (
            <Button variant='ghost' className='text-muted-foreground h-10 px-2 text-sm' onClick={onBreakdown}>
              {t('breakdown')}
            </Button>
          )}
        </div>
        <div className='type-figure truncate'>{money(total)}</div>
        {discount != null && (
          <div className='type-caption truncate font-medium text-emerald-600 tabular-nums dark:text-emerald-400'>
            {t('discount')} −{money(discount)}
            {discountPercent != null && ` (${discountPercent}%)`}
          </div>
        )}
        {/* Customers paid part (or all) of it from their phones: what the till still takes is the rest */}
        {online && online.paid > 0 && (
          <div className='type-detail truncate font-medium tabular-nums'>
            {online.covered ? t('paidOnlineClosing') : t('remainingAfterOnline', { amount: money(online.remaining) })}
          </div>
        )}
        {online?.pending && (
          <div className='type-caption flex items-center gap-1 text-amber-600 dark:text-amber-500'>
            <Loader2 className='size-3 animate-spin' />
            {online.pendingPayer ? t('payingOnlineNamed', { name: online.pendingPayer }) : t('payingOnline')}
          </div>
        )}
        {runningStay && (
          <div className='text-muted-foreground type-caption truncate tabular-nums'>
            + {t('timeSoFar')} ≈ <TimeSoFar stay={runningStay} />
          </div>
        )}
      </div>

      {mode.kind === 'voided' ? null : mode.kind === 'settled' ? (
        <div className='flex gap-2 max-sm:w-full'>
          <Button size='lg' className={actionClass(true)} onClick={mode.onPrint}>
            <Printer className='size-5' />
            {t('print')}
          </Button>
          {/* Owner-only, like void: money goes back, so an owner says so. Gone once the
              whole receipt has been credited. */}
          {mode.canRefund && (
            <Button
              size='lg'
              variant='outline'
              className={cn(actionClass(), 'text-destructive hover:text-destructive')}
              onClick={mode.onRefund}
            >
              <Undo2 className='size-5' />
              {t('refundTicket')}
            </Button>
          )}
        </div>
      ) : mode.kind === 'choosing' ? (
        <div className='flex gap-2 max-sm:grid max-sm:w-full max-sm:grid-cols-2'>
          <Button
            variant='outline'
            size='lg'
            className={cn(actionClass(), 'max-sm:col-span-2')}
            disabled={mode.noneChosen || mode.assignPending}
            onClick={mode.onAssign}
          >
            <UserPlus className='size-5' />
            {t('assignCustomer')}
          </Button>
          <Button
            size='lg'
            className={actionClass(true)}
            disabled={mode.noneChosen || mode.movePending}
            onClick={mode.onMove}
          >
            {mode.movePending ? <Loader2 className='size-5 animate-spin' /> : <ArrowRightLeft className='size-5' />}
            {t('moveItems')}
          </Button>
        </div>
      ) : (
        <Button size='lg' className={actionClass(true)} disabled={mode.settleDisabled} onClick={mode.onSettle}>
          {mode.confirming ? (
            <>
              <Loader2 className='size-5 animate-spin' />
              {t('confirming')}
            </>
          ) : (
            t('settleAction')
          )}
        </Button>
      )}
    </div>
  )
}
