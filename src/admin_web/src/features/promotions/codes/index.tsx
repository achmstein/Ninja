import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTable } from '@tanstack/react-table'
import { Plus, Trash2 } from 'lucide-react'
import { type PromoCodeDto } from '@ninja/api/catalog'
import { Switch } from '@ninja/ui/switch'
import { formatDay } from '@/lib/business-day'
import { useLocale, useT } from '@/lib/i18n'
import { formatEgp } from '@/lib/money'
import { toast } from '@/lib/toast'
import { formatWhen } from '@/lib/when'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { createAppColumnHelper, DataTable, dataTableFeatures } from '@/components/data-table'
import { ErrorState } from '@/components/error-state'
import { Main } from '@/components/layout/main'
import { Dot, ListRow } from '@/components/list-row'
import { PageHeader } from '@/components/page-header'
import { RowActions } from '@/components/row-actions'
import { StatusChip } from '@/components/status-chip'
import { MenuTabs } from '@/features/menu/public'
import { deletePromoMutation, restorePromoMutation, setPromoActiveMutation } from '../api/mutations'
import { listPromosOptions, listPromosQueryKey } from '../api/queries'
import { PromoDialog } from './components/promo-dialog'
import { DeletedCodesSheet } from './deleted-codes-sheet'
import { PROMO_KIND } from './promo-kind'

const columnHelper = createAppColumnHelper<PromoCodeDto>()

/**
 * Promo codes customers type at checkout in the app. Catalog quotes and
 * redeems them; the till never sees one (a cashier discounts by hand).
 */
export function PromoCodesManagement() {
  const t = useT()
  const locale = useLocale()
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<PromoCodeDto | null>(null)
  const [deleting, setDeleting] = useState<PromoCodeDto | null>(null)
  const [deletedOpen, setDeletedOpen] = useState(false)

  const promosQuery = useQuery(listPromosOptions())
  const promos = useMemo(() => promosQuery.data ?? [], [promosQuery.data])

  const invalidate = () => queryClient.invalidateQueries({ queryKey: listPromosQueryKey() })

  const setActive = useMutation({
    ...setPromoActiveMutation(),
    onSuccess: invalidate,
    onError: () => toast.error(t('failedToSavePromo')),
  })

  // Deleting moves it to the Deleted list, so the toast can take it back
  const restore = useMutation({
    ...restorePromoMutation(),
    onSuccess: () => {
      invalidate()
      toast.success(t('restored'))
    },
    onError: () => toast.error(t('failedToRestore')),
  })
  const remove = useMutation({
    ...deletePromoMutation(),
    onSuccess: (_data, variables) => {
      invalidate()
      toast.success(t('promoDeleted'), {
        action: { label: t('undo'), onClick: () => restore.mutate({ path: variables.path }) },
      })
      setDeleting(null)
    },
    onError: () => toast.error(t('failedToSavePromo')),
  })

  const day = (iso: string) => formatWhen(iso, 'date', locale, t)
  // The window ends when the day after its last day begins; show the last day
  const lastDay = (endsAt: string) => {
    const end = new Date(endsAt)
    end.setDate(end.getDate() - 1)
    return day(formatDay(end))
  }

  const discountOf = (p: PromoCodeDto) =>
    [
      Number(p.kind) === PROMO_KIND.percent ? `${Number(p.value)}%` : formatEgp(p.value),
      p.minSubtotal != null && `${t('minimumOrder')} ${formatEgp(p.minSubtotal)}`,
    ]
      .filter(Boolean)
      .join(' · ')

  const windowOf = (p: PromoCodeDto) =>
    !p.startsAt && !p.endsAt
      ? t('always')
      : `${p.startsAt ? day(p.startsAt) : ''}${p.startsAt && p.endsAt ? ' – ' : ''}${p.endsAt ? lastDay(p.endsAt) : ''}`

  /** Outside its days, a code is switched on and still takes nothing: say so */
  const stateOf = (p: PromoCodeDto) => {
    const now = Date.now()
    if (p.endsAt && new Date(p.endsAt).getTime() <= now) return <StatusChip tone='muted'>{t('promoEnded')}</StatusChip>
    if (p.startsAt && new Date(p.startsAt).getTime() > now)
      return <StatusChip tone='info'>{t('promoScheduled')}</StatusChip>
    if (p.maxUses != null && Number(p.uses) >= Number(p.maxUses))
      return <StatusChip tone='muted'>{t('promoUsedUp')}</StatusChip>
    return null
  }

  const activeSwitch = (p: PromoCodeDto) => (
    <Switch
      checked={p.isActive}
      disabled={setActive.isPending}
      aria-label={p.code}
      onClick={(e) => e.stopPropagation()}
      onCheckedChange={(isActive) =>
        setActive.mutate({
          path: { id: Number(p.id) },
          body: { isActive },
        })
      }
    />
  )

  const usesOf = (p: PromoCodeDto) => {
    const uses = Number(p.uses)
    const max = p.maxUses != null ? Number(p.maxUses) : null
    return (
      <div className='flex min-w-24 flex-col gap-1'>
        <span className='text-sm tabular-nums'>
          {uses}
          {max != null && <span className='text-muted-foreground'> / {max}</span>}
        </span>
        {max != null && max > 0 && <Progress value={(uses / max) * 100} className='bg-muted h-1' />}
        {p.oncePerCustomer && <span className='text-muted-foreground text-xs'>{t('oncePerCustomer')}</span>}
      </div>
    )
  }

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('code', {
          header: t('promoCode'),
          cell: ({ row }) => (
            <div className='flex flex-col leading-tight'>
              <span className='flex items-center gap-2'>
                <span className='font-mono font-semibold'>{row.original.code}</span>
                {stateOf(row.original)}
              </span>
              <span className='text-muted-foreground text-xs tabular-nums'>{discountOf(row.original)}</span>
            </div>
          ),
        }),
        columnHelper.display({
          id: 'window',
          header: t('validFrom'),
          meta: { emphasis: 'muted' },
          cell: ({ row }) => <span className='tabular-nums'>{windowOf(row.original)}</span>,
        }),
        columnHelper.display({
          id: 'uses',
          header: t('uses'),
          cell: ({ row }) => usesOf(row.original),
        }),
        columnHelper.display({
          id: 'active',
          header: t('active'),
          cell: ({ row }) => activeSwitch(row.original),
          meta: { className: 'w-[80px]' },
        }),
        columnHelper.display({
          id: 'actions',
          header: '',
          cell: ({ row }) => (
            <RowActions
              actions={[
                {
                  label: t('delete'),
                  icon: Trash2,
                  destructive: true,
                  onSelect: () => setDeleting(row.original),
                },
              ]}
            />
          ),
          meta: { className: 'w-[48px]' },
        }),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, setActive.isPending]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: promos,
    columns,
    getRowId: (row) => String(row.id),
    enableSorting: false,
    initialState: {
      pagination: { pageIndex: 0, pageSize: Number.MAX_SAFE_INTEGER },
    },
  })

  return (
    <>
      <Main>
        <PageHeader
          title={t('menu')}
          actions={
            <>
              <Button
                size='sm'
                onClick={() => {
                  setEditing(null)
                  setDialogOpen(true)
                }}
              >
                <Plus />
                {t('newPromoCode')}
              </Button>
              <Button
                variant='outline'
                size='icon'
                className='size-8'
                aria-label={t('deletedList')}
                title={t('deletedList')}
                onClick={() => setDeletedOpen(true)}
              >
                <Trash2 className='h-4 w-4' />
              </Button>
            </>
          }
        >
          <MenuTabs value='offers' />
        </PageHeader>

        {promosQuery.isError ? (
          <ErrorState error={promosQuery.error} onRetry={promosQuery.refetch} />
        ) : (
          <DataTable
            table={table}
            isLoading={promosQuery.isLoading}
            emptyMessage={t('noPromoCodes')}
            onRowClick={(row) => {
              setEditing(row.original)
              setDialogOpen(true)
            }}
            mobileRow={({ original: p }) => (
              <div className='flex items-center gap-3'>
                <ListRow
                  className='flex-1'
                  title={
                    <span className='flex items-center gap-2'>
                      <span className='font-mono font-semibold'>{p.code}</span>
                      {stateOf(p)}
                    </span>
                  }
                  meta={
                    <>
                      <span className='tabular-nums'>{discountOf(p)}</span>
                      <Dot />
                      <span className='tabular-nums'>{windowOf(p)}</span>
                    </>
                  }
                  trailing={
                    <span className='tabular-nums'>
                      {Number(p.uses)}
                      {p.maxUses != null && (
                        <span className='text-muted-foreground font-normal'> / {Number(p.maxUses)}</span>
                      )}
                    </span>
                  }
                />
                {activeSwitch(p)}
              </div>
            )}
          />
        )}
      </Main>

      <PromoDialog open={dialogOpen} onOpenChange={setDialogOpen} promo={editing} />

      {deletedOpen && <DeletedCodesSheet onOpenChange={setDeletedOpen} />}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        destructive
        desc={t('keptInDeletedList')}
        title={t('deletePromoCodeQuestion')}
        confirmText={t('delete')}
        isLoading={remove.isPending}
        handleConfirm={() =>
          deleting &&
          remove.mutate({
            path: { id: Number(deleting.id) },
          })
        }
      />
    </>
  )
}
