import { useEffect, useMemo, useRef, useState } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { type StockLevelView } from '@ninja/api/inventory'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { infiniteOf } from '@ninja/web-core/query-keys'
import { useLocalized, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { SectionCard } from '@/components/section-card'
import { useSummaryStep } from '@/components/summary-step'
import { UnitInput } from '@/components/unit-input'
import { When } from '@/components/when'
import { getStockMovements } from '../api/mutations'
import {
  getRecipesOptions,
  getStockItemCostsOptions,
  getStockMovementsQueryKey,
  listItemsOptions,
} from '../api/queries'
import {
  costChange,
  formatQuantity,
  formatSignedQuantity,
  MOVEMENT_ADJUSTMENT,
  MOVEMENT_WASTE,
  referenceLabel,
  unitLabel,
} from '../format'
import { useInventoryActions } from '../use-inventory-actions'
import { MovementTypeBadge } from './movement-type-badge'

type FixKind = 'waste' | 'return' | 'correction'

const fixKinds: {
  kind: FixKind
  type: typeof MOVEMENT_WASTE | typeof MOVEMENT_ADJUSTMENT
  /** Sign the typed quantity gets; `null` lets the user type it */
  sign: 1 | -1 | null
}[] = [
  { kind: 'waste', type: MOVEMENT_WASTE, sign: 1 },
  { kind: 'return', type: MOVEMENT_ADJUSTMENT, sign: 1 },
  { kind: 'correction', type: MOVEMENT_ADJUSTMENT, sign: null },
]

/**
 * The by-hand postings, one tap to pick why and one field for how much.
 * Waste removes; a return adds; a correction takes a signed quantity. The reason posted is the label plus whatever note was typed.
 */
export function QuickFix({ level }: { level: StockLevelView }) {
  const t = useT()
  const { postAdjustment, isPending } = useInventoryActions()
  const localizedName = useLocalized()
  const summary = useSummaryStep()
  const [kind, setKind] = useState<FixKind | null>(null)
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')

  const labels: Record<FixKind, string> = {
    waste: t('movementTypeWaste'),
    return: t('reasonReturnToStock'),
    correction: t('reasonCorrection'),
  }

  const picked = fixKinds.find((k) => k.kind === kind)
  const parsed = parseFloat(quantity)
  const valid = picked && (picked.sign === null ? parsed !== 0 : parsed > 0) && !isNaN(parsed)

  const reset = () => {
    setKind(null)
    setQuantity('')
    setNote('')
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!picked || !valid) return
    const qty = picked.type === MOVEMENT_WASTE ? Math.abs(parsed) : picked.sign === null ? parsed : Math.abs(parsed)
    const reason = note.trim() ? `${labels[picked.kind]}: ${note.trim()}` : labels[picked.kind]
    // Waste takes off; a return or a correction adds what it says
    const now = toNumber(level.onHand)
    const after = picked.type === MOVEMENT_WASTE ? now - qty : now + qty
    summary.ask({
      title: t('summaryFixTitle'),
      lines: [
        t('summaryFixLine', {
          what: labels[picked.kind],
          quantity: formatQuantity(Math.abs(qty), level.unit, t),
          name: localizedName(level.name),
        }),
        t('summaryFixLevel', { from: formatQuantity(now, level.unit, t), to: formatQuantity(after, level.unit, t) }),
      ],
      confirm: t('summaryFixConfirm'),
      run: async () => {
        await postAdjustment({
          stockItemId: toNumber(level.stockItemId),
          type: picked.type,
          quantity: qty,
          reason,
          unitCost: null,
        })
        reset()
      },
    })
  }

  return (
    <SectionCard title={t('fixTheLevel')}>
      {summary.dialog}
      <div className='space-y-3 px-5 pt-3 pb-5'>
        <ToggleGroup
          type='single'
          variant='outline'
          value={kind ?? ''}
          onValueChange={(value) => setKind((value as FixKind) || null)}
          className='max-w-full overflow-x-auto'
        >
          {fixKinds.map((k) => (
            <ToggleGroupItem key={k.kind} value={k.kind} className='px-3'>
              {labels[k.kind]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {picked && (
          <form onSubmit={submit} className='flex flex-wrap items-end gap-3 rounded-md'>
            <div className='w-36 space-y-1.5'>
              <Label htmlFor='fix-quantity'>{t('quantity')}</Label>
              <UnitInput
                unit={unitLabel(level.unit, t)}
                id='fix-quantity'
                type='number'
                step='any'
                min={picked.sign === null ? undefined : '0'}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                autoFocus
              />
            </div>
            <div className='min-w-40 flex-1 space-y-1.5'>
              <Label htmlFor='fix-note'>{t('notesOptional')}</Label>
              <Input id='fix-note' value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <div className='flex gap-2'>
              <Button type='button' variant='ghost' onClick={reset}>
                {t('cancel')}
              </Button>
              <Button type='submit' disabled={!valid || isPending}>
                {isPending && <Spinner />}
                {t('postFix')}
              </Button>
            </div>
            <p className='text-muted-foreground w-full text-xs'>
              {picked.sign === null
                ? t('adjustmentQuantityHint')
                : picked.sign > 0 && picked.type === MOVEMENT_ADJUSTMENT
                  ? t('addQuantityHint')
                  : t('removeQuantityHint')}
            </p>
          </form>
        )}
      </div>
    </SectionCard>
  )
}

const PAGE_SIZE = 30

/**
 * What the branch paid for the item, receipt by receipt, newest first, each
 * against the one before it so a creeping price is a column of red.
 */
export function CostHistory({ stockItemId, unit }: { stockItemId: number; unit: string }) {
  const t = useT()
  const query = useQuery(
    getStockItemCostsOptions({
      path: { id: stockItemId },
      query: { take: 12 },
    })
  )
  const rows = query.data ?? []
  if (query.isLoading) return null
  if (rows.length === 0) return null

  return (
    <SectionCard title={t('costHistory')}>
      <ul className='divide-y px-5 pt-2 pb-4 text-sm'>
        {rows.map((r, i) => {
          const previous = rows[i + 1]
          const change = previous ? costChange(toNumber(r.unitCost), toNumber(previous.unitCost)) : null
          return (
            <li key={`${r.at}-${String(r.purchaseId ?? i)}`} className='flex items-center gap-3 py-1.5'>
              <When value={r.at} mode='date' className='text-muted-foreground w-16 shrink-0 text-xs' />
              <span className='text-muted-foreground min-w-0 flex-1 truncate text-xs'>
                {r.supplier || t('noSupplier')}
                {' · '}
                {formatQuantity(r.quantity, unit, t)}
              </span>
              <span className='tabular-nums'>
                {formatEgp(r.unitCost)}
                <span className='text-muted-foreground text-xs'>
                  {' / '}
                  {unitLabel(unit, t)}
                </span>
              </span>
              <span
                className={cn(
                  'w-12 text-end text-xs tabular-nums',
                  change?.flagged ? (change.percent > 0 ? 'text-destructive' : 'text-success') : 'text-muted-foreground'
                )}
              >
                {change ? `${change.percent > 0 ? '+' : ''}${change.percent}%` : ''}
              </span>
            </li>
          )
        })}
      </ul>
    </SectionCard>
  )
}

/**
 * The item's whole ledger, newest first, fetched a page at a time as the
 * page is scrolled to the bottom. Keyed under the generated query id so
 * the postings' invalidation refreshes it too.
 */
export function Movements({ stockItemId }: { stockItemId: number }) {
  const t = useT()
  const query = useInfiniteQuery({
    queryKey: infiniteOf(getStockMovementsQueryKey({ query: { stockItemId } })),
    queryFn: async ({ pageParam, signal }) => {
      const { data } = await getStockMovements({
        query: {
          stockItemId,
          pageIndex: pageParam,
          pageSize: PAGE_SIZE,
        },
        signal,
        throwOnError: true,
      })
      return data
    },
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      pages.length * PAGE_SIZE < toNumber(last.totalCount) ? pages.length : undefined,
  })
  const rows = query.data?.pages.flatMap((page) => page.items) ?? []
  const total = toNumber(query.data?.pages[0]?.totalCount)

  // Fetch the next page when the sentinel scrolls into view
  const sentinel = useRef<HTMLDivElement>(null)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  useEffect(() => {
    const node = sentinel.current
    if (!node || !hasNextPage) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { rootMargin: '200px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  return (
    <SectionCard
      title={t('inventoryMovements')}
      action={total > 0 ? <span className='text-muted-foreground text-xs tabular-nums'>{total}</span> : undefined}
    >
      <div className='px-5 pt-2 pb-2'>
        {query.isLoading ? (
          <div className='space-y-2'>
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className='h-8' />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className='text-muted-foreground text-sm'>{t('noMovementsYet')}</p>
        ) : (
          <ul className='divide-y text-sm'>
            {rows.map((m) => {
              const qty = toNumber(m.quantity)
              return (
                <li key={String(m.id)} className='flex items-center gap-3 py-2'>
                  <When value={m.recordedAt} className='text-muted-foreground w-24 shrink-0 text-xs' />
                  <MovementTypeBadge type={m.type} />
                  <span className='text-muted-foreground min-w-0 flex-1 truncate text-xs'>
                    {m.reason || referenceLabel(m.reference, t)}
                  </span>
                  <span
                    className={cn('shrink-0 font-medium tabular-nums', qty < 0 ? 'text-destructive' : 'text-success')}
                  >
                    {formatSignedQuantity(m.quantity, m.unit, t)}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
        <div ref={sentinel} className='flex h-8 items-center justify-center'>
          {isFetchingNextPage && <Spinner />}
        </div>
      </div>
    </SectionCard>
  )
}

/** Menu items whose recipe takes this stock item, as one line under the level */
export function UsedBy({ stockItemId }: { stockItemId: number }) {
  const t = useT()
  const localized = useLocalized()
  const recipes = useQuery(getRecipesOptions())
  const catalog = useQuery(listItemsOptions())

  const users = useMemo(() => {
    const byId = new Map((catalog.data ?? []).map((item) => [toNumber(item.id), item]))
    return (recipes.data ?? [])
      .filter((r) => r.lines.some((line) => toNumber(line.stockItemId) === stockItemId))
      .map((r) => ({
        id: toNumber(r.catalogItemId),
        name: localized(byId.get(toNumber(r.catalogItemId))?.name) || t('unknownMenuItem'),
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [recipes.data, catalog.data, stockItemId, localized, t])

  if (recipes.isLoading || catalog.isLoading) {
    return <Skeleton className='mt-1 h-4 w-40' />
  }

  return (
    <p className='text-muted-foreground flex flex-wrap items-center gap-x-1 pt-1 text-sm'>
      <span>{t('usedBy')}:</span>
      {users.length === 0 ? (
        <span>{t('notUsedYet')}</span>
      ) : (
        users.map((u, i) => (
          <span key={u.id}>
            <Link to='/menu' search={{ q: u.name }} className='text-foreground underline-offset-4 hover:underline'>
              {u.name}
            </Link>
            {i < users.length - 1 && ','}
          </span>
        ))
      )}
    </p>
  )
}
