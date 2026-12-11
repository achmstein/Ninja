import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Undo2 } from 'lucide-react'
import { useLocale, useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { formatWhen } from '@/lib/when'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EntitySheet } from '@/components/entity-sheet'
import { StatusChip } from '@/components/status-chip'
import { VoidDialog } from '@/components/void-dialog'
import { VoidedNote } from '@/components/voided-note'
import { getTransferOptions } from '../api/queries'
import { formatQuantity } from '../format'
import { useInventoryActions } from '../use-inventory-actions'

type TransferSheetProps = {
  transferId: number | null
  /** Display name for a branch id, from the public branch list */
  branchName: (id: number | string) => string
  onOpenChange: (open: boolean) => void
}

/** One transfer: which way it went, who sent it, what was in it. Sent wrong, it is voided from here, both ends at once. */
export function TransferSheet({ transferId, branchName, onOpenChange }: TransferSheetProps) {
  const t = useT()
  const locale = useLocale()
  const localized = useLocalized()
  const { data: transfer, isLoading } = useQuery({
    ...getTransferOptions({
      path: { id: transferId ?? 0 },
    }),
    enabled: transferId != null,
  })

  const [voiding, setVoiding] = useState(false)
  const { voidTransfer, isVoiding } = useInventoryActions()
  const voided = transfer?.voidedAt != null

  return (
    <>
      <EntitySheet
        open={transferId != null}
        onOpenChange={onOpenChange}
        title={t('transferHash', { id: toNumber(transfer?.id ?? transferId) })}
        subtitle={transfer ? formatWhen(transfer.sentAt, 'dateTime', locale, t) : undefined}
        status={
          voided && (
            <StatusChip tone='danger' dot={false}>
              {t('voidedLabel')}
            </StatusChip>
          )
        }
        danger={
          transfer &&
          !voided && (
            <Button
              variant='ghost'
              className='text-destructive hover:text-destructive'
              onClick={() => setVoiding(true)}
            >
              <Undo2 />
              {t('voidTransfer')}
            </Button>
          )
        }
      >
        {isLoading || !transfer ? (
          <div className='space-y-3'>
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className='h-12' />
            ))}
          </div>
        ) : (
          <>
            {voided && <VoidedNote by={transfer.voidedBy} at={transfer.voidedAt} reason={transfer.voidReason} />}
            <div className='flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium'>
              {branchName(transfer.fromBranchId)}
              <ArrowRight className='text-muted-foreground h-3.5 w-3.5 shrink-0 rtl:rotate-180' />
              {branchName(transfer.toBranchId)}
            </div>
            {transfer.note && <p className='text-muted-foreground text-sm'>{transfer.note}</p>}
            <div className='divide-y'>
              {transfer.lines.map((line, index) => (
                <div key={`${line.stockItemId}-${index}`} className='flex items-center gap-3 py-2'>
                  <div className='min-w-0 flex-1 truncate text-sm font-medium'>{localized(line.name)}</div>
                  <div className='shrink-0 text-sm tabular-nums'>{formatQuantity(line.quantity, line.unit, t)}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </EntitySheet>

      <VoidDialog
        open={voiding}
        onOpenChange={setVoiding}
        title={t('voidTransferQuestion')}
        consequence={t('voidTransferConsequence')}
        confirmText={t('voidTransfer')}
        isLoading={isVoiding}
        onVoid={(reason) => voidTransfer(toNumber(transfer?.id ?? transferId), reason)}
      />
    </>
  )
}
