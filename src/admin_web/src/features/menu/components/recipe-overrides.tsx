import { useState } from 'react'
import { Ban, Plus, X } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { Tip } from '@/components/tip'
import {
  draftKey,
  optionSetKey,
  overrideHasContent,
  type OverrideDraft,
  type SlotDraft,
} from '@/features/inventory/public'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import { Arrow } from './deduction-preview'
import { type IngredientOption, QuantityInput, optionLabel } from './recipe-editor'

/**
 * The cells: one per option (one group), per pair (two groups), or a
 * plain list of rules (three or more). A cell says what the slot becomes
 * for that choice: another item, another amount, or nothing; empty means
 * the default.
 */
export function OverrideEditor({
  slot,
  menu,
  options,
  byValue,
  onChange,
}: {
  slot: SlotDraft
  menu: MenuOptions
  options: ComboboxOption[]
  byValue: Map<string, IngredientOption>
  onChange: (overrides: OverrideDraft[]) => void
}) {
  const t = useT()
  const groups = slot.groupIds.map((id) => menu.groups.find((g) => g.id === id)).filter((g): g is MenuGroup => !!g)

  const find = (combo: string[]) => slot.overrides.find((o) => optionSetKey(o.optionIds) === optionSetKey(combo))

  const set = (combo: string[], patch: Partial<OverrideDraft>) => {
    const existing = find(combo)
    const next: OverrideDraft = {
      ...(existing ?? {
        key: draftKey(),
        optionIds: [...combo],
        stockItemId: null,
        quantity: '',
        none: false,
      }),
      ...patch,
    }
    const kept = slot.overrides.filter((o) => o.key !== next.key)
    onChange(overrideHasContent(next) ? [...kept, next] : kept)
  }

  const cell = (combo: string[]) => (
    <OverrideCell
      slot={slot}
      override={find(combo)}
      options={options}
      byValue={byValue}
      onChange={(patch) => set(combo, patch)}
    />
  )

  if (groups.length === 1) {
    const [group] = groups
    return (
      <div className='space-y-1.5 border-t p-2'>
        {group.options.map((option) => (
          <div key={option.id} className='grid items-start gap-2 sm:grid-cols-[8rem_minmax(0,1fr)]'>
            <span className='pt-1.5 text-xs'>{optionLabel(option, t)}</span>
            {cell([option.id])}
          </div>
        ))}
      </div>
    )
  }

  if (groups.length === 2) {
    const [rows, cols] = groups
    return (
      <div className='overflow-x-auto border-t p-2'>
        <table className='w-full text-xs'>
          <thead>
            <tr>
              <th className='text-muted-foreground w-28 pb-1 text-start font-normal'>
                {rows.label} ↓ {cols.label} <Arrow />
              </th>
              {cols.options.map((c) => (
                <th key={c.id} className='min-w-40 pb-1 text-start font-medium'>
                  {optionLabel(c, t)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.options.map((r) => (
              <tr key={r.id} className='border-t'>
                <td className='py-1.5 pe-2 align-top font-medium'>{optionLabel(r, t)}</td>
                {cols.options.map((c) => (
                  <td key={c.id} className='py-1.5 pe-2 align-top'>
                    {cell([r.id, c.id])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  // Three groups or more: one row per rule, a column per group
  const sorted = [...slot.overrides].sort((a, b) => {
    for (const g of groups) {
      const ia = g.options.findIndex((o) => a.optionIds.includes(o.id))
      const ib = g.options.findIndex((o) => b.optionIds.includes(o.id))
      if (ia !== ib) return ia - ib
    }
    return 0
  })
  return (
    <div className='overflow-x-auto border-t p-2'>
      <table className='w-full text-xs'>
        <thead>
          <tr>
            {groups.map((g) => (
              <th key={g.id} className='pe-2 pb-1 text-start font-medium'>
                {g.label}
              </th>
            ))}
            <th className='min-w-40 pe-2 pb-1 text-start font-medium'>{t('stockItem')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {sorted.map((o) => (
            <tr key={o.key} className='border-t'>
              {groups.map((g) => (
                <td key={g.id} className='py-1 pe-2 align-middle'>
                  {g.options.find((x) => o.optionIds.includes(x.id))?.label ?? t('anyChoice')}
                </td>
              ))}
              <td className='py-1 pe-2 align-middle'>
                <OverrideCell
                  slot={slot}
                  override={o}
                  options={options}
                  byValue={byValue}
                  onChange={(patch) => set(o.optionIds, patch)}
                />
              </td>
              <td className='py-1 align-middle'>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  className='size-7'
                  aria-label={t('removeLine')}
                  onClick={() => onChange(slot.overrides.filter((x) => x.key !== o.key))}
                >
                  <X className='h-3.5 w-3.5' />
                </Button>
              </td>
            </tr>
          ))}
          <tr className='border-t'>
            <td colSpan={groups.length + 2} className='pt-2'>
              <RuleAdder groups={groups} onAdd={(combo) => set(combo, {})} />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function OverrideCell({
  slot,
  override,
  options,
  byValue,
  onChange,
}: {
  slot: SlotDraft
  override: OverrideDraft | undefined
  options: ComboboxOption[]
  byValue: Map<string, IngredientOption>
  onChange: (patch: Partial<OverrideDraft>) => void
}) {
  const t = useT()
  const none = override?.none ?? false
  const itemId = override?.stockItemId ?? slot.stockItemId
  const unit = itemId ? (byValue.get(itemId)?.unit ?? '') : ''
  const defaultLabel = slot.stockItemId ? byValue.get(slot.stockItemId)?.label : undefined

  return (
    <div className={cn('space-y-1', none && 'opacity-60')}>
      <Combobox
        value={override?.stockItemId ?? null}
        onChange={(value) => onChange({ stockItemId: value })}
        options={options}
        placeholder={slot.hasDefault && defaultLabel ? defaultLabel : t('pickStockItem')}
        disabled={none}
        size='sm'
        wrap
      />
      <div className='flex items-center gap-1'>
        <QuantityInput
          value={override?.quantity ?? ''}
          unit={unit}
          placeholder={slot.hasDefault && slot.quantity ? slot.quantity : undefined}
          disabled={none}
          compact
          onChange={(quantity) => onChange({ quantity })}
        />
        <Tip label={none ? t('deductNothingOn') : t('deductNothing')}>
          <Button
            type='button'
            variant={none ? 'secondary' : 'ghost'}
            size='icon'
            className={cn('size-7 shrink-0', none && 'text-destructive')}
            aria-label={t('deductNothing')}
            aria-pressed={none}
            onClick={() => onChange({ none: !none })}
          >
            <Ban className='h-3.5 w-3.5' />
          </Button>
        </Tip>
      </div>
    </div>
  )
}

/** For a slot on three or more groups: pick one option per group to add a rule for */
function RuleAdder({ groups, onAdd }: { groups: MenuGroup[]; onAdd: (combo: string[]) => void }) {
  const t = useT()
  const [picked, setPicked] = useState<Record<string, string>>({})
  const complete = groups.every((g) => picked[g.id])
  return (
    <div className='flex flex-wrap items-center gap-2'>
      {groups.map((group) => (
        <Select
          key={group.id}
          value={picked[group.id] ?? ''}
          onValueChange={(value) => setPicked((prev) => ({ ...prev, [group.id]: value }))}
        >
          <SelectTrigger className='h-7 w-36 text-xs' aria-label={group.label}>
            <SelectValue placeholder={group.label} />
          </SelectTrigger>
          <SelectContent>
            {group.options.map((o) => (
              <SelectItem key={o.id} value={o.id}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
      <Button
        type='button'
        variant='ghost'
        size='sm'
        className='h-7 px-2 text-xs'
        disabled={!complete}
        onClick={() => {
          onAdd(groups.map((g) => picked[g.id]))
          setPicked({})
        }}
      >
        <Plus className='size-3.5' />
        {t('addRule')}
      </Button>
    </div>
  )
}
