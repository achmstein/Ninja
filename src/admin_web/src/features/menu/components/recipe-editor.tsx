import { useState } from 'react'
import { ChevronsUpDown, Plus, X } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { InfoTip } from '@/components/info-tip'
import { unitLabel } from '@/features/inventory/format'
import { newSlot, type RecipeDraft, type SlotDraft } from '@/features/inventory/recipe-model'
import { type MenuOption, type MenuOptions } from '../menu-options'
import { OverrideEditor } from './recipe-overrides'

/** What a slot can be made of: the shelf, or (in the review sheet) an ingredient about to be created */
export type IngredientOption = {
  value: string
  label: string
  unit: string
  /** Both languages' names, for matching to a choice's name */
  names: string[]
}

/** "فاتح + محوج", or "every sale" when empty; a removed option shows as "?" */
export function OptionChips({
  optionIds,
  menu,
  className,
}: {
  optionIds: readonly string[]
  menu: MenuOptions
  className?: string
}) {
  const t = useT()
  if (optionIds.length === 0) {
    return <span className={cn('text-muted-foreground text-xs', className)}>{t('everySale')}</span>
  }
  const known = optionIds
    .map((id) => menu.byId.get(id))
    .filter((o): o is MenuOption => !!o)
    .sort((a, b) => a.groupIndex - b.groupIndex || a.index - b.index)
  const removed = optionIds.length - known.length
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-1', className)}>
      {known.map((o, i) => (
        <span key={o.id} className='inline-flex items-center gap-1'>
          {i > 0 && <span className='text-muted-foreground text-xs'>+</span>}
          <Badge variant='secondary' className='font-normal'>
            {o.label}
          </Badge>
        </span>
      ))}
      {removed > 0 && (
        <Badge variant='outline' className='text-muted-foreground font-normal'>
          ?
        </Badge>
      )}
    </span>
  )
}

export const optionLabel = (option: MenuOption, t: (k: 'standardChoice') => string) =>
  option.isDefault ? `${option.label} (${t('standardChoice')})` : option.label

type EditorProps = {
  draft: RecipeDraft
  onChange: (draft: RecipeDraft) => void
  menu: MenuOptions
  ingredients: IngredientOption[]
}

/**
 * A recipe as the admin thinks of it: rows for the things one sale takes,
 * each with what it is by default, whether it grows with the size, and
 * which choices change it — then a grid under the row with what each
 * choice (or pair of choices) makes of it. Size is one row of factors.
 */
export function RecipeSlotsEditor({ draft, onChange, menu, ingredients }: EditorProps) {
  const t = useT()
  const byValue = new Map(ingredients.map((i) => [i.value, i]))
  const options: ComboboxOption[] = ingredients.map((i) => ({
    value: i.value,
    label: i.label,
    hint: unitLabel(i.unit, t),
  }))
  const hasChoices = menu.groups.length > 0

  const updateSlot = (key: number, patch: Partial<SlotDraft>) =>
    onChange({
      ...draft,
      slots: draft.slots.map((s) => (s.key === key ? { ...s, ...patch } : s)),
    })

  return (
    <div className='space-y-3'>
      <div className='flex justify-end'>
        <InfoTip>{t('recipeSlotsHint')}</InfoTip>
      </div>

      {draft.slots.map((slot) => (
        <SlotEditor
          key={slot.key}
          slot={slot}
          menu={menu}
          options={options}
          byValue={byValue}
          hasChoices={hasChoices}
          onChange={(patch) => updateSlot(slot.key, patch)}
          onRemove={() =>
            onChange({
              ...draft,
              slots: draft.slots.filter((s) => s.key !== slot.key),
            })
          }
        />
      ))}

      <Button
        type='button'
        variant='outline'
        size='sm'
        onClick={() => onChange({ ...draft, slots: [...draft.slots, newSlot()] })}
      >
        <Plus className='size-3.5' />
        {t('addIngredient')}
      </Button>
    </div>
  )
}

function SlotEditor({
  slot,
  menu,
  options,
  byValue,
  hasChoices,
  onChange,
  onRemove,
}: {
  slot: SlotDraft
  menu: MenuOptions
  options: ComboboxOption[]
  byValue: Map<string, IngredientOption>
  hasChoices: boolean
  onChange: (patch: Partial<SlotDraft>) => void
  onRemove: () => void
}) {
  const t = useT()
  const unit = slot.stockItemId ? (byValue.get(slot.stockItemId)?.unit ?? '') : ''

  return (
    <div className='rounded-lg border'>
      <div className='grid gap-2 p-2 sm:grid-cols-[minmax(0,1fr)_7rem_auto_auto] sm:items-center'>
        <Combobox
          value={slot.stockItemId}
          onChange={(value) => onChange({ stockItemId: value })}
          options={options}
          placeholder={slot.hasDefault ? t('pickStockItem') : t('nothingByDefault')}
          disabled={!slot.hasDefault}
          size='sm'
          wrap
        />
        <QuantityInput
          value={slot.quantity}
          unit={unit}
          disabled={!slot.hasDefault}
          onChange={(quantity) => onChange({ quantity })}
        />
        {hasChoices ? (
          <DependsOnPicker menu={menu} value={slot.groupIds} onChange={(groupIds) => onChange({ groupIds })} />
        ) : (
          <span />
        )}
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='size-8 justify-self-end'
          aria-label={t('removeLine')}
          onClick={onRemove}
        >
          <X className='h-4 w-4' />
        </Button>
      </div>

      {hasChoices && (
        <div className='text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 px-2 pb-2 text-xs'>
          {slot.groupIds.length > 0 && (
            <label className='flex cursor-pointer items-center gap-1.5'>
              <Checkbox checked={!slot.hasDefault} onCheckedChange={(on) => onChange({ hasDefault: on !== true })} />
              {t('onlyForSomeChoices')}
            </label>
          )}
        </div>
      )}

      {slot.groupIds.length > 0 && (
        <OverrideEditor
          slot={slot}
          menu={menu}
          options={options}
          byValue={byValue}
          onChange={(overrides) => onChange({ overrides })}
        />
      )}
    </div>
  )
}

export function QuantityInput({
  value,
  unit,
  placeholder,
  disabled,
  compact,
  onChange,
}: {
  value: string
  unit: string
  placeholder?: string
  disabled?: boolean
  compact?: boolean
  onChange: (value: string) => void
}) {
  const t = useT()
  return (
    <div className='relative'>
      <Input
        type='number'
        min='0'
        step='any'
        placeholder={placeholder ?? t('quantity')}
        aria-label={t('quantity')}
        className={cn(compact ? 'h-7 text-xs' : 'h-8', unit && 'pe-9')}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
      {unit && (
        <span className='text-muted-foreground pointer-events-none absolute inset-y-0 end-2 flex items-center text-xs'>
          {unitLabel(unit, t)}
        </span>
      )}
    </div>
  )
}

/** Which option groups a slot depends on; one or two give a grid, more a list */
function DependsOnPicker({
  menu,
  value,
  onChange,
}: {
  menu: MenuOptions
  value: string[]
  onChange: (groupIds: string[]) => void
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const chosen = menu.groups.filter((g) => value.includes(g.id))
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          size='sm'
          role='combobox'
          aria-expanded={open}
          className='h-8 max-w-56 justify-between text-xs font-normal'
        >
          <span className='truncate'>
            {chosen.length === 0
              ? t('sameForEveryChoice')
              : t('dependsOn', {
                  groups: chosen.map((g) => g.label).join(' × '),
                })}
          </span>
          <ChevronsUpDown className='ms-1 h-3.5 w-3.5 shrink-0 opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-60 space-y-2 p-3' align='start'>
        {menu.groups.map((group) => (
          <label key={group.id} className='flex cursor-pointer items-center gap-2 text-sm'>
            <Checkbox
              checked={value.includes(group.id)}
              onCheckedChange={(on) =>
                onChange(
                  on === true
                    ? menu.groups.map((g) => g.id).filter((id) => id === group.id || value.includes(id))
                    : value.filter((id) => id !== group.id)
                )
              }
            />
            {group.label}
            {group.allowMultiple && <span className='text-muted-foreground text-xs'>{t('addOns')}</span>}
          </label>
        ))}
      </PopoverContent>
    </Popover>
  )
}

export { Arrow, DeductionPreview, type StockInfo } from './deduction-preview'
