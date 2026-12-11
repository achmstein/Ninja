import { type MovementView } from '@ninja/api/inventory'
import { type TranslateParams, type TranslationKey } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { createAppColumnHelper } from '@/components/data-table'
import { StatusChip } from '@/components/status-chip'
import { When } from '@/components/when'
import { MovementTypeBadge } from './components/movement-type-badge'
import { formatSignedQuantity, referenceLabel } from './format'

type Translate = (key: TranslationKey, params?: TranslateParams) => string
type Localized = (text: { en?: string | null; ar?: string | null } | null | undefined) => string

type MovementColumnsContext = {
  t: Translate
  localized: Localized
  locale: string
  /** Opens the void question for a line keyed by hand */
  onVoid: (movement: MovementView) => void
}

/** Waste and adjustments keyed by hand are taken back on their own; the rest go with their paper */
export function isVoidable(m: MovementView): boolean {
  return !m.isVoid && !m.reference && (m.type === 'Waste' || m.type === 'Adjustment')
}

const columnHelper = createAppColumnHelper<MovementView>()

/**
 * When a movement happened: a sale's or a count's own time (an offline
 * sale replayed later still belongs to when it was sold), else when it was
 * posted. Older servers send only the posting time.
 */
export function movementTime(m: MovementView): string {
  return m.occurredAt ?? m.recordedAt
}

/** Posted a minute or more after it happened: the posting time is worth saying */
function postedLater(m: MovementView): boolean {
  return m.occurredAt != null && new Date(m.recordedAt).getTime() - new Date(m.occurredAt).getTime() >= 60_000
}

/**
 * The stock ledger, read under day headings: the time, what moved and
 * why. Six columns; the reference and reason share one cell so the eye
 * lands on item and quantity.
 */
export function getMovementColumns({ t, localized, onVoid }: MovementColumnsContext) {
  return columnHelper.columns([
    columnHelper.accessor((row) => movementTime(row), {
      id: 'recordedAt',
      header: t('time'),
      cell: (info) => (
        <div className='flex flex-col leading-tight'>
          <When value={info.getValue()} mode='time' className='text-muted-foreground' />
          {postedLater(info.row.original) && (
            <span className='text-muted-foreground/80 text-xs'>
              {t('postedAt')} <When value={info.row.original.recordedAt} mode='time' />
            </span>
          )}
        </div>
      ),
      meta: { className: 'w-[88px]' },
    }),
    columnHelper.accessor((row) => localized(row.stockItemName), {
      id: 'item',
      header: t('stockItem'),
      cell: (info) => <span className='font-medium'>{info.getValue()}</span>,
    }),
    columnHelper.accessor('type', {
      id: 'type',
      header: t('type'),
      cell: (info) => (
        <span className='flex items-center gap-1.5'>
          <MovementTypeBadge type={info.getValue()} />
          {info.row.original.isVoid && (
            <StatusChip tone='danger' dot={false}>
              {t('voidedLabel')}
            </StatusChip>
          )}
        </span>
      ),
    }),
    columnHelper.accessor((row) => toNumber(row.quantity), {
      meta: { align: 'end' },
      id: 'quantity',
      header: () => <div className='text-end'>{t('quantity')}</div>,
      cell: ({ row }) => {
        const quantity = toNumber(row.original.quantity)
        return (
          <div
            className={cn(
              'text-end font-medium tabular-nums',
              quantity < 0 && 'text-destructive',
              quantity > 0 && 'text-success',
              row.original.isVoid && 'text-muted-foreground line-through'
            )}
          >
            {formatSignedQuantity(quantity, row.original.unit, t)}
          </div>
        )
      },
    }),
    columnHelper.accessor('unitCost', {
      meta: { align: 'end' },
      id: 'unitCost',
      header: () => <div className='text-end'>{t('unitCost')}</div>,
      cell: (info) => <div className='text-muted-foreground text-end tabular-nums'>{formatEgp(info.getValue())}</div>,
    }),
    columnHelper.accessor((row) => [row.reason, referenceLabel(row.reference, t)].filter(Boolean).join(' '), {
      id: 'details',
      header: t('details'),
      cell: ({ row }) => {
        const { reason, reference } = row.original
        return <span className='text-muted-foreground'>{reason || referenceLabel(reference, t)}</span>
      },
    }),
    columnHelper.display({
      id: 'actions',
      cell: ({ row }) =>
        isVoidable(row.original) && (
          <Button
            variant='ghost'
            size='sm'
            className='text-muted-foreground hover:text-destructive h-7 px-2'
            onClick={() => onVoid(row.original)}
          >
            {t('voidAction')}
          </Button>
        ),
      meta: { className: 'w-[72px]' },
    }),
  ])
}
