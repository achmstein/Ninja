import { type StockItemView } from '@ninja/api/inventory'
import { Checkbox } from '@ninja/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { bilingual, useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import {
  fromLocalizedValue,
  inScriptOf,
  LocalizedFields,
  LocalizedInput,
  toLocalizedValue,
} from '@/components/localized-input'
import { UnitInput } from '@/components/unit-input'
import { UNITS, unitLabel } from '../format'
import { type Amounts, reprice } from '../lines'
import { toStockItemOptions } from '../queries'
import { confidenceLevel, type ReviewLine } from '../receipt-scan'
import { CostHint, LineAmounts, PackHint } from './line-amounts'

const confidenceKeys = {
  high: 'matchHigh',
  medium: 'matchMedium',
  low: 'matchLow',
  none: 'matchNone',
} as const

export function ReviewLineCard({
  line,
  item,
  items,
  itemById,
  lastCost,
  onChange,
  onAmounts,
}: {
  line: ReviewLine
  item: StockItemView | undefined
  items: StockItemView[]
  itemById: Map<string, StockItemView>
  lastCost: number | null
  onChange: (patch: Partial<ReviewLine>) => void
  onAmounts: (patch: Partial<Amounts>) => void
}) {
  const t = useT()
  const localized = useLocalized()
  const level = confidenceLevel(line)
  const creating = !line.stockItemId && line.newItem != null

  // The assistant's look-alikes first, marked, then everything else
  const suggestedIds = line.proposal.suggestions.map(String)
  const suggestedOptions: ComboboxOption[] = suggestedIds
    .map((id) => itemById.get(id))
    .filter((i): i is StockItemView => !!i)
    .map((i) => ({
      value: String(i.id),
      label: localized(i.name),
      hint: `${unitLabel(i.unit, t)} · ${t('suggestedMatch')}`,
    }))
  const options = [
    ...suggestedOptions,
    ...toStockItemOptions(
      items.filter((i) => !suggestedIds.includes(String(i.id))),
      localized,
      t
    ),
  ]

  // Pack size and unit come from the matched item, or from the draft
  const draftPackSize = parseFloat(line.newItem?.packSize ?? '')
  const unit = item?.unit ?? line.newItem?.unit
  const packSize = item ? toNumber(item.packSize) : draftPackSize > 0 ? draftPackSize : 0

  return (
    <div className={cn('space-y-3 rounded-lg border p-3', !line.include && 'opacity-60')}>
      <div className='flex items-start gap-3'>
        <Checkbox
          checked={line.include}
          onCheckedChange={(checked) => onChange({ include: checked === true })}
          aria-label={t('includeLine')}
          className='mt-0.5'
        />
        <div className='min-w-0 flex-1 space-y-1'>
          <p className='text-sm font-medium break-words' dir='auto'>
            {line.proposal.rawText}
          </p>
          <div className='flex flex-wrap items-center gap-2'>
            <Badge
              variant={level === 'high' ? 'default' : 'outline'}
              className={cn(
                level === 'medium' && 'border-warning text-warning',
                level === 'low' && 'border-destructive text-destructive'
              )}
            >
              {t(confidenceKeys[level])}
            </Badge>
            {!item && (
              <Button
                type='button'
                variant='link'
                size='sm'
                className='h-auto px-0 text-xs'
                onClick={() =>
                  onChange(
                    creating
                      ? { newItem: null }
                      : {
                          stockItemId: null,
                          newItem: {
                            // Nothing read: the line's own text, on the side of its script
                            name: line.proposal.newItem
                              ? toLocalizedValue(line.proposal.newItem.name)
                              : inScriptOf(line.proposal.rawText),
                            unit: line.proposal.newItem?.unit ?? 'pcs',
                            packSize:
                              line.proposal.newItem?.packSize != null
                                ? String(toNumber(line.proposal.newItem.packSize))
                                : '',
                            packName: toLocalizedValue(line.proposal.newItem?.packName),
                          },
                        }
                  )
                }
              >
                {creating ? t('pickExistingItem') : t('createAsNewItem')}
              </Button>
            )}
          </div>
        </div>
      </div>

      {line.include && (
        <div className='space-y-3 ps-7'>
          {creating && line.newItem ? (
            <NewItemFields draft={line.newItem} onChange={(draft) => onChange({ newItem: draft })} />
          ) : (
            <Combobox
              value={line.stockItemId}
              onChange={(value) => {
                const next = value ? itemById.get(value) : undefined
                // The receipt's pack count is kept; the quantity follows the
                // picked item's pack size (its unit cost follows the total)
                const nextPackSize = toNumber(next?.packSize)
                const packs = parseFloat(line.packs)
                onChange({
                  stockItemId: value,
                  newItem: null,
                  ...reprice(
                    line,
                    nextPackSize > 0 && packs > 0
                      ? {
                          packs: line.packs,
                          quantity: String(packs * nextPackSize),
                        }
                      : { packs: '' }
                  ),
                })
              }}
              options={options}
              placeholder={t('pickStockItem')}
            />
          )}

          <div className='grid grid-cols-3 gap-2'>
            <LineAmounts line={line} unit={unit} packSize={packSize} onChange={onAmounts} labelsAlways />
          </div>
          {unit && (
            <>
              <PackHint
                line={line}
                unit={unit}
                packSize={packSize}
                packName={item?.packName ?? (line.newItem && fromLocalizedValue(line.newItem.packName))}
              />
              <CostHint line={line} unit={unit} lastCost={lastCost} />
            </>
          )}
        </div>
      )}
    </div>
  )
}

/** The item the line will create: the assistant's draft, editable */
function NewItemFields({
  draft,
  onChange,
}: {
  draft: NonNullable<ReviewLine['newItem']>
  onChange: (draft: NonNullable<ReviewLine['newItem']>) => void
}) {
  const t = useT()
  const set = (patch: Partial<typeof draft>) => onChange({ ...draft, ...patch })

  return (
    <LocalizedFields>
      <div className='bg-muted/40 space-y-2 rounded-lg border p-2'>
        <p className='text-muted-foreground text-xs'>{t('newItemName')}</p>
        <LocalizedInput ariaLabel={t('newItemName')} value={draft.name} onChange={(name) => set({ name })} compact />
        <div className='grid grid-cols-2 gap-2'>
          <Select value={draft.unit} onValueChange={(unit) => set({ unit })}>
            <SelectTrigger aria-label={t('unit')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((value) => (
                <SelectItem key={value} value={value}>
                  {unitLabel(value, t)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <UnitInput
            unit={unitLabel(draft.unit, t)}
            type='number'
            min='0'
            step='any'
            aria-label={t('packSize')}
            placeholder={t('packSize')}
            value={draft.packSize}
            onChange={(e) => set({ packSize: e.target.value })}
          />
        </div>
        <LocalizedInput
          ariaLabel={t('packName')}
          placeholder={bilingual('packNameHint')}
          value={draft.packName}
          disabled={!draft.packSize}
          onChange={(packName) => set({ packName })}
          compact
        />
      </div>
    </LocalizedFields>
  )
}
