import { useState } from 'react'
import { Boxes, Search } from 'lucide-react'
import { type StockLevelView } from '@ninja/api/inventory'
import { Input } from '@ninja/ui/input'
import { useLocalized, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/empty-state'
import { DaysLeft } from './components/days-left'
import { formatQuantity, packsOf, unitLabel } from './format'
import { COLUMNS } from './stock'
import { daysLeft } from './stock-sort'
import { useInventoryActions } from './use-inventory-actions'

/**
 * One item of the list. Wide: a row of columns. On a phone: the name with
 * how long it lasts and its reorder level under it, what is on hand at the end.
 */
export function StockRow({ level, onOpen }: { level: StockLevelView; onOpen: (id: number) => void }) {
  const t = useT()
  const localized = useLocalized()
  const packs = packsOf(level.onHand, level.packSize)
  const days = level.isActive ? daysLeft(level) : null
  const reorderAt = level.reorderLevel != null ? formatQuantity(level.reorderLevel, level.unit, t) : null
  const nothing = <span className='text-muted-foreground/60'>–</span>

  return (
    <button
      type='button'
      className={cn(
        'hover:bg-accent/60 flex w-full items-center gap-3 border-b px-4 py-2.5 text-start text-sm last:border-b-0',
        COLUMNS,
        !level.isActive && 'opacity-60'
      )}
      onClick={() => onOpen(toNumber(level.stockItemId))}
    >
      <div className='min-w-0 flex-1'>
        <div className='truncate font-medium'>{localized(level.name)}</div>
        {!level.isActive ? (
          <div className='text-muted-foreground text-xs'>{t('retired')}</div>
        ) : (
          <div className='text-muted-foreground truncate text-xs md:hidden'>
            {days !== null && (
              <>
                <DaysLeft days={days} left />
                {' · '}
              </>
            )}
            {reorderAt ? t('reorderAt', { level: reorderAt }) : t('noReorderLevel')}
          </div>
        )}
        {/* How much is left against the reorder level, at a glance:
            full at three times it, red at or under it, amber within twice it */}
        {level.isActive && level.reorderLevel != null && toNumber(level.reorderLevel) > 0 && (
          <StockGauge onHand={toNumber(level.onHand)} reorderAt={toNumber(level.reorderLevel)} />
        )}
      </div>
      <div className='shrink-0 text-end'>
        <div className={cn('font-medium tabular-nums', level.isLow && 'text-destructive')}>
          {formatQuantity(level.onHand, level.unit, t)}
        </div>
        {packs !== null && (
          <div className='text-muted-foreground text-xs tabular-nums'>
            {t('approxPacks', {
              packs,
              packName: localized(level.packName) || t('pack'),
            })}
          </div>
        )}
      </div>
      <span className='hidden truncate text-end md:block'>{days !== null ? <DaysLeft days={days} /> : nothing}</span>
      <span className='text-muted-foreground hidden truncate text-end tabular-nums md:block'>
        {reorderAt ?? nothing}
      </span>
      <span className='hidden truncate text-end tabular-nums md:block'>
        {toNumber(level.avgUnitCost) > 0 ? (
          <>
            {formatEgp(level.avgUnitCost)}
            <span className='text-muted-foreground text-xs'>
              {' / '}
              {unitLabel(level.unit, t)}
            </span>
          </>
        ) : (
          nothing
        )}
      </span>
      <span className='hidden truncate text-end tabular-nums md:block'>
        {toNumber(level.value) > 0 ? formatEgp(level.value) : nothing}
      </span>
    </button>
  )
}

type CountModeProps = {
  levels: StockLevelView[]
  total: number
  query: string
  onQueryChange: (q: string) => void
  onDone: () => void
}

/**
 * The list as a checklist: expected on the start side, a box to type what
 * is actually there on the end side. Blank rows are skipped, so a partial
 * count (just the fridge) posts fine. An item the branch has no cost for
 * yet takes its purchase price beside the count: a business that opens
 * with what is already on its shelves says what it paid for it, by the
 * pack where the item has one.
 */
export function CountMode({ levels, total, query, onQueryChange, onDone }: CountModeProps) {
  const t = useT()
  const localized = useLocalized()
  const { postCount, isPending } = useInventoryActions()
  const [counted, setCounted] = useState<Record<string, string>>({})
  const [prices, setPrices] = useState<Record<string, string>>({})
  const byId = new Map(levels.map((l) => [String(l.stockItemId), l]))
  const uncosted = levels.some((l) => toNumber(l.avgUnitCost) === 0)
  const [note, setNote] = useState('')

  const done = Object.values(counted).filter((v) => v.trim() !== '').length

  const save = async () => {
    const lines = Object.entries(counted)
      .filter(([, raw]) => raw.trim() !== '')
      .map(([id, raw]) => ({
        stockItemId: Number(id),
        counted: parseFloat(raw),
        unitCost: openingUnitCost(prices[id], byId.get(id)),
      }))
      .filter((line) => line.counted >= 0)
    if (lines.length === 0) {
      toast.error(t('countNeedsLine'))
      return
    }
    try {
      await postCount({ note: note.trim() || null, lines })
      onDone()
    } catch {
      // toasted by useInventoryActions
    }
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col gap-3'>
      <div className='flex flex-wrap items-center gap-2'>
        <div className='relative min-w-48 flex-1'>
          <Search className='text-muted-foreground pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2' />
          <Input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t('searchStockPlaceholder')}
            className='h-9 ps-8'
          />
        </div>
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t('countNotePlaceholder')}
          className='h-9 min-w-48 flex-1'
          aria-label={t('notesOptional')}
        />
        <span className='text-muted-foreground text-sm tabular-nums'>{t('countingProgress', { done, total })}</span>
        <Button variant='ghost' size='sm' onClick={onDone} disabled={isPending}>
          {t('cancel')}
        </Button>
        <Button size='sm' onClick={save} disabled={isPending || done === 0}>
          {isPending && <Spinner />}
          {t('saveCount')}
        </Button>
      </div>

      {uncosted && <p className='text-muted-foreground text-xs'>{t('countPriceHint')}</p>}

      <ScrollArea className='-mx-3 h-full' viewportClassName='p-3 pb-10'>
        <ul className='divide-y'>
          {levels.map((level) => {
            const id = String(level.stockItemId)
            const value = counted[id] ?? ''
            const expected = toNumber(level.onHand)
            const typed = value.trim() === '' ? null : parseFloat(value)
            const off = typed !== null && !isNaN(typed) && typed !== expected
            return (
              <li key={id} className='flex flex-wrap items-center justify-end gap-x-3 gap-y-1.5 py-2'>
                <div className='min-w-40 flex-1'>
                  <div className='truncate text-sm font-medium'>{localized(level.name)}</div>
                  <div className='text-muted-foreground text-xs tabular-nums'>
                    {t('expected')}: {formatQuantity(level.onHand, level.unit, t)}
                  </div>
                </div>
                {off && (
                  <span
                    className={cn(
                      'text-xs font-medium tabular-nums',
                      typed! < expected ? 'text-destructive' : 'text-success'
                    )}
                  >
                    {typed! > expected ? '+' : '−'}
                    {formatQuantity(Math.abs(typed! - expected), level.unit, t)}
                  </span>
                )}
                <Input
                  type='number'
                  min='0'
                  step='any'
                  inputMode='decimal'
                  className='h-9 w-32 text-end tabular-nums'
                  placeholder={unitLabel(level.unit, t)}
                  aria-label={`${t('counted')} ${localized(level.name)}`}
                  value={value}
                  onChange={(e) => setCounted((prev) => ({ ...prev, [id]: e.target.value }))}
                />
                {toNumber(level.avgUnitCost) === 0 && (
                  <Input
                    type='number'
                    min='0'
                    step='any'
                    inputMode='decimal'
                    className='h-9 w-40 text-end tabular-nums'
                    placeholder={`${t('purchasePrice')} / ${
                      toNumber(level.packSize) > 0 ? localized(level.packName) || t('pack') : unitLabel(level.unit, t)
                    }`}
                    aria-label={`${t('purchasePrice')} ${localized(level.name)}`}
                    value={prices[id] ?? ''}
                    onChange={(e) => setPrices((prev) => ({ ...prev, [id]: e.target.value }))}
                  />
                )}
              </li>
            )
          })}
        </ul>
        {levels.length === 0 && <EmptyState compact icon={Boxes} title={t('noResults')} />}
      </ScrollArea>
    </div>
  )
}

/**
 * What a base unit cost, from the price typed beside a count: the price of
 * a pack where the item is bought by the pack, of one unit otherwise. Null
 * when nothing was typed, or the item already has a cost.
 */
function openingUnitCost(raw: string | undefined, level: StockLevelView | undefined): number | null {
  const price = parseFloat(raw ?? '')
  if (!level || !(price > 0) || toNumber(level.avgUnitCost) !== 0) return null
  const packSize = toNumber(level.packSize)
  return packSize > 0 ? price / packSize : price
}

function StockGauge({ onHand, reorderAt }: { onHand: number; reorderAt: number }) {
  const share = Math.max(0, Math.min(1, onHand / (reorderAt * 3)))
  const tone = onHand <= reorderAt ? 'bg-destructive' : onHand <= reorderAt * 2 ? 'bg-warning' : 'bg-success'
  return (
    <div className='bg-muted mt-1.5 h-1 w-full max-w-40 overflow-hidden rounded-full'>
      <div
        className={cn('h-full rounded-full transition-[width] duration-500', tone)}
        style={{ width: `${Math.max(share * 100, onHand > 0 ? 4 : 0)}%` }}
      />
    </div>
  )
}
