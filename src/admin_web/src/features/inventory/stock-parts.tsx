import { useState } from 'react'
import { ArrowLeftRight, Boxes, TriangleAlert } from 'lucide-react'
import { type StockLevelView } from '@ninja/api/inventory'
import { Input } from '@ninja/ui/input'
import { useLocalized, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/empty-state'
import { useSummaryStep } from '@/components/summary-step'
import { Tip } from '@/components/tip'
import { SearchInput } from '@/components/unit-input'
import { DaysLeft } from './components/days-left'
import { asCounted, countedQuantity, countsInPacks, openingUnitCost } from './count-entry'
import { formatAmount, formatQuantity, packsOf, unitLabel } from './format'
import { COLUMNS } from './stock'
import { daysLeft } from './stock-sort'
import { useInventoryActions } from './use-inventory-actions'

/**
 * One item of the list. Wide: a row of columns. On a phone: the name with
 * how long it lasts and its reorder level under it, what is on hand at the end.
 */
/**
 * A recipe takes it but nothing ever came in, or it has gone below zero: whatever sells it is
 * taking stock that is not there (often a duplicate of an item that is received under another name).
 */
export function StockAlert({ level }: { level: StockLevelView }) {
  const t = useT()
  const used = toNumber(level.usedInRecipes ?? 0)
  if (!level.isActive || used === 0) return null
  const text = level.neverStocked
    ? t('usedInRecipesNeverReceived', { count: used })
    : toNumber(level.onHand) < 0
      ? t('belowZeroCountOrReceive')
      : null
  if (!text) return null
  return (
    <div className='flex items-center gap-1 truncate text-xs font-medium text-amber-600 dark:text-amber-500'>
      <TriangleAlert className='size-3.5 shrink-0' />
      <span className='truncate'>{text}</span>
    </div>
  )
}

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
        <StockAlert level={level} />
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
 * count (just the fridge) posts fine. An item bought by the pack is
 * counted in packs, as its shelf is looked at (two bottles and a half),
 * with what that comes to under the box. An item the branch has no cost
 * for yet takes its purchase price beside the count, a pack's where it
 * has one: a business that opens with what is already on its shelves says
 * what it paid for it.
 */
export function CountMode({ levels, total, query, onQueryChange, onDone }: CountModeProps) {
  const t = useT()
  const localized = useLocalized()
  const { postCount, isPending } = useInventoryActions()
  const summary = useSummaryStep()
  const [counted, setCounted] = useState<Record<string, string>>({})
  const [prices, setPrices] = useState<Record<string, string>>({})
  // Lines of an item bought by the pack that are counted by the single unit this time (the loose bottles)
  const [byUnit, setByUnit] = useState<Record<string, boolean>>({})
  const byId = new Map(levels.map((l) => [String(l.stockItemId), l]))
  const uncosted = levels.some((l) => toNumber(l.avgUnitCost) === 0)
  const [note, setNote] = useState('')

  const done = Object.values(counted).filter((v) => v.trim() !== '').length

  const save = async () => {
    const lines = Object.entries(counted)
      .filter(([, raw]) => raw.trim() !== '')
      .flatMap(([id, raw]) => {
        const level = byId.get(id)
        const packSize = byUnit[id] ? 0 : toNumber(level?.packSize)
        const quantity = countedQuantity(raw, packSize, toNumber(level?.onHand))
        if (quantity === null) return []
        return [
          {
            stockItemId: Number(id),
            counted: quantity,
            unitCost: level ? openingUnitCost(prices[id], packSize, toNumber(level.avgUnitCost)) : null,
          },
        ]
      })
    if (lines.length === 0) {
      toast.error(t('countNeedsLine'))
      return
    }
    // What the count changes: the lines whose figure is not what the shelf said
    const differs = lines.filter((line) => line.counted !== toNumber(byId.get(String(line.stockItemId))?.onHand)).length
    summary.ask({
      title: t('summaryCountTitle'),
      lines: [
        t('summaryCounted', { count: lines.length }),
        differs > 0 ? t('summaryCountDiffers', { count: differs }) : t('summaryCountMatches'),
      ],
      confirm: t('summaryCountConfirm'),
      run: async () => {
        await postCount({ note: note.trim() || null, lines })
        onDone()
      },
    })
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col gap-3'>
      {summary.dialog}
      <div className='flex flex-wrap items-center gap-2'>
        <SearchInput
          className='min-w-48 flex-1'
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={t('searchStockPlaceholder')}
        />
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

      <ScrollArea className='-mx-3 min-h-0 flex-1' viewportClassName='p-3 pb-10'>
        <ul className='divide-y'>
          {levels.map((level) => {
            const id = String(level.stockItemId)
            const value = counted[id] ?? ''
            const hasPack = countsInPacks(toNumber(level.packSize))
            const packSize = byUnit[id] ? 0 : toNumber(level.packSize)
            const inPacks = countsInPacks(packSize)
            // The unit in the box is the switch: a pack item's line can be counted, and priced, by the single unit
            const switchUnit = () => {
              setByUnit((prev) => ({ ...prev, [id]: !prev[id] }))
              setCounted((prev) => ({ ...prev, [id]: '' }))
              setPrices((prev) => ({ ...prev, [id]: '' }))
            }
            // What the line is counted in: the pack for an item bought by the pack, else its own unit
            const countUnit = inPacks ? localized(level.packName) || t('pack') : unitLabel(level.unit, t)
            const expected = asCounted(toNumber(level.onHand), packSize)
            const typed = value.trim() === '' ? null : parseFloat(value)
            const off = typed !== null && !isNaN(typed) && typed !== expected
            const quantity = countedQuantity(value, packSize, toNumber(level.onHand))
            return (
              <li key={id} className='flex flex-wrap items-start justify-end gap-x-3 gap-y-1.5 py-2'>
                <div className='min-w-40 flex-1'>
                  <div className='truncate text-sm font-medium'>{localized(level.name)}</div>
                  <div className='text-muted-foreground text-xs tabular-nums'>
                    {t('countOnRecord')}: {formatAmount(expected)} {countUnit}
                  </div>
                </div>
                {off && (
                  <span
                    className={cn(
                      'pt-2 text-xs font-medium tabular-nums',
                      typed! < expected ? 'text-destructive' : 'text-success'
                    )}
                  >
                    {typed! > expected ? '+' : '−'}
                    {formatAmount(Math.abs(typed! - expected))} {countUnit}
                  </span>
                )}
                <div className='w-36'>
                  {/* The unit stands in the box: what the figure is in is never in doubt */}
                  <InputGroup>
                    <InputGroupInput
                      type='number'
                      min='0'
                      step='any'
                      inputMode='decimal'
                      className='text-end tabular-nums'
                      placeholder='0'
                      aria-label={`${t('counted')} ${localized(level.name)}`}
                      value={value}
                      onChange={(e) => setCounted((prev) => ({ ...prev, [id]: e.target.value }))}
                    />
                    <InputGroupAddon align='inline-end'>
                      {hasPack ? (
                        <Tip label={t('countSwitchUnit')}>
                          <button
                            type='button'
                            className='text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm underline decoration-dotted underline-offset-4'
                            aria-label={`${t('countSwitchUnit')}: ${localized(level.name)}`}
                            onClick={switchUnit}
                          >
                            {countUnit}
                            <ArrowLeftRight className='size-3' />
                          </button>
                        </Tip>
                      ) : (
                        <InputGroupText>{countUnit}</InputGroupText>
                      )}
                    </InputGroupAddon>
                  </InputGroup>
                  {/* Counted in packs: what that comes to, so a figure meant in millilitres is seen at once */}
                  {inPacks && quantity !== null && (
                    <div className='text-muted-foreground mt-0.5 text-end text-xs tabular-nums'>
                      = {formatQuantity(quantity, level.unit, t)}
                    </div>
                  )}
                </div>
                {toNumber(level.avgUnitCost) === 0 && (
                  <div className='w-60'>
                    <InputGroup>
                      <InputGroupAddon align='inline-start'>
                        <InputGroupText>{t('purchasePrice')}</InputGroupText>
                      </InputGroupAddon>
                      <InputGroupInput
                        type='number'
                        min='0'
                        step='any'
                        inputMode='decimal'
                        className='text-end tabular-nums'
                        placeholder='0.00'
                        aria-label={`${t('purchasePrice')} ${localized(level.name)}`}
                        value={prices[id] ?? ''}
                        onChange={(e) => setPrices((prev) => ({ ...prev, [id]: e.target.value }))}
                      />
                      <InputGroupAddon align='inline-end'>
                        <InputGroupText>/ {countUnit}</InputGroupText>
                      </InputGroupAddon>
                    </InputGroup>
                  </div>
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

function StockGauge({ onHand, reorderAt }: { onHand: number; reorderAt: number }) {
  const share = Math.max(0, Math.min(1, onHand / (reorderAt * 3)))
  const tone = onHand <= reorderAt ? 'bg-destructive' : onHand <= reorderAt * 2 ? 'bg-warning' : 'bg-success'
  return (
    <Progress
      value={Math.max(share * 100, onHand > 0 ? 4 : 0)}
      className='bg-muted mt-1.5 h-1 max-w-40'
      indicatorClassName={tone}
    />
  )
}
