import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { isOwner } from '@/config/oidc-config'
import {
  ArrowLeftRight,
  ArrowUpDown,
  Boxes,
  ClipboardCheck,
  MoreHorizontal,
  PackagePlus,
  Plus,
  RefreshCw,
  Search,
  TriangleAlert,
} from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { type StockLevelView } from '@ninja/api/inventory'
import { useAllowedBranches } from '@ninja/web-core/branches'
import { useLocalized, useT, type TranslationKey } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/page-header'
import { ReceiveDialog } from './components/receive-dialog'
import { StockItemDialog } from './components/stock-item-dialog'
import { StockItemPanel } from './components/stock-item-panel'
import { StockStats } from './components/stock-stats'
import { TransferDialog } from './components/transfer-dialog'
import { stockLevelsQueryOptions } from './queries'
import { CountMode, StockRow } from './stock-parts'
import { sortLevels, stockSorts, type StockSort } from './stock-sort'
import { StockTabs } from './stock-tabs'
import { useInventoryActions } from './use-inventory-actions'

const route = getRouteApi('/_authenticated/inventory/')

const NO_LEVELS: StockLevelView[] = []

const sortLabels: Record<StockSort, TranslationKey> = {
  low: 'stockSortLow',
  daysLeft: 'stockSortDaysLeft',
  value: 'stockSortValue',
  name: 'name',
}

// The list's columns where there is room for them: the item, then what is on
// hand, how long it lasts, where its warning line sits, its cost and its worth
export const COLUMNS = 'md:grid md:grid-cols-[minmax(0,1fr)_8rem_7rem_8rem_7rem_7rem] md:gap-4'

/**
 * The branch's stock as one list across the page: every item with what is
 * on hand, how many days it lasts, its reorder level, cost and worth, low
 * ones first unless sorted otherwise. An item opens as a page of its own.
 * Counting turns the list into a checklist you walk with the tablet;
 * receiving keeps the invoice dialog.
 */
export function Stock() {
  const t = useT()
  const localized = useLocalized()
  const auth = useAuth()
  const owner = isOwner(auth.user)
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { branches } = useAllowedBranches()
  const { rebuildLevels, isPending } = useInventoryActions()

  const [receiveFor, setReceiveFor] = useState<number | null | undefined>(undefined)
  const [transferOpen, setTransferOpen] = useState(false)
  const [newItemOpen, setNewItemOpen] = useState(false)
  const [rebuildOpen, setRebuildOpen] = useState(false)
  const [counting, setCounting] = useState(false)

  // One fetch for everything; retired items are hidden client-side unless asked for
  const levelsQuery = useQuery(stockLevelsQueryOptions({ includeRetired: true }))
  const levels = levelsQuery.data ?? NO_LEVELS
  const active = useMemo(() => levels.filter((l) => l.isActive), [levels])

  const lowCount = useMemo(() => active.filter((l) => l.isLow).length, [active])

  const sort = search.sort ?? 'low'
  const visible = useMemo(() => {
    const q = (search.q ?? '').trim().toLowerCase()
    return sortLevels(
      levels
        .filter((l) => l.isActive || search.retired)
        .filter((l) => !search.low || l.isLow)
        .filter(
          (l) => !q || (l.name?.en ?? '').toLowerCase().includes(q) || (l.name?.ar ?? '').toLowerCase().includes(q)
        ),
      sort,
      (l) => localized(l.name)
    )
  }, [levels, search.q, search.low, search.retired, sort, localized])

  const selected = levels.find((l) => toNumber(l.stockItemId) === search.item)

  const select = (item: number | undefined) => navigate({ search: (prev) => ({ ...prev, item }) })

  const setQuery = (q: string) =>
    navigate({
      search: (prev) => ({ ...prev, q: q || undefined }),
      replace: true,
    })

  return (
    <>
      <Main fixed>
        {selected ? (
          // One item is the whole page
          <StockItemPanel
            key={String(selected.stockItemId)}
            level={selected}
            onBack={() => select(undefined)}
            onReceive={() => setReceiveFor(toNumber(selected.stockItemId))}
          />
        ) : search.item != null && levelsQuery.isLoading ? (
          <div className='space-y-3'>
            <Skeleton className='h-8 w-56' />
            <Skeleton className='h-24' />
            <Skeleton className='h-48' />
          </div>
        ) : (
          <>
            <PageHeader
              title={t('inventoryStock')}
              actions={
                <>
                  {/* One Receive for the page; the rest is behind More */}
                  <Button size='sm' onClick={() => setReceiveFor(null)} disabled={counting}>
                    <PackagePlus />
                    {t('receiveStock')}
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant='outline' size='icon' className='size-9' aria-label={t('moreActions')}>
                        <MoreHorizontal className='h-4 w-4' />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                      {/* A count has its own Cancel and Save on the page */}
                      <DropdownMenuItem disabled={counting} onClick={() => setCounting(true)}>
                        <ClipboardCheck className='h-4 w-4' />
                        {t('countStock')}
                      </DropdownMenuItem>
                      {branches.length > 1 && (
                        <DropdownMenuItem disabled={counting} onClick={() => setTransferOpen(true)}>
                          <ArrowLeftRight className='h-4 w-4' />
                          {t('transferStock')}
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setNewItemOpen(true)}>
                        <Plus className='h-4 w-4' />
                        {t('newStockItem')}
                      </DropdownMenuItem>
                      <DropdownMenuCheckboxItem
                        checked={!!search.retired}
                        onCheckedChange={(checked) =>
                          navigate({
                            search: (prev) => ({
                              ...prev,
                              retired: checked ? true : undefined,
                            }),
                          })
                        }
                      >
                        {t('showRetired')}
                      </DropdownMenuCheckboxItem>
                      {owner && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => setRebuildOpen(true)}>
                            <RefreshCw className='h-4 w-4' />
                            {t('rebuildLevels')}
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              }
            >
              <StockTabs value='stock' />
              <StockStats levels={active} />
            </PageHeader>

            {counting ? (
              <CountMode
                levels={visible.filter((l) => l.isActive)}
                total={active.length}
                query={search.q ?? ''}
                onQueryChange={setQuery}
                onDone={() => setCounting(false)}
              />
            ) : (
              <>
                <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
                  <div className='relative w-full sm:w-72'>
                    <Search className='text-muted-foreground pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2' />
                    <Input
                      value={search.q ?? ''}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t('searchStockPlaceholder')}
                      className='h-9 ps-8'
                    />
                  </div>
                  <div className='flex flex-1'>
                    <Button
                      variant={search.low ? 'secondary' : 'ghost'}
                      size='sm'
                      aria-pressed={!!search.low}
                      onClick={() =>
                        navigate({
                          search: (prev) => ({
                            ...prev,
                            low: search.low ? undefined : true,
                          }),
                        })
                      }
                    >
                      <TriangleAlert className={cn(lowCount > 0 && 'text-destructive')} />
                      {t('lowItems')}
                      <span className='text-muted-foreground tabular-nums'>{lowCount}</span>
                    </Button>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant='outline' size='sm'>
                        <ArrowUpDown />
                        {t(sortLabels[sort])}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                      <DropdownMenuRadioGroup
                        value={sort}
                        onValueChange={(value) =>
                          navigate({
                            search: (prev) => ({
                              ...prev,
                              sort: value === 'low' ? undefined : (value as StockSort),
                            }),
                          })
                        }
                      >
                        {stockSorts.map((s) => (
                          <DropdownMenuRadioItem key={s} value={s}>
                            {t(sortLabels[s])}
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <section className='bg-card flex min-h-0 flex-1 flex-col rounded-lg border'>
                  {/* The column names, where there is room for columns */}
                  <div
                    className={cn(
                      'text-muted-foreground hidden flex-none items-center border-b px-4 py-2.5 text-xs font-medium',
                      COLUMNS
                    )}
                  >
                    <span>{t('stockItem')}</span>
                    <span className='text-end'>{t('onHand')}</span>
                    <span className='text-end'>{t('daysLeft')}</span>
                    <span className='text-end'>{t('reorderAtColumn')}</span>
                    <span className='text-end'>{t('avgCost')}</span>
                    <span className='text-end'>{t('valueColumn')}</span>
                  </div>
                  {levelsQuery.isError ? (
                    <ErrorState error={levelsQuery.error} onRetry={() => levelsQuery.refetch()} />
                  ) : levelsQuery.isLoading ? (
                    <div className='space-y-2 p-3'>
                      {[...Array(8)].map((_, i) => (
                        <Skeleton key={i} className='h-12 rounded-md' />
                      ))}
                    </div>
                  ) : visible.length === 0 ? (
                    <EmptyState
                      compact
                      icon={Boxes}
                      title={
                        levels.length === 0
                          ? t('noStockLevels')
                          : search.low && !search.q
                            ? t('nothingLow')
                            : t('noResults')
                      }
                      action={
                        levels.length === 0 ? (
                          <Button variant='outline' onClick={() => setNewItemOpen(true)}>
                            <Plus />
                            {t('addStockItem')}
                          </Button>
                        ) : undefined
                      }
                    />
                  ) : (
                    <ScrollArea className='min-h-0 flex-1'>
                      {visible.map((level) => (
                        <StockRow key={String(level.stockItemId)} level={level} onOpen={select} />
                      ))}
                    </ScrollArea>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </Main>

      <ReceiveDialog
        open={receiveFor !== undefined}
        onOpenChange={(open) => {
          if (!open) setReceiveFor(undefined)
        }}
        stockItemId={receiveFor}
      />
      <TransferDialog open={transferOpen} onOpenChange={setTransferOpen} />
      <StockItemDialog open={newItemOpen} onOpenChange={setNewItemOpen} item={null} />

      <ConfirmDialog
        open={rebuildOpen}
        onOpenChange={setRebuildOpen}
        title={t('rebuildLevelsQuestion')}
        desc={t('rebuildLevelsDescription')}
        confirmText={t('rebuildLevels')}
        isLoading={isPending}
        handleConfirm={async () => {
          try {
            await rebuildLevels()
            setRebuildOpen(false)
          } catch {
            // toasted by useInventoryActions
          }
        }}
      />
    </>
  )
}
