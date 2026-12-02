import { Check, Trash2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { formatQuantity, optionSetKey } from '@/features/inventory/public'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import { combos, ONE, type IngredientSpec, type Varying } from '../recipe-cards'
import { familyName } from '../recipe-smart'
import { Cells, Quantity } from './recipe-builder-parts'
import { type IngredientOption } from './recipe-editor'

/** The groups a value is split by, as the menu has them */
const groupsOf = (varying: Varying<unknown>, menu: MenuOptions): MenuGroup[] =>
  varying.groupIds.map((id) => menu.groups.find((g) => g.id === id)).filter((g): g is MenuGroup => !!g)

/**
 * An ingredient whose kind follows the customer's choices, as one line:
 * the family's name ("Turkish coffee"), what picks the kind ("by roast and
 * spice") and the amount. Tapped, it lists which kind goes with each
 * combination, one plain row each, already filled from the names on the
 * shelf: the owner confirms, or taps a row to put another kind on it.
 * The amount is one figure, or one per choice where it differs.
 */
export function SmartLine({
  spec,
  menu,
  options,
  byValue,
  open,
  cell,
  onOpen,
  onClose,
  onCell,
  onChange,
  onRemove,
  onStructure,
}: {
  spec: IngredientSpec
  menu: MenuOptions
  options: ComboboxOption[]
  byValue: Map<string, IngredientOption>
  open: boolean
  /** The one row or amount opened into its field, as `item:<cell>` or `amount:<cell>` */
  cell: string | null
  onOpen: () => void
  onClose: () => void
  onCell: (cell: string | null) => void
  onChange: (patch: Partial<IngredientSpec>) => void
  onRemove: () => void
  onStructure: () => void
}) {
  const t = useT()
  const itemGroups = groupsOf(spec.item, menu)
  const amountGroups = groupsOf(spec.amount, menu)
  const picked = [...new Set(Object.values(spec.item.cells).filter((v): v is string => !!v))]
  const family = familyName(picked.map((v) => byValue.get(v)?.label ?? '')) || t('pickStockItem')
  // Every kind is weighed the same way, or the amounts carry no unit
  const units = new Set(picked.map((v) => byValue.get(v)?.unit ?? ''))
  const unit = units.size === 1 ? [...units][0] : ''
  const by = (groups: MenuGroup[]) => groups.map((g) => g.label).join(' × ')
  const quantity = (value: string | undefined) =>
    parseFloat(value ?? '') > 0 ? formatQuantity(value ?? '', unit, t) : t('nothing')

  if (!open) {
    return (
      <li>
        <button
          type='button'
          className='hover:bg-muted/60 -mx-1.5 flex w-[calc(100%+0.75rem)] items-baseline justify-between gap-x-3 rounded-md px-1.5 py-1.5 text-start'
          onClick={onOpen}
        >
          <span className='min-w-0'>
            <span className='block'>{family}</span>
            {itemGroups.length > 0 && (
              <span className='text-muted-foreground block text-xs'>
                {t('recipeKindBy', { groups: by(itemGroups) })}
              </span>
            )}
          </span>
          <span className='shrink-0 tabular-nums'>
            {amountGroups.length === 0
              ? quantity(spec.amount.cells[ONE])
              : t('recipeByChoice', { groups: by(amountGroups) })}
          </span>
        </button>
      </li>
    )
  }

  const amountCell = (key: string) => {
    const value = spec.amount.cells[key] ?? ''
    return cell === `amount:${key}` ? (
      <div className='w-28'>
        <Quantity
          value={value}
          unit={unit}
          onChange={(next) => onChange({ amount: { ...spec.amount, cells: { ...spec.amount.cells, [key]: next } } })}
          autoFocus
          onDone={() => onCell(null)}
        />
      </div>
    ) : (
      <button
        type='button'
        className={cn(
          'hover:bg-muted rounded-md px-1.5 py-1 text-sm tabular-nums',
          !(parseFloat(value) > 0) && 'text-muted-foreground'
        )}
        onClick={() => onCell(`amount:${key}`)}
      >
        {quantity(value)}
      </button>
    )
  }

  return (
    <li className='bg-muted/40 -mx-3 flex flex-col gap-3 px-3 py-3'>
      <div className='flex items-center justify-between gap-2'>
        <span className='font-medium'>{family}</span>
        <div className='flex items-center'>
          <Button
            type='button'
            variant='link'
            size='sm'
            className='text-muted-foreground h-7 px-2 text-xs'
            onClick={onStructure}
          >
            {t('recipeVariesBy')}
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            className='text-muted-foreground hover:text-destructive size-8'
            aria-label={t('removeLine')}
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      {itemGroups.length > 0 && (
        <div className='flex flex-col gap-1'>
          <span className='text-muted-foreground text-xs'>{t('recipeMatchesTitle')}</span>
          <ul className='bg-background divide-y rounded-md border'>
            {combos(itemGroups).map((combo) => {
              const key = optionSetKey(combo.map((o) => o.id))
              const value = spec.item.cells[key] ?? null
              return (
                <li key={key} className='flex items-center justify-between gap-3 px-2.5 py-1.5'>
                  <span className='flex shrink-0 flex-wrap items-center gap-1'>
                    {combo.map((o) => (
                      <Badge key={o.id} variant='secondary' className='font-normal'>
                        {o.label}
                      </Badge>
                    ))}
                  </span>
                  {cell === `item:${key}` ? (
                    <div className='min-w-0 flex-1'>
                      <Combobox
                        value={value}
                        onChange={(next) =>
                          onChange({ item: { ...spec.item, cells: { ...spec.item.cells, [key]: next } } })
                        }
                        options={options}
                        placeholder={t('pickStockItem')}
                        hintInListOnly
                        defaultOpen
                        onClose={() => onCell(null)}
                      />
                    </div>
                  ) : (
                    <button
                      type='button'
                      className={cn(
                        'hover:bg-muted min-w-0 rounded-md px-1.5 py-1 text-end text-sm',
                        !value && 'text-destructive font-medium'
                      )}
                      onClick={() => onCell(`item:${key}`)}
                    >
                      {(value && byValue.get(value)?.label) || t('recipeNoMatch')}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {amountGroups.length === 0 ? (
        <div className='flex items-center justify-between gap-3'>
          <span className='text-muted-foreground text-xs'>{t('recipeAmount')}</span>
          <div className='w-32'>
            <Quantity
              value={spec.amount.cells[ONE] ?? ''}
              unit={unit}
              onChange={(next) => onChange({ amount: { groupIds: [], cells: { [ONE]: next } } })}
            />
          </div>
        </div>
      ) : (
        <div className='flex flex-col gap-1'>
          <span className='text-muted-foreground text-xs'>{t('recipeAmountBy', { groups: by(amountGroups) })}</span>
          <Cells groups={amountGroups} render={amountCell} />
        </div>
      )}

      <Button type='button' size='sm' className='self-end' onClick={onClose}>
        <Check />
        {t('recipeCorrect')}
      </Button>
    </li>
  )
}
