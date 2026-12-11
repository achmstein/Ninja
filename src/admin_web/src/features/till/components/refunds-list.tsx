import { useEffect, useMemo, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { useTable } from '@tanstack/react-table'
import { Undo2 } from 'lucide-react'
import { type RefundSummary } from '@ninja/api/sales'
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
import { getRefundsOptions } from '../api/queries'
import { useTillWindow } from '../use-till-window'
import { useVoidTillMoney } from '../use-void-till-money'
import { TenderBadge } from './tender-badge'
import { TicketSheet } from './ticket-sheet'

const route = getRouteApi('/_authenticated/till/')

const columnHelper = createAppColumnHelper<RefundSummary>()

type Translate = (key: TranslationKey, params?: TranslateParams) => string

/** Why, as the row's lead line, with the receipt and customer it came off */
function Reason({ refund, t }: { refund: RefundSummary; t: Translate }) {
  return (
    <span className='flex min-w-0 flex-col leading-tight'>
      {refund.reason && (
        <span className={cn('line-clamp-2 whitespace-normal', refund.voidedAt && 'text-muted-foreground line-through')}>
          {refund.reason}
        </span>
      )}
      {refund.voidedAt && (
        <span className='text-destructive text-xs whitespace-normal'>
          {t('voidedBecause', { reason: refund.voidReason ?? '' })}
        </span>
      )}
      <span className='text-muted-foreground truncate text-xs'>
        {t('receiptNumber', { number: toNumber(refund.receiptNumber) })}
        {refund.customerName && ` · ${refund.customerName}`}
      </span>
    </span>
  )
}

function Amount({ refund, t }: { refund: RefundSummary; t: Translate }) {
  return (
    <span className={cn(refund.voidedAt && 'line-through opacity-60')}>
      <Money
        value={-toNumber(refund.amount)}
        tone={refund.voidedAt ? undefined : 'negative'}
        strong
        sub={t('linesCount', { count: toNumber(refund.lineCount) })}
      />
    </span>
  )
}

/**
 * Five things a refund says, grouped by day so a row needs only its time:
 * the credit note and when, why (with the receipt and customer it came
 * off), who gave it, how the money went back, and how much. The shift is
 * on the ticket the row opens. One issued by mistake is voided from its ⋯.
 */
/** Money that went back through the payment provider has left the bank: that one stays */
const canVoid = (refund: RefundSummary) => !refund.voidedAt && refund.tender !== 'Online'

function VoidAction({
  refund,
  t,
  onVoid,
}: {
  refund: RefundSummary
  t: Translate
  onVoid: (refund: RefundSummary) => void
}) {
  return (
    <RowActions
      actions={[
        {
          label: t('voidRefund'),
          icon: Undo2,
          destructive: true,
          hidden: !canVoid(refund),
          onSelect: () => onVoid(refund),
        },
      ]}
    />
  )
}

function getRefundColumns({ t, onVoid }: { t: Translate; onVoid: (refund: RefundSummary) => void }) {
  return columnHelper.columns([
    columnHelper.accessor('number', {
      id: 'number',
      header: t('creditNoteHash'),
      cell: (info) => (
        <div className='flex flex-col leading-tight'>
          <span className='font-medium tabular-nums'>#{toNumber(info.getValue())}</span>
          <When value={info.row.original.refundedAt} mode='time' className='text-muted-foreground text-xs' />
        </div>
      ),
    }),
    // The reason is what a reviewer reads first: give it room to wrap
    columnHelper.accessor('reason', {
      id: 'reason',
      header: t('reason'),
      meta: { className: 'min-w-[16rem]' },
      cell: (info) => <Reason refund={info.row.original} t={t} />,
    }),
    columnHelper.accessor('refundedBy', {
      id: 'by',
      header: t('byColumn'),
      meta: { emphasis: 'muted' },
      cell: (info) => info.getValue(),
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
      cell: (info) => <Amount refund={info.row.original} t={t} />,
    }),
    columnHelper.display({
      id: 'actions',
      meta: { align: 'end' },
      cell: (info) => <VoidAction refund={info.row.original} t={t} onVoid={onVoid} />,
    }),
  ])
}

/** A refund as a phone lists it: why, then the note, time and who; how much over how it went back */
function RefundListRow({
  row,
  t,
  onVoid,
}: {
  row: AppRow<RefundSummary>
  t: Translate
  onVoid: (refund: RefundSummary) => void
}) {
  const refund = row.original
  return (
    <ListRow
      title={
        <span className='whitespace-normal'>
          {refund.reason || t('receiptNumber', { number: toNumber(refund.receiptNumber) })}
        </span>
      }
      meta={
        <>
          <span className='tabular-nums'>#{toNumber(refund.number)}</span>
          <Dot />
          <When value={refund.refundedAt} mode='time' />
          {refund.refundedBy && (
            <>
              <Dot />
              <span className='truncate'>{refund.refundedBy}</span>
            </>
          )}
        </>
      }
      trailing={<Amount refund={refund} t={t} />}
      trailingMeta={
        <span className='flex items-center gap-1'>
          <TenderBadge tender={refund.tender} />
          <VoidAction refund={refund} t={t} onVoid={onVoid} />
        </span>
      }
    />
  )
}

/**
 * Credit notes issued in the report's window, newest first, with the
 * reason in full and the shift each landed in. A row opens the ticket the
 * money went back from, where the refunded lines are listed.
 */
export function RefundsList() {
  const t = useT()
  const locale = useLocale()
  const language = useLanguage((s) => s.language)
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null)
  const [voiding, setVoiding] = useState<RefundSummary | null>(null)
  const { voidRefund, isVoiding } = useVoidTillMoney()
  const { dayWindow, fromIso, toIso } = useTillWindow(search)

  const { pagination, onPaginationChange, ensurePageInRange } = useTableUrlState({
    search,
    navigate,
    pagination: { defaultPageSize: 20 },
    globalFilter: { enabled: false },
  })

  const refundsQuery = useQuery({
    ...getRefundsOptions({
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
    () => getRefundColumns({ t, onVoid: setVoiding }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language]
  )

  const rows = refundsQuery.data?.items ?? []
  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    getRowId: (row) => String(row.id),
    enableSorting: false,
    manualPagination: true,
    rowCount: Number(refundsQuery.data?.totalCount ?? 0),
    state: { pagination },
    onPaginationChange,
  })

  const pageCount = table.getPageCount()
  useEffect(() => {
    if (refundsQuery.data) ensurePageInRange(pageCount)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refundsQuery.data, pageCount])

  return (
    <>
      <div className='flex flex-col gap-4'>
        {refundsQuery.isError ? (
          <ErrorState error={refundsQuery.error} onRetry={() => refundsQuery.refetch()} />
        ) : (
          <>
            <DataTable
              table={table}
              isLoading={refundsQuery.isLoading}
              emptyMessage={t('noRefundsInRange')}
              onRowClick={(row) => setSelectedTicketId(toNumber(row.original.ticketId))}
              groupBy={{
                key: (row) => dayKey(row.refundedAt),
                label: (key) => dayHeading(key, locale, t),
              }}
              mobileRow={(row) => <RefundListRow row={row} t={t} onVoid={setVoiding} />}
            />
            <DataTablePagination table={table} />
          </>
        )}
      </div>

      <VoidDialog
        open={voiding !== null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title={t('voidRefundQuestion', { number: toNumber(voiding?.number) })}
        consequence={t('voidRefundConsequence')}
        isLoading={isVoiding}
        onVoid={(reason) => voidRefund(toNumber(voiding?.id), reason)}
      />

      <TicketSheet
        ticketId={selectedTicketId}
        onOpenChange={(open) => {
          if (!open) setSelectedTicketId(null)
        }}
      />
    </>
  )
}
