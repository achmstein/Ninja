import { useEffect, useMemo, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useTable } from '@tanstack/react-table'
import { getRealmRoles } from '@/config/oidc-config'
import { History } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { staffKey } from '@/api/keys'
import { useLanguage, useT } from '@/lib/i18n'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { Button } from '@/components/ui/button'
import { dataTableFeatures } from '@/components/data-table'
import { Money } from '@/components/money'
import { When } from '@/components/when'
import { customersService } from '@/features/customers/services/customers-service'
import { useBusinessDayOffset, useTillWindow } from '@/features/till/use-till-window'
import { getRiderDeliveriesOptions, getRidersOverviewOptions } from './api/queries'
import { addressLine, isOpenForRider, num, windowTooWide } from './format'
import { CashCell, StageCell, columnHelper, route } from './rider-page'

/** A rider's page: who they are, their deliveries and cash over the period picked, and renaming them */
export function useRiderPage({ userId }: { userId: string }) {
  const t = useT()
  const language = useLanguage((s) => s.language)
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const [timelineOrder, setTimelineOrder] = useState<number | null>(null)

  // The rider as the Riders page has them: served from its cache when it was open
  const tzOffsetMinutes = useBusinessDayOffset()
  const overview = useQuery({
    ...getRidersOverviewOptions({
      query: { tzOffsetMinutes },
    }),
    enabled: tzOffsetMinutes !== undefined,
    refetchInterval: 60_000,
  })
  const rider = overview.data?.find((r) => r.userId === userId)
  const [renaming, setRenaming] = useState(false)
  // The branches the rider works for, as on the Staff page: the owner's to give
  const auth = useAuth()
  const isOwner = getRealmRoles(auth.user).includes('Owner')
  const [choosingBranches, setChoosingBranches] = useState(false)
  // Under the Staff page's key, so saving there or here refreshes both
  const account = useQuery({
    queryKey: staffKey('account', userId),
    queryFn: () => customersService.getCustomer(userId),
    enabled: isOwner,
  })

  // Now: what is still with them, whenever it was given. A window fixed when
  // the page opens, reaching a day ahead, so a delivery given later still
  // falls in it when the hub refreshes the list
  const [nowWindow] = useState(() => {
    const now = Date.now()
    return {
      from: new Date(now - 7 * 86_400_000).toISOString(),
      to: new Date(now + 86_400_000).toISOString(),
    }
  })
  const current = useQuery({
    ...getRiderDeliveriesOptions({
      path: { userId },
      query: {
        from: nowWindow.from,
        to: nowWindow.to,
        page: 1,
        pageSize: 100,
      },
    }),
  })
  const openNow = (current.data?.items ?? []).filter(isOpenForRider)

  // The history's window: the shared picker, by the branch's business days
  const { dayWindow, ready, fromIso, toIso } = useTillWindow(search)
  const tooWide = windowTooWide(dayWindow?.from, dayWindow?.to)

  const { pagination, onPaginationChange, ensurePageInRange } = useTableUrlState({
    search,
    navigate,
    pagination: { defaultPageSize: 20 },
    globalFilter: { enabled: false },
  })

  const history = useQuery({
    ...getRiderDeliveriesOptions({
      path: { userId },
      query: {
        from: fromIso,
        to: toIso,
        page: pagination.pageIndex + 1,
        pageSize: pagination.pageSize,
      },
    }),
    enabled: ready && fromIso !== '' && !tooWide,
    placeholderData: keepPreviousData,
  })
  const rows = history.data?.items ?? []
  const summary = history.data?.summary

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor((row) => num(row.orderNumber), {
          id: 'order',
          header: t('riderOrderCol'),
          cell: ({ row }) => (
            <div className='flex flex-col leading-tight'>
              <span className='font-medium tabular-nums'>#{num(row.original.orderNumber)}</span>
              <span className='text-muted-foreground text-xs'>{row.original.customerName || '—'}</span>
            </div>
          ),
        }),
        columnHelper.accessor((row) => addressLine(row), {
          id: 'address',
          header: t('riderAddressCol'),
          cell: ({ getValue }) => <span className='line-clamp-2 max-w-[16rem] text-sm'>{getValue() || '—'}</span>,
        }),
        columnHelper.accessor('stage', {
          header: t('riderStageCol'),
          cell: ({ row }) => <StageCell row={row.original} />,
        }),
        columnHelper.accessor('assignedAt', {
          header: t('riderGivenCol'),
          cell: ({ row }) => (
            <div className='flex flex-col leading-tight'>
              <When value={row.original.assignedAt} mode='dateTime' />
              {row.original.minutesOutToDelivered != null && (
                <span className='text-muted-foreground text-xs tabular-nums'>
                  {t('riderMinutes', {
                    n: num(row.original.minutesOutToDelivered),
                  })}
                </span>
              )}
            </div>
          ),
        }),
        columnHelper.accessor((row) => num(row.total), {
          id: 'total',
          meta: { align: 'end' },
          header: t('total'),
          cell: ({ row }) => <Money value={row.original.total} strong />,
        }),
        columnHelper.accessor((row) => num(row.cashCollected), {
          id: 'cash',
          meta: { align: 'end' },
          header: t('riderCashCol'),
          cell: ({ row }) => <CashCell row={row.original} />,
        }),
        columnHelper.display({
          id: 'timeline',
          header: () => <span className='sr-only'>{t('riderTimeline')}</span>,
          cell: ({ row }) => (
            <Button
              variant='ghost'
              size='sm'
              onClick={(e) => {
                e.stopPropagation()
                setTimelineOrder(num(row.original.orderNumber))
              }}
            >
              <History />
              {t('riderTimeline')}
            </Button>
          ),
        }),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    getRowId: (row) => String(num(row.orderNumber)),
    enableSorting: false,
    manualPagination: true,
    manualFiltering: true,
    rowCount: num(history.data?.totalCount),
    state: { pagination },
    onPaginationChange,
  })

  const pageCount = table.getPageCount()
  useEffect(() => {
    if (history.data) ensurePageInRange(pageCount)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history.data, pageCount])
  return {
    t,
    language,
    search,
    navigate,
    timelineOrder,
    setTimelineOrder,
    tzOffsetMinutes,
    overview,
    rider,
    renaming,
    setRenaming,
    auth,
    isOwner,
    choosingBranches,
    setChoosingBranches,
    account,
    nowWindow,
    current,
    openNow,
    dayWindow,
    ready,
    fromIso,
    toIso,
    tooWide,
    pagination,
    onPaginationChange,
    ensurePageInRange,
    history,
    rows,
    summary,
    columns,
    table,
    pageCount,
  }
}
