import { type PurchaseView } from '@ninja/api/inventory'
import { type TranslateParams, type TranslationKey } from '@/lib/i18n'
import { formatEgp } from '@/lib/money'
import { cn } from '@/lib/utils'
import { createAppColumnHelper } from '@/components/data-table'
import { StatusChip } from '@/components/status-chip'
import { When } from '@/components/when'

type Translate = (key: TranslationKey, params?: TranslateParams) => string

type PurchaseColumnsContext = {
  t: Translate
  locale: string
}

const columnHelper = createAppColumnHelper<PurchaseView>()

/** Deliveries, newest first: when, from whom, how many lines, the bill. */
export function getPurchaseColumns({ t }: PurchaseColumnsContext) {
  return columnHelper.columns([
    columnHelper.accessor('receivedAt', {
      id: 'receivedAt',
      header: t('receivedAt'),
      cell: (info) => <When value={info.getValue()} />,
    }),
    columnHelper.accessor('supplier', {
      id: 'supplier',
      header: t('supplier'),
      cell: (info) => (
        <span className='flex items-center gap-2 font-medium'>
          {info.getValue()}
          {info.row.original.voidedAt != null && (
            <StatusChip tone='danger' dot={false}>
              {t('voidedLabel')}
            </StatusChip>
          )}
        </span>
      ),
    }),
    columnHelper.accessor('invoiceRef', {
      id: 'invoiceRef',
      header: t('invoiceRef'),
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor((row) => row.lines.length, {
      meta: { align: 'end' },
      id: 'lines',
      header: () => <div className='text-end'>{t('lines')}</div>,
      cell: (info) => <div className='text-end tabular-nums'>{info.getValue()}</div>,
    }),
    columnHelper.accessor('total', {
      meta: { align: 'end' },
      id: 'total',
      header: () => <div className='text-end'>{t('total')}</div>,
      cell: (info) => (
        <div className={cn('text-end font-medium tabular-nums', info.row.original.voidedAt != null && 'line-through')}>
          {formatEgp(info.getValue())}
        </div>
      ),
    }),
  ])
}
