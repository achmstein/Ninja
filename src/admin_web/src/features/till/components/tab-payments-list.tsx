import { useEffect, useMemo, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { useTable } from '@tanstack/react-table'
import { Undo2 } from 'lucide-react'
import { type TabPaymentView } from '@ninja/api/sales'
import { useLanguage, useLocale, useT, type TranslateParams, type TranslationKey } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { dayHeading, dayKey } from '@/lib/when'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import {
  DataTable,
  DataTablePagination,
  createAppColumnHelper,
  dataTableFeatures,
  type AppRow,
} from '@/components/data-table'
import { ErrorState } from '@/components/error-state'
import { Dot, ListRow } from '@/components/list-row'
import { Money } from '@/components/money'
import { RowActions } from '@/components/row-actions'
import { VoidDialog } from '@/components/void-dialog'
import { When } from '@/components/when'
import { getTabPaymentsOptions } from '../api/queries'
import { useTillWindow } from '../use-till-window'
import { useVoidTillMoney } from '../use-void-till-money'
import { TenderBadge } from './tender-badge'

const route = getRouteApi('/_authenticated/till/')

const columnHelper = createAppColumnHelper<TabPaymentView>()

type Translate = (key: TranslationKey, params?: TranslateParams) => string

/**
 * Who paid against their tab and how much, grouped by day: the customer
 * (with the slip and time under them), how, and the amount.
 */
type OnVoid = (slip: TabPaymentView) => void

function VoidAction({ slip, t, onVoid }: { slip: TabPaymentView; t: Translate; onVoid: OnVoid }) {
  return (
    <RowActions
      actions={[
        {
          label: t('voidTabPayment'),
          icon: Undo2,
          destructive: true,
          hidden: slip.voidedAt != null,
          onSelect: () => onVoid(slip),
        },
      ]}
    />
  )
}

function SlipAmount({ slip }: { slip: TabPaymentView }) {
  return (
    <span className={cn(slip.voidedAt && 'line-through opacity-60')}>
      <Money value={slip.amount} strong />
    </span>
  )
}

function getTabPaymentColumns({ t, onVoid }: { t: Translate; onVoid: OnVoid }) {
  return columnHelper.columns([
    columnHelper.accessor('customerName', {
      id: 'customer',
      header: t('customer'),
      cell: (info) => (
        <div className='flex flex-col leading-tight'>
          <span className={cn('font-medium', info.row.original.voidedAt && 'text-muted-foreground line-through')}>
            {info.getValue() || t('customer')}
          </span>
          <span className='text-muted-foreground text-xs tabular-nums'>
            #{toNumber(info.row.original.number)} · <When value={info.row.original.recordedAt} mode='time' />
          </span>
          {info.row.original.voidedAt && (
            <span className='text-destructive text-xs'>
              {t('voidedBecause', { reason: info.row.original.voidReason ?? '' })}
            </span>
          )}
        </div>
      ),
    }),
    columnHelper.accessor('tender', {
      id: 'tender',
      header: t('tender'),
      cell: (info) => <TenderBadge tender={info.getValue()} />,
    }),
    columnHelper.accessor('amount', {
      meta: { align: 'end' },
      id: 'amount',
      header: t('amount'),
      cell: (info) => <SlipAmount slip={info.row.original} />,
    }),
    columnHelper.display({
      id: 'actions',
      meta: { align: 'end' },
      cell: (info) => <VoidAction slip={info.row.original} t={t} onVoid={onVoid} />,
    }),
  ])
}

function TabPaymentListRow({ row, t, onVoid }: { row: AppRow<TabPaymentView>; t: Translate; onVoid: OnVoid }) {
  const slip = row.original
  return (
    <ListRow
      title={slip.customerName || t('customer')}
      meta={
        <>
          <span className='tabular-nums'>#{toNumber(slip.number)}</span>
          <Dot />
          <When value={slip.recordedAt} mode='time' />
        </>
      }
      trailing={<SlipAmount slip={slip} />}
      trailingMeta={
        <span className='flex items-center gap-1'>
          <TenderBadge tender={slip.tender} />
          <VoidAction slip={slip} t={t} onVoid={onVoid} />
        </span>
      }
    />
  )
}

/**
 * Every tab payment taken in the report's window — money a customer paid
 * against their account, not a sale. A handful a day, so no filters.
 */
export function TabPaymentsList() {
  const t = useT()
  const locale = useLocale()
  const language = useLanguage((s) => s.language)
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { dayWindow, fromIso, toIso } = useTillWindow(search)
  const [voiding, setVoiding] = useState<TabPaymentView | null>(null)
  const { voidTabPayment, isVoiding } = useVoidTillMoney()

  const { pagination, onPaginationChange, ensurePageInRange } = useTableUrlState({
    search,
    navigate,
    pagination: { defaultPageSize: 20 },
    globalFilter: { enabled: false },
  })

  const slipsQuery = useQuery({
    ...getTabPaymentsOptions({
      query: {
        from: fromIso,
        to: toIso,
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
      },
    }),
    enabled: dayWindow !== null,
    placeholderData: keepPreviousData,
  })

  const columns = useMemo(
    () => getTabPaymentColumns({ t, onVoid: setVoiding }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language]
  )

  const rows = slipsQuery.data?.items ?? []
  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    getRowId: (row) => String(row.id),
    enableSorting: false,
    manualPagination: true,
    manualFiltering: true,
    rowCount: Number(slipsQuery.data?.totalCount ?? 0),
    state: { pagination },
    onPaginationChange,
  })

  const pageCount = table.getPageCount()
  useEffect(() => {
    if (slipsQuery.data) ensurePageInRange(pageCount)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slipsQuery.data, pageCount])

  return (
    <div className='flex flex-col gap-4'>
      {slipsQuery.isError ? (
        <ErrorState error={slipsQuery.error} onRetry={() => slipsQuery.refetch()} />
      ) : (
        <>
          <DataTable
            table={table}
            isLoading={slipsQuery.isLoading}
            emptyMessage={t('noTabPaymentsInRange')}
            groupBy={{
              key: (row) => dayKey(row.recordedAt),
              label: (key) => dayHeading(key, locale, t),
            }}
            mobileRow={(row) => <TabPaymentListRow row={row} t={t} onVoid={setVoiding} />}
          />
          <DataTablePagination table={table} />
        </>
      )}
      <VoidDialog
        open={voiding !== null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title={t('voidTabPaymentQuestion')}
        consequence={t('voidTabPaymentConsequence')}
        isLoading={isVoiding}
        onVoid={(reason) => voidTabPayment(toNumber(voiding?.id), reason)}
      />
    </div>
  )
}
