import { type ReactNode } from 'react'
import { Trash2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { formatQuantity, optionSetKey } from '@/features/inventory/public'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import { combos, ONE, type IngredientSpec, type Varying } from '../recipe-cards'
import { Quantity } from './recipe-builder-parts'
import { type IngredientOption } from './recipe-editor'

/** The groups a value is split by, as the menu has them */
const groupsOf = (varying: Varying<unknown>, menu: MenuOptions): MenuGroup[] =>
  varying.groupIds.map((id) => menu.groups.find((g) => g.id === id)).filter((g): g is MenuGroup => !!g)

/**
 * An ingredient several groups decide together, edited where it is read.
 * It is drawn as the summary draws it: which item, as a table over the
 * groups that pick it (the bag by roast and spice), then how much, over
 * the groups that change the amount (by size). Every cell is plain text
 * until tapped; a tapped item opens its list, a tapped amount takes the
 * figure. Which groups it hangs on is changed elsewhere (`onStructure`),
 * as that is asked once and not while filling it in.
 */
export function RecipeTableBlock({
  spec,
  menu,
  options,
  byValue,
  active,
  onActive,
  onChange,
  onRemove,
  onStructure,
}: {
  spec: IngredientSpec
  menu: MenuOptions
  options: ComboboxOption[]
  byValue: Map<string, IngredientOption>
  /** The cell opened into its field, as `item:<cell>` or `amount:<cell>` */
  active: string | null
  onActive: (cell: string | null) => void
  onChange: (patch: Partial<IngredientSpec>) => void
  onRemove: () => void
  onStructure: () => void
}) {
  const t = useT()
  const itemGroups = groupsOf(spec.item, menu)
  const amountGroups = groupsOf(spec.amount, menu)
  // Every bag the choices pick between is weighed the same way, or the amounts carry no unit
  const picked = Object.values(spec.item.cells).filter((v): v is string => !!v)
  const units = new Set(picked.map((v) => byValue.get(v)?.unit ?? ''))
  const unit = units.size === 1 ? [...units][0] : ''
  const by = (groups: MenuGroup[]) => groups.map((g) => g.label).join(' × ')

  const itemCell = (key: string) => {
    const value = spec.item.cells[key] ?? null
    const cell = `item:${key}`
    return active === cell ? (
      <Combobox
        value={value}
        onChange={(next) => onChange({ item: { ...spec.item, cells: { ...spec.item.cells, [key]: next } } })}
        options={options}
        placeholder={t('pickStockItem')}
        hintInListOnly
        wrap
        defaultOpen
        onClose={() => onActive(null)}
      />
    ) : (
      <Tap onClick={() => onActive(cell)} empty={!value}>
        {(value && byValue.get(value)?.label) || t('pickStockItem')}
      </Tap>
    )
  }

  const amountCell = (key: string) => {
    const value = spec.amount.cells[key] ?? ''
    const cell = `amount:${key}`
    return active === cell ? (
      <div className='w-28'>
        <Quantity
          value={value}
          unit={unit}
          onChange={(next) => onChange({ amount: { ...spec.amount, cells: { ...spec.amount.cells, [key]: next } } })}
          autoFocus
          onDone={() => onActive(null)}
        />
      </div>
    ) : (
      <Tap onClick={() => onActive(cell)} empty={!(parseFloat(value) > 0)} numeric>
        {parseFloat(value) > 0 ? formatQuantity(value, unit, t) : t('nothing')}
      </Tap>
    )
  }

  return (
    <section className='overflow-hidden rounded-lg border'>
      <header className='bg-muted/50 flex items-center justify-between gap-x-3 border-b py-0.5 ps-3 pe-1'>
        <h4 className='text-xs font-semibold'>
          {t('recipeByChoice', { groups: by(itemGroups.length > 0 ? itemGroups : amountGroups) })}
        </h4>
        <div className='flex items-center'>
          <Button
            type='button'
            variant='link'
            size='sm'
            className='text-muted-foreground h-7 px-2 text-xs'
            onClick={onStructure}
          >
            {t('recipeEditSteps')}
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            className='text-muted-foreground hover:text-destructive size-7'
            aria-label={t('removeLine')}
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        </div>
      </header>

      <div className='px-3 py-1.5'>
        {itemGroups.length > 0 ? <Cells groups={itemGroups} render={itemCell} /> : itemCell(ONE)}
      </div>

      <div className='border-t px-3 py-1.5'>
        {amountGroups.length === 0 ? (
          <div className='flex items-center justify-between gap-x-3'>
            <span className='text-muted-foreground text-xs'>{t('recipeAmount')}</span>
            {amountCell(ONE)}
          </div>
        ) : (
          <>
            <div className='text-muted-foreground mb-1 text-xs'>
              {t('recipeAmountBy', { groups: by(amountGroups) })}
            </div>
            <Cells groups={amountGroups} render={amountCell} />
          </>
        )}
      </div>
    </section>
  )
}

/**
 * A split value's cells laid out as the rest of the recipe is: rows as tight as a block's lines for
 * one group, a plain table for two, a row per combination beyond. Not the form table the fields use.
 */
function Cells({ groups, render }: { groups: MenuGroup[]; render: (key: string) => ReactNode }) {
  if (groups.length === 1) {
    return (
      <ul>
        {groups[0].options.map((o) => (
          <li key={o.id} className='flex items-center justify-between gap-x-3'>
            <span className='font-medium'>{o.label}</span>
            {render(optionSetKey([o.id]))}
          </li>
        ))}
      </ul>
    )
  }

  if (groups.length === 2) {
    const [rows, cols] = groups
    return (
      <div className='overflow-x-auto'>
        <table className='w-full text-sm'>
          <thead>
            <tr>
              <th />
              {cols.options.map((c) => (
                <th key={c.id} className='text-muted-foreground ps-3 pb-0.5 text-start text-xs font-medium'>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.options.map((r) => (
              <tr key={r.id}>
                <td className='font-medium whitespace-nowrap'>{r.label}</td>
                {cols.options.map((c) => (
                  <td key={c.id} className='ps-3'>
                    {render(optionSetKey([r.id, c.id]))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <ul>
      {combos(groups).map((combo) => {
        const ids = combo.map((o) => o.id)
        return (
          <li key={optionSetKey(ids)} className='flex flex-wrap items-center justify-between gap-x-3'>
            <span className='flex flex-wrap items-center gap-1'>
              {combo.map((o) => (
                <Badge key={o.id} variant='secondary' className='font-normal'>
                  {o.label}
                </Badge>
              ))}
            </span>
            {render(optionSetKey(ids))}
          </li>
        )
      })}
    </ul>
  )
}

/** A cell read as text, open to a tap */
function Tap({
  onClick,
  empty,
  numeric,
  children,
}: {
  onClick: () => void
  empty?: boolean
  numeric?: boolean
  children: ReactNode
}) {
  return (
    <button
      type='button'
      className={cn(
        'hover:bg-muted/60 -mx-1.5 rounded-md px-1.5 py-1 text-start text-sm',
        empty && 'text-muted-foreground',
        numeric && 'tabular-nums'
      )}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
