import { useMemo } from 'react'
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { ArrowUpDown, Search, UserRound, Users } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@ninja/ui/dropdown-menu'
import { Input } from '@ninja/ui/input'
import { infiniteOf } from '@ninja/web-core/query-keys'
import { accountsKey } from '@/api/keys'
import { useFeatures } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { showPhone } from '@/lib/phone'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/page-header'
import { OldBalancesButton } from '@/features/accounts/components/old-balances-dialog'
import { accountsService } from '@/features/accounts/services/accounts-service'
import { useLoyaltyAccounts } from '@/features/loyalty/hooks/use-loyalty'
import { getGuests } from './api/mutations'
import { getGuestsQueryKey } from './api/queries'
import { AddCustomerButton } from './components/counter-customer'
import { CustomerPanel } from './components/customer-panel'
import { CustomerStats } from './components/customer-stats'
import { GuestPanel } from './components/guest-panel'
import { allowedFilter, type CustomerFilter } from './filter'
import { customersKeys, useCustomerCount } from './hooks/use-customers'
import {
  type Column,
  DrawnRows,
  EVERYONE,
  GUESTS_PAGE,
  ListRow,
  MOST_FOUND,
  More,
  STAFF_ROLES,
  columnLabels,
  columnWidths,
  route,
  sortLabels,
} from './index-parts'
import { customersService } from './services/customers-service'
import { sortRows, type CustomerRow, type CustomerSort } from './sort'
import { getCustomerDisplayName } from './types'

/**
 * Customers as one list across the page, then one customer as a page of
 * their own. Each row says what an owner scans for: when they last ordered,
 * how often and how much, what they owe and the points they hold; the list
 * sorts by any of them. The views narrow it to those who owe, the loyalty
 * members, the guests (people who ordered without an account, gathered by
 * Ordering from their orders) and the accounts switched off. A search is
 * the server's own, the till's: either script, any spelling.
 */
export function Customers() {
  const t = useT()
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const query = (search.q ?? '').trim()
  const features = useFeatures()
  // A view whose module is off (a /loyalty or /accounts link from before) is the whole list
  const filter = allowedFilter(search.filter, features)
  const guestsView = filter === 'guests'
  const offView = filter === 'off'

  const select = (customer: string | undefined) => navigate({ search: (prev) => ({ ...prev, customer }) })
  const selectGuest = (guest: string | undefined) => navigate({ search: (prev) => ({ ...prev, guest }) })
  const setFilter = (next: CustomerFilter | undefined) => navigate({ search: (prev) => ({ ...prev, filter: next }) })
  const setSort = (next: CustomerSort) => navigate({ search: (prev) => ({ ...prev, sort: next }) })

  // What the other services know of each customer, read whole and joined to the rows
  const accounts = useQuery({
    queryKey: accountsKey(),
    queryFn: () => accountsService.getAccounts(),
    enabled: features.tabs,
  })
  const members = useLoyaltyAccounts(0, 1000)
  const orders = useQuery({
    queryKey: customersKeys.orderSummaries(),
    queryFn: () => customersService.getOrderSummaries(),
  })

  // Everyone, or those a search found (in the server's order: closest first)
  const directory = useQuery({
    queryKey: customersKeys.everyone(offView, query),
    queryFn: () =>
      customersService.getCustomers({
        max: query ? MOST_FOUND : EVERYONE,
        search: query || undefined,
        excludeRole: STAFF_ROLES,
        enabled: !offView,
      }),
    enabled: !guestsView,
    placeholderData: keepPreviousData,
  })
  const offCount = useCustomerCount({
    excludeRole: STAFF_ROLES,
    enabled: false,
  })

  // Guests, a page at a time; Ordering folds their orders into one row
  // per phone number, most recent first
  const guests = useInfiniteQuery({
    queryKey: infiniteOf(getGuestsQueryKey({ query: { search: query || undefined } })),
    queryFn: async ({ pageParam }) => {
      const { data } = await getGuests({
        query: {
          pageIndex: pageParam,
          pageSize: GUESTS_PAGE,
          search: query || undefined,
        },
        throwOnError: true,
      })
      return data
    },
    initialPageParam: 0,
    getNextPageParam: (last) => (last.hasNextPage ? Number(last.pageIndex ?? 0) + 1 : undefined),
    enabled: guestsView,
  })
  const guestRows = useMemo(() => guests.data?.pages.flatMap((page) => page.items ?? []) ?? [], [guests.data])

  const everyone = useMemo<CustomerRow[]>(() => {
    const balances = new Map((accounts.data ?? []).map((a) => [a.customerId, a.balance]))
    const points = new Map((members.data ?? []).map((m) => [m.userId, m]))
    const ordered = new Map((orders.data ?? []).map((o) => [o.customerId, o]))
    const rows: CustomerRow[] = (directory.data ?? []).map((c) => {
      const member = points.get(c.id)
      const summary = ordered.get(c.id)
      return {
        id: c.id,
        name: getCustomerDisplayName(c),
        contact: showPhone(c.phoneNumber) || c.email || undefined,
        addedAtCounter: c.addedAtCounter,
        lastOrderAt: summary?.lastOrderAt,
        orderCount: summary?.orderCount ?? 0,
        spent: summary?.totalSpent ?? 0,
        balance: balances.get(c.id) ?? 0,
        member: !!member,
        points: member?.pointsBalance ?? 0,
        tier: member?.currentTier,
      }
    })
    // Someone who owes but is not in the list read (their account was
    // switched off, or merged away): the debt is still the business's to see
    if (!offView && directory.data) {
      const listed = new Set(rows.map((r) => r.id))
      const q = query.toLowerCase()
      for (const a of accounts.data ?? []) {
        if (a.balance <= 0 || listed.has(a.customerId)) continue
        const name = a.customerName || t('unknownCustomer')
        if (q && !name.toLowerCase().includes(q)) continue
        const summary = ordered.get(a.customerId)
        rows.push({
          id: a.customerId,
          name,
          lastOrderAt: summary?.lastOrderAt,
          orderCount: summary?.orderCount ?? 0,
          spent: summary?.totalSpent ?? 0,
          balance: a.balance,
          member: points.has(a.customerId),
          points: points.get(a.customerId)?.pointsBalance ?? 0,
          tier: points.get(a.customerId)?.currentTier,
          owingOnly: true,
        })
      }
    }
    return rows
  }, [directory.data, accounts.data, members.data, orders.data, offView, query, t])

  const owing = useMemo(() => everyone.filter((r) => r.balance > 0), [everyone])
  const inProgram = useMemo(() => everyone.filter((r) => r.member), [everyone])
  const inDirectory = useMemo(() => everyone.filter((r) => !r.owingOnly), [everyone])

  // What the list is sorted by: the owner's pick, or what the view is about.
  // A search keeps the server's order (closest name first) until a sort is picked
  const viewSort: CustomerSort = filter === 'owing' ? 'owes' : filter === 'members' ? 'points' : 'lastOrder'
  const sort = search.sort ?? viewSort
  const rows = useMemo(() => {
    const shown = filter === 'owing' ? owing : filter === 'members' ? inProgram : inDirectory
    return query && !search.sort ? shown : sortRows(shown, sort)
  }, [filter, owing, inProgram, inDirectory, query, search.sort, sort])

  const allFilters: {
    value: CustomerFilter | undefined
    label: string
    count?: number
  }[] = [
    {
      value: undefined,
      label: t('all'),
      count: offView || guestsView ? undefined : inDirectory.length,
    },
    {
      value: 'owing',
      label: t('owing'),
      count: offView || guestsView ? undefined : owing.length,
    },
    {
      value: 'members',
      label: t('members'),
      count: offView || guestsView ? undefined : inProgram.length,
    },
    {
      value: 'guests',
      label: t('guests'),
      count: guests.data?.pages[0]?.totalCount != null ? Number(guests.data.pages[0].totalCount) : undefined,
    },
    { value: 'off', label: t('disabled'), count: offCount.data },
  ]
  // The owing and members views follow the tabs and loyalty switches; the
  // switched-off accounts show once there are any (or while looked at)
  const filters = allFilters.filter(
    (f) =>
      (f.value !== 'owing' || features.tabs) &&
      (f.value !== 'members' || features.loyalty) &&
      (f.value !== 'off' || offView || (offCount.data ?? 0) > 0)
  )

  // One customer, or one guest, is the whole page
  if (!guestsView && search.customer) {
    return (
      <Main fixed>
        <CustomerPanel
          key={search.customer}
          customerId={search.customer}
          onBack={() => select(undefined)}
          onOpenCustomer={select}
        />
      </Main>
    )
  }
  if (guestsView && search.guest) {
    return (
      <Main fixed>
        <div className='bg-card flex min-h-0 flex-1 flex-col rounded-lg border'>
          <GuestPanel
            key={search.guest}
            guestKey={search.guest}
            guest={guestRows.find((g) => g.key === search.guest)}
            onBack={() => selectGuest(undefined)}
          />
        </div>
      </Main>
    )
  }

  const columns: Column[] = guestsView
    ? ['lastOrder', 'orders', 'spent']
    : [
        'lastOrder',
        'orders',
        'spent',
        ...(features.tabs ? (['owes'] as const) : []),
        ...(features.loyalty ? (['points'] as const) : []),
      ]
  const sorts = (['lastOrder', 'spent', 'owes', 'points', 'name'] as CustomerSort[]).filter(
    (s) => (s !== 'owes' || features.tabs) && (s !== 'points' || features.loyalty)
  )
  const listQuery = guestsView ? guests : directory

  return (
    <Main fixed>
      <PageHeader
        title={t('customers')}
        actions={
          <>
            {features.tabs && <OldBalancesButton />}
            <AddCustomerButton onOpenCustomer={select} />
          </>
        }
      >
        <CustomerStats />
      </PageHeader>

      <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
        <div className='relative w-full sm:w-72'>
          <Search className='text-muted-foreground pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2' />
          <Input
            value={search.q ?? ''}
            onChange={(e) =>
              navigate({
                search: (prev) => ({ ...prev, q: e.target.value || undefined }),
                replace: true,
              })
            }
            placeholder={t('searchCustomersPlaceholder')}
            className='h-9 ps-8'
          />
        </div>
        <div className='flex flex-1 flex-wrap gap-1'>
          {filters.map((f) => (
            <Button
              key={f.label}
              variant={filter === f.value ? 'secondary' : 'ghost'}
              size='sm'
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
              {f.count != null && <span className='text-muted-foreground ms-1.5 tabular-nums'>{f.count}</span>}
            </Button>
          ))}
        </div>
        {!guestsView && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' size='sm'>
                <ArrowUpDown />
                {t(sortLabels[sort])}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              <DropdownMenuRadioGroup value={sort} onValueChange={(value) => setSort(value as CustomerSort)}>
                {sorts.map((s) => (
                  <DropdownMenuRadioItem key={s} value={s}>
                    {t(sortLabels[s])}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <section
        className='bg-card flex min-h-0 flex-1 flex-col rounded-lg border'
        style={
          {
            '--cols': `minmax(0,1fr) ${columns.map((c) => columnWidths[c]).join(' ')}`,
          } as React.CSSProperties
        }
      >
        {/* The column names, where there is room for columns */}
        <div className='text-muted-foreground hidden flex-none grid-cols-[var(--cols)] items-center gap-4 border-b px-4 py-2.5 text-xs font-medium md:grid'>
          <span>{t('name')}</span>
          {columns.map((c) => (
            <span key={c} className='text-end'>
              {t(columnLabels[c])}
            </span>
          ))}
        </div>
        {listQuery.isError ? (
          <ErrorState error={listQuery.error} onRetry={() => listQuery.refetch()} />
        ) : listQuery.isLoading ? (
          <div className='space-y-2 p-3'>
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className='h-12 rounded-md' />
            ))}
          </div>
        ) : guestsView ? (
          guestRows.length === 0 ? (
            <EmptyState
              compact
              icon={UserRound}
              title={t('noGuestsFound')}
              description={query ? undefined : t('noGuestsHint')}
            />
          ) : (
            <ScrollArea className='min-h-0 flex-1'>
              {guestRows.map((g) => (
                <ListRow
                  key={g.key ?? ''}
                  columns={columns}
                  row={{
                    id: g.key ?? '',
                    name: g.name || t('guestBadge'),
                    contact: g.phone ? showPhone(g.phone) : undefined,
                    lastOrderAt: g.lastOrderAt,
                    orderCount: Number(g.orderCount ?? 0),
                    spent: Number(g.totalSpent ?? 0),
                    balance: 0,
                    member: false,
                    points: 0,
                    guest: true,
                  }}
                  onOpen={selectGuest}
                />
              ))}
              <More
                more={guests.hasNextPage}
                loading={guests.isFetchingNextPage}
                onMore={() => guests.fetchNextPage()}
              />
            </ScrollArea>
          )
        ) : rows.length === 0 ? (
          <EmptyState compact icon={Users} title={t('noCustomersFound')} />
        ) : (
          // Starts again from the top when what is listed changes
          <DrawnRows key={`${filter ?? 'all'}|${query}|${sort}`} rows={rows} columns={columns} onOpen={select} />
        )}
      </section>
    </Main>
  )
}
