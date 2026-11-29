import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { getRealmRoles } from '@/config/oidc-config'
import { ArrowRightLeft, UserPlus, X } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { handleServerError } from '@/lib/handle-server-error'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { CustomerSearch } from '@/features/customer/customer-search'
import { CancelLinesDialog, isCancellable } from '@/features/ticket/cancel-lines-dialog'
import { MoveTargetDialog, type MoveTarget } from '@/features/ticket/move-target-dialog'
import { useBillLines } from './use-bill-lines'
import type { useBillPeople } from './use-bill-people'
import type { useOpenBill } from './use-open-bill'

/** The one customer every given line is for, by name: none when a line is nobody's or there are two */
function oneName(lines: { customerId?: string | null; customerName?: string | null }[]): string | null {
  const names = new Set(lines.map((line) => (line.customerId ? `id:${line.customerId}` : (line.customerName ?? ''))))
  return names.size === 1 && lines[0]?.customerName ? lines[0].customerName : null
}

/**
 * Lines already on a bill, picked to say whose they are, to move to another bill (the till
 * follows them there) or, for an owner, to cancel what the kitchen already has. [selection] and
 * [footer] go to the order panel; [dialogs] are drawn over the screen.
 */
export function useLinePicking({
  ticketId,
  bill,
  people,
  title,
}: {
  ticketId: number | undefined
  bill: ReturnType<typeof useOpenBill>
  people: ReturnType<typeof useBillPeople>
  title: string
}) {
  const t = useT()
  const navigate = useNavigate()
  const auth = useAuth()
  const sent = bill.ticket?.lines ?? []
  // Sent lines being picked: null when they are not
  const [picked, setPicked] = useState<ReadonlySet<number> | null>(null)
  const [moving, setMoving] = useState(false)
  const [naming, setNaming] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  // Another bill: nothing picked on it yet
  useEffect(() => setPicked(null), [ticketId])
  // What is done to lines already on the bill: moved to another bill, or told whose they are
  const billLines = useBillLines(bill.ticket)
  const pickedIds = [...(picked ?? [])]
  const movable = sent.filter((line) => line.source !== 'SessionTime')
  const stopPicking = () => {
    setPicked(null)
    setMoving(false)
    setNaming(false)
    setCancelling(false)
  }
  // An owner may cancel what the kitchen already has, as an owner may void the bill
  const isOwner = getRealmRoles(auth.user).includes('Owner')
  const pickedLines = sent.filter((line) => picked?.has(toNumber(line.id)))
  const canCancel = pickedLines.length > 0 && pickedLines.every(isCancellable)
  /** The picked lines go to another bill; the till follows them there */
  const movePicked = async (target: MoveTarget) => {
    try {
      const to = await billLines.move(pickedIds, target)
      toast.success(t('linesMoved'))
      stopPicking()
      navigate({ to: '/order/$ticketId', params: { ticketId: String(to) } })
    } catch (error) {
      handleServerError(error)
    }
  }
  const togglePicked = (lineId: number) =>
    setPicked((now) => {
      const next = new Set(now ?? [])
      if (next.has(lineId)) next.delete(lineId)
      else next.add(lineId)
      return next
    })

  const footer = picked && (
    // The lines ticked, and what is done with them
    <div className='flex flex-col gap-2'>
      <div className='flex items-center justify-between'>
        <span className='type-detail font-medium'>{t('selectedLinesCount', { count: picked.size })}</span>
        <Button variant='ghost' className='h-10' onClick={stopPicking}>
          {t('cancel')}
        </Button>
      </div>
      {/* Two things can be done with them: say whose they are, or move them (one list of every place they can go) */}
      <div className='grid grid-cols-2 gap-2'>
        <Button
          variant='outline'
          className='h-14 min-w-0 gap-2 text-base'
          disabled={picked.size === 0 || billLines.assigning}
          onClick={() => setNaming(true)}
        >
          <UserPlus className='size-5 shrink-0' />
          {t('assignCustomer')}
        </Button>
        <Button
          className='h-14 min-w-0 gap-2 text-base'
          disabled={picked.size === 0 || billLines.moving}
          onClick={() => setMoving(true)}
        >
          <ArrowRightLeft className='size-5 shrink-0' />
          {t('moveItems')}
        </Button>
      </div>
      {isOwner && (
        <Button
          variant='outline'
          className='text-destructive hover:text-destructive h-14 min-w-0 gap-2 text-base'
          disabled={!canCancel}
          title={picked.size > 0 && !canCancel ? t('cancelNotItems') : undefined}
          onClick={() => setCancelling(true)}
        >
          <X className='size-5 shrink-0' />
          {picked.size > 0
            ? t('cancelItemsCount', { count: pickedLines.reduce((n, line) => n + toNumber(line.qty), 0) })
            : t('cancelItems')}
        </Button>
      )}
    </div>
  )

  const dialogs = (
    <>
      {bill.ticket && (
        <MoveTargetDialog
          open={moving}
          onOpenChange={setMoving}
          ticket={bill.ticket}
          count={pickedIds.length}
          allSelected={pickedIds.length >= movable.length}
          suggestedName={oneName(sent.filter((line) => picked?.has(toNumber(line.id))))}
          isPending={billLines.moving}
          onPick={movePicked}
        />
      )}
      {bill.ticket && (
        <CancelLinesDialog
          ticketId={toNumber(bill.ticket.id)}
          place={title}
          lines={pickedLines}
          open={cancelling}
          onOpenChange={setCancelling}
          onDone={stopPicking}
        />
      )}
      <CustomerSearch
        open={naming}
        onOpenChange={setNaming}
        onPick={(who) => {
          void billLines.assign(pickedIds, who).then((done) => {
            if (!done) return
            // Somebody with an account named on a room's lines is in the room
            people.join(who)
            stopPicking()
          })
        }}
      />
    </>
  )

  return {
    selection: picked ? { chosen: picked, onToggle: togglePicked } : undefined,
    start: () => setPicked(new Set<number>()),
    footer,
    dialogs,
  }
}
