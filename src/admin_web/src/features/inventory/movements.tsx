import { useEffect, useMemo, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { useTable } from '@tanstack/react-table'
import { X } from 'lucide-react'
import { type MovementView } from '@ninja/api/inventory'
import { useLanguage, useLocale, useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { type RangeKey } from '@/lib/search-schemas'
import { cn } from '@/lib/utils'
import { dayHeading, dayKey } from '@/lib/when'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { Button } from '@/components/ui/button'
import { Combobox } from '@/components/combobox'
import { DataTable, DataTablePagination, dataTableFeatures } from '@/components/data-table'
import { DateRangePicker } from '@/components/date-range-picker'
import { ListRow } from '@/components/list-row'
import { VoidDialog } from '@/components/void-dialog'
import { When } from '@/components/when'
import { useTillWindow } from '@/features/till/public'
import { getStockMovementsOptions } from './api/queries'
import { MovementTypeBadge } from './components/movement-type-badge'
import { formatSignedQuantity, movementTypeKeys, MOVEMENT_TYPE_VALUES } from './format'
import { HistoryPage } from './history-page'
import { getMovementColumns, isVoidable, movementTime } from './movement-columns'
import { stockItemsQueryOptions, toStockItemOptions } from './queries'
import { useInventoryActions } from './use-inventory-actions'

const route = getRouteApi('/_authenticated/inventory/history/')

// Calendar days in the URL, sent as the local day's bounds
/** The branch's stock ledger, filterable by item and date; the stock table links here per item. */
export function Movements() {
  const t = useT()
  const locale = useLocale()
  const localized = useLocalized()
  const language = useLanguage((s) => s.language)
  const search = route.useSearch()
  const [voiding, setVoiding] = useState<MovementView | null>(null)
  const { voidMovement, isVoiding } = useInventoryActions()
  const navigate = route.useNavigate()
  // Everything by default; a preset or custom days narrow it to business days
  const { dayWindow, isAll, ready, fromIso, toIso } = useTillWindow(search, {
    defaultPreset: 'all',
  })

  const { pagination, onPaginationChange, ensurePageInRange } = useTableUrlState({
    search,
    navigate,
    pagination: { defaultPageSize: 20 },
    globalFilter: { enabled: false },
  })

  // Retired items keep their history, so the picker lists them too
  const { data: items = [] } = useQuery(stockItemsQueryOptions(true))

  const query = useQuery({
    ...getStockMovementsOptions({
      query: {
        stockItemId: search.stockItemId,
        type: search.type,
        from: isAll ? undefined : fromIso,
        to: isAll ? undefined : toIso,
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
      },
    }),
    placeholderData: keepPreviousData,
    enabled: ready,
  })

  const columns = useMemo(
    () => getMovementColumns({ t, localized, locale, onVoid: setVoiding }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: query.data?.items ?? [],
    columns,
    getRowId: (row) => String(row.id),
    enableSorting: false,
    manualPagination: true,
    rowCount: Number(query.data?.totalCount ?? 0),
    state: { pagination },
    onPaginationChange,
  })

  const pageCount = table.getPageCount()
  useEffect(() => {
    if (query.data) ensurePageInRange(pageCount)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data, pageCount])

  const patchSearch = (next: { stockItemId?: number; type?: number; range?: RangeKey; from?: string; to?: string }) =>
    navigate({
      search: (prev) => ({ ...prev, page: undefined, ...next }),
    })

  const isFiltered = search.stockItemId != null || search.type != null || !isAll

  return (
    <>
      <HistoryPage tab='movements'>
        <div className='flex flex-wrap items-center gap-2'>
          <Combobox
            value={search.stockItemId != null ? String(search.stockItemId) : null}
            onChange={(value) => patchSearch({ stockItemId: value ? Number(value) : undefined })}
            options={toStockItemOptions(items, localized, t)}
            placeholder={t('allItems')}
            clearLabel={t('allItems')}
            className='w-[240px]'
          />
          <Combobox
            value={search.type != null ? String(search.type) : null}
            onChange={(value) => patchSearch({ type: value ? Number(value) : undefined })}
            options={MOVEMENT_TYPE_VALUES.map(({ value, name }) => ({
              value: String(value),
              label: t(movementTypeKeys[name]),
            }))}
            placeholder={t('allTypes')}
            clearLabel={t('allTypes')}
            className='w-[180px]'
          />
          <DateRangePicker search={search} dayWindow={dayWindow} defaultPreset='all' onChange={patchSearch} />
          {isFiltered && (
            <Button
              variant='ghost'
              size='sm'
              className='px-2 lg:px-3'
              onClick={() =>
                patchSearch({
                  stockItemId: undefined,
                  type: undefined,
                  range: undefined,
                  from: undefined,
                  to: undefined,
                })
              }
            >
              {t('clearFilters')}
              <X />
            </Button>
          )}
        </div>

        <DataTable
          table={table}
          groupBy={{
            key: (row) => dayKey(movementTime(row)),
            label: (key) => dayHeading(key, locale, t),
          }}
          isLoading={query.isLoading}
          emptyMessage={t('noStockMovements')}
          mobileRow={({ original: m }) => {
            const quantity = toNumber(m.quantity)
            return (
              <ListRow
                title={localized(m.stockItemName)}
                meta={
                  <>
                    <MovementTypeBadge type={m.type} />
                    <When value={movementTime(m)} mode='time' />
                  </>
                }
                trailing={
                  <span className='flex items-center gap-1'>
                    <span
                      className={cn(
                        quantity < 0 && 'text-destructive',
                        quantity > 0 && 'text-success',
                        m.isVoid && 'text-muted-foreground line-through'
                      )}
                    >
                      {formatSignedQuantity(quantity, m.unit, t)}
                    </span>
                    {isVoidable(m) && (
                      <Button
                        variant='ghost'
                        size='sm'
                        className='text-muted-foreground h-7 px-2'
                        onClick={() => setVoiding(m)}
                      >
                        {t('voidAction')}
                      </Button>
                    )}
                  </span>
                }
              />
            )
          }}
        />

        <DataTablePagination table={table} />
      </HistoryPage>

      <VoidDialog
        open={voiding != null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title={t('voidMovementQuestion')}
        consequence={t('voidMovementConsequence')}
        confirmText={t('voidAction')}
        isLoading={isVoiding}
        onVoid={(reason) => voidMovement(toNumber(voiding?.id), reason)}
      />
    </>
  )
}
