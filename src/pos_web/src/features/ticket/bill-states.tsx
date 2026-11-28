import { Link } from '@tanstack/react-router'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/confirm-dialog'

/** The bill while it loads: title, then bill lines (name and amount), then a total, the ticket's shape */
export function BillSkeleton() {
  return (
    <div className='mx-auto flex max-w-3xl flex-col gap-4 p-4'>
      <Skeleton className='h-10 w-56' />
      <div className='bg-card flex flex-col gap-4 rounded-xl border p-4'>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className='flex items-center justify-between gap-3'>
            <Skeleton className='h-4 w-1/2' />
            <Skeleton className='h-4 w-14' />
          </div>
        ))}
        <div className='mt-2 flex items-center justify-between gap-3 border-t pt-3'>
          <Skeleton className='h-5 w-20' />
          <Skeleton className='h-5 w-20' />
        </div>
      </div>
    </div>
  )
}

/** No such bill: the way back to where the cashier came from */
export function BillNotFound({ backTo }: { backTo: '/' | '/receipts' }) {
  const t = useT()
  return (
    <div className='flex flex-col items-center gap-4 py-24'>
      <p className='text-muted-foreground type-body'>{t('ticketNotFound')}</p>
      <Button asChild size='lg'>
        <Link to={backTo}>{backTo === '/' ? t('backToFloor') : t('goBack')}</Link>
      </Button>
    </div>
  )
}

/**
 * The guards before Settle and Void. An order still waiting can be settled past (it may
 * be stale); a running session cannot: its time is not on the bill yet, so the only way
 * forward is to end it. Same for Void, server-enforced too: time that has not landed yet
 * is money, and a void would write it off unseen.
 */
export function BillGuards({
  pendingOpen,
  onPendingOpenChange,
  onSettleAnyway,
  settleSessionOpen,
  onSettleSessionOpenChange,
  voidSessionOpen,
  onVoidSessionOpenChange,
  onEndSession,
}: {
  pendingOpen: boolean
  onPendingOpenChange: (open: boolean) => void
  onSettleAnyway: () => void
  settleSessionOpen: boolean
  onSettleSessionOpenChange: (open: boolean) => void
  voidSessionOpen: boolean
  onVoidSessionOpenChange: (open: boolean) => void
  onEndSession: () => void
}) {
  const t = useT()
  return (
    <>
      <ConfirmDialog
        open={pendingOpen}
        onOpenChange={onPendingOpenChange}
        title={t('settleWithPendingTitle')}
        cancelLabel={t('goBack')}
        actionLabel={t('settleAnyway')}
        destructive
        onAction={onSettleAnyway}
      />
      <ConfirmDialog
        open={settleSessionOpen}
        onOpenChange={onSettleSessionOpenChange}
        title={t('settleWithSessionTitle')}
        cancelLabel={t('goBack')}
        actionLabel={t('endSessionButton')}
        destructive
        onAction={onEndSession}
      />
      <ConfirmDialog
        open={voidSessionOpen}
        onOpenChange={onVoidSessionOpenChange}
        title={t('voidWithSessionTitle')}
        cancelLabel={t('goBack')}
        actionLabel={t('endSessionButton')}
        destructive
        onAction={onEndSession}
      />
    </>
  )
}
