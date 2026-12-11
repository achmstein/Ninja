import { useState } from 'react'
import { useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { VoidDialog } from '@/components/void-dialog'
import { When } from '@/components/when'
import { FINANCE_SOURCE, sourceLabel } from '../format'

type LedgerLine = {
  id: number | string
  label: string
  signed: number | string
  date: string
  note?: string | null
  source: number | string
  recordedBy: string
  /** What the line was worth before it was voided: shown struck through */
  amountWas?: number | string
  voidedAt?: Date | string | null
  voidReason?: string | null
  /** True for a line keyed by hand that can be taken back from here */
  voidable?: boolean
}

/**
 * An account's lines, newest first, each with its label, note, day and
 * where it came from (the till, a receipt, a repeat; a line keyed in by
 * hand says nothing more), and the signed amount on the end. A line keyed
 * by hand can be voided: it stays, struck through, with the reason.
 */
export function LedgerList({
  lines,
  emptyMessage,
  onVoid,
  isVoiding,
}: {
  lines: LedgerLine[]
  emptyMessage: string
  onVoid?: (id: number, reason: string) => Promise<unknown>
  isVoiding?: boolean
}) {
  const t = useT()
  const [voiding, setVoiding] = useState<number | null>(null)

  if (lines.length === 0) {
    return <p className='text-muted-foreground text-sm'>{emptyMessage}</p>
  }

  return (
    <>
      <ul className='divide-y text-sm'>
        {lines.map((line) => {
          const voided = line.voidedAt != null
          const signed = voided ? toNumber(line.amountWas ?? 0) : toNumber(line.signed)
          const from =
            toNumber(line.source) === FINANCE_SOURCE.manual ? '' : sourceLabel(line.source, line.recordedBy, t)
          return (
            <li key={String(line.id)} className='flex items-start justify-between gap-3 py-2'>
              <div className='min-w-0'>
                <div className={cn('font-medium', voided && 'text-muted-foreground line-through')}>
                  {line.label}
                  {line.note && <span className='text-muted-foreground font-normal'> · {line.note}</span>}
                </div>
                <div className='text-muted-foreground text-xs'>
                  <When value={line.date} mode='date' />
                  {from && ` · ${from}`}
                </div>
                {voided && (
                  <div className='text-destructive text-xs'>
                    {t('voidedBecause', { reason: line.voidReason ?? '' })}
                  </div>
                )}
              </div>
              <div className='flex shrink-0 items-center gap-1'>
                <span
                  className={cn(
                    'tabular-nums',
                    voided
                      ? 'text-muted-foreground line-through'
                      : signed > 0
                        ? 'text-success'
                        : 'text-muted-foreground'
                  )}
                >
                  {!voided && (signed > 0 ? '+' : signed < 0 ? '−' : '')}
                  {formatEgp(Math.abs(signed))}
                </span>
                {onVoid && line.voidable && !voided && (
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    className='text-muted-foreground hover:text-destructive h-7 px-2'
                    onClick={() => setVoiding(toNumber(line.id))}
                  >
                    {t('voidAction')}
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      {onVoid && (
        <VoidDialog
          open={voiding != null}
          onOpenChange={(open) => !open && setVoiding(null)}
          title={t('voidLedgerLineQuestion')}
          consequence={t('voidLedgerLineConsequence')}
          confirmText={t('voidAction')}
          isLoading={isVoiding}
          onVoid={(reason) => onVoid(voiding ?? 0, reason)}
        />
      )}
    </>
  )
}
