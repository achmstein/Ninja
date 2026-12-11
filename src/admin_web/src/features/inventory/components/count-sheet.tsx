import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CircleCheck, TriangleAlert, Undo2 } from 'lucide-react'
import { useLocale, useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { formatWhen } from '@/lib/when'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { EntitySheet } from '@/components/entity-sheet'
import { StatusChip } from '@/components/status-chip'
import { VoidDialog } from '@/components/void-dialog'
import { VoidedNote } from '@/components/voided-note'
import { getStockCountOptions } from '../api/queries'
import { formatQuantity, formatSignedQuantity } from '../format'
import { useInventoryActions } from '../use-inventory-actions'

type CountSheetProps = {
  countId: number | null
  onOpenChange: (open: boolean) => void
}

/**
 * One stock count, read-only. What a manager wants first is the gaps, so
 * the lines that were off come first with their variance; the ones that
 * matched are folded away behind one line.
 */
export function CountSheet({ countId, onOpenChange }: CountSheetProps) {
  const t = useT()
  const locale = useLocale()
  const localized = useLocalized()
  const [showMatched, setShowMatched] = useState(false)
  const [voiding, setVoiding] = useState(false)
  const { voidCount, isVoiding } = useInventoryActions()
  const { data: count, isLoading } = useQuery({
    ...getStockCountOptions({
      path: { id: countId ?? 0 },
    }),
    enabled: countId != null,
  })

  const voided = count?.voidedAt != null

  const meta = count
    ? [formatWhen(count.countedAt, 'dateTime', locale, t), count.countedBy, count.note].filter(Boolean).join(' · ')
    : ' '

  const off = (count?.lines ?? []).filter((l) => toNumber(l.variance) !== 0)
  const matched = (count?.lines ?? []).filter((l) => toNumber(l.variance) === 0)

  const rows = (lines: typeof off) =>
    lines.map((line) => {
      const variance = toNumber(line.variance)
      return (
        <TableRow key={String(line.stockItemId)}>
          <TableCell className='font-medium'>{localized(line.name)}</TableCell>
          <TableCell className='text-muted-foreground text-end tabular-nums'>
            {formatQuantity(line.expected, line.unit, t)}
          </TableCell>
          <TableCell className='text-end tabular-nums'>{formatQuantity(line.counted, line.unit, t)}</TableCell>
          <TableCell
            className={cn(
              'text-end font-medium tabular-nums',
              variance < 0 && 'text-destructive',
              variance > 0 && 'text-success',
              variance === 0 && 'text-muted-foreground'
            )}
          >
            {formatSignedQuantity(variance, line.unit, t)}
          </TableCell>
        </TableRow>
      )
    })

  return (
    <>
      <EntitySheet
        open={countId != null}
        onOpenChange={onOpenChange}
        title={t('countHash', { id: toNumber(count?.id ?? countId) })}
        subtitle={count ? meta : undefined}
        status={
          voided && (
            <StatusChip tone='danger' dot={false}>
              {t('voidedLabel')}
            </StatusChip>
          )
        }
        danger={
          count &&
          !voided && (
            <Button
              variant='ghost'
              className='text-destructive hover:text-destructive'
              onClick={() => setVoiding(true)}
            >
              <Undo2 />
              {t('voidCount')}
            </Button>
          )
        }
      >
        {isLoading || !count ? (
          <div className='space-y-3'>
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className='h-10' />
            ))}
          </div>
        ) : (
          <>
            {voided && <VoidedNote by={count.voidedBy} at={count.voidedAt} reason={count.voidReason} />}

            {/* The verdict */}
            <div
              className={cn(
                'flex items-center gap-2 text-sm font-medium',
                off.length > 0 ? 'text-destructive' : 'text-success'
              )}
            >
              {off.length > 0 ? <TriangleAlert className='h-4 w-4' /> : <CircleCheck className='h-4 w-4' />}
              {off.length > 0
                ? t('countOffSummary', {
                    off: off.length,
                    total: count.lines.length,
                  })
                : t('countAllMatched', { total: count.lines.length })}
            </div>

            {off.length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('stockItem')}</TableHead>
                    <TableHead className='text-end'>{t('expected')}</TableHead>
                    <TableHead className='text-end'>{t('counted')}</TableHead>
                    <TableHead className='text-end'>{t('variance')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>{rows(off)}</TableBody>
              </Table>
            )}

            {matched.length > 0 && (
              <div className='space-y-2'>
                <Button
                  variant='ghost'
                  size='sm'
                  className='text-muted-foreground -ms-2'
                  onClick={() => setShowMatched((v) => !v)}
                >
                  {showMatched
                    ? t('hideMatchedLines', { count: matched.length })
                    : t('showMatchedLines', { count: matched.length })}
                </Button>
                {showMatched && (
                  <Table>
                    <TableBody>{rows(matched)}</TableBody>
                  </Table>
                )}
              </div>
            )}
          </>
        )}
      </EntitySheet>

      <VoidDialog
        open={voiding}
        onOpenChange={setVoiding}
        title={t('voidCountQuestion')}
        consequence={t('voidCountConsequence')}
        confirmText={t('voidCount')}
        isLoading={isVoiding}
        onVoid={(reason) => voidCount(toNumber(count?.id ?? countId), reason)}
      />
    </>
  )
}
