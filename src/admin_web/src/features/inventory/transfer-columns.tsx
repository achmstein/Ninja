import { ArrowRight } from 'lucide-react'
import { type TransferView } from '@ninja/api/inventory'
import { type TranslateParams, type TranslationKey } from '@/lib/i18n'
import { createAppColumnHelper } from '@/components/data-table'
import { StatusChip } from '@/components/status-chip'
import { When } from '@/components/when'

type Translate = (key: TranslationKey, params?: TranslateParams) => string

type TransferColumnsContext = {
  t: Translate
  locale: string
  /** Display name for a branch id, from the public branch list */
  branchName: (id: number | string) => string
}

const columnHelper = createAppColumnHelper<TransferView>()

/** Transfers, newest first: when, which way, how many lines, and any note. */
export function getTransferColumns({ t, branchName }: TransferColumnsContext) {
  return columnHelper.columns([
    columnHelper.accessor('sentAt', {
      id: 'sentAt',
      header: t('sentAt'),
      cell: (info) => <When value={info.getValue()} />,
    }),
    columnHelper.display({
      id: 'route',
      header: t('fromTo'),
      cell: ({ row }) => (
        <span className='flex items-center gap-1.5 font-medium'>
          {branchName(row.original.fromBranchId)}
          <ArrowRight className='text-muted-foreground h-3.5 w-3.5 shrink-0 rtl:rotate-180' />
          {branchName(row.original.toBranchId)}
          {row.original.voidedAt != null && (
            <StatusChip tone='danger' dot={false}>
              {t('voidedLabel')}
            </StatusChip>
          )}
        </span>
      ),
    }),
    columnHelper.accessor((row) => row.lines.length, {
      meta: { align: 'end' },
      id: 'lines',
      header: () => <div className='text-end'>{t('lines')}</div>,
      cell: (info) => <div className='text-end tabular-nums'>{info.getValue()}</div>,
    }),
    columnHelper.accessor('note', {
      id: 'note',
      header: t('note'),
      cell: (info) => <span className='text-muted-foreground'>{info.getValue()}</span>,
    }),
  ])
}
