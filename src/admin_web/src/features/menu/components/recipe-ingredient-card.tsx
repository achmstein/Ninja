import { Trash2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader } from '@/components/ui/card'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { optionSetKey } from '@/features/inventory/public'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import { combos, guessCell, ONE, resplit, resplitItem, type IngredientSpec, type Varying } from '../recipe-cards'
import { Cells, FieldRow, Quantity } from './recipe-builder-parts'
import { type IngredientOption } from './recipe-editor'

/** The groups a value is split by, as the menu has them */
const groupsOf = (varying: Varying<unknown>, menu: MenuOptions): MenuGroup[] =>
  varying.groupIds.map((id) => menu.groups.find((g) => g.id === id)).filter((g): g is MenuGroup => !!g)

/**
 * An ingredient several groups decide together. It answers two things,
 * which item and how much, and each answer is one value or, once it is
 * split by a choice, one value per combination. Splitting sits on the
 * field it applies to as a row of chips. An amount of nothing is how a
 * choice drops the ingredient.
 */
export function IngredientCard({
  spec,
  menu,
  options,
  byValue,
  ingredients,
  onChange,
  onRemove,
}: {
  spec: IngredientSpec
  menu: MenuOptions
  options: ComboboxOption[]
  byValue: Map<string, IngredientOption>
  ingredients: IngredientOption[]
  onChange: (patch: Partial<IngredientSpec>) => void
  onRemove: () => void
}) {
  const t = useT()
  // An item is decided by exclusive choices only: a sale can carry several
  // options of an add-on group at once, so it cannot name one bag
  const exclusive = menu.groups.filter((g) => !g.allowMultiple)
  // The unit that labels every amount field, blank unless the bags picked
  // so far agree on one
  const picked = Object.values(spec.item.cells).filter((v) => v !== null)
  const units = new Set(picked.map((v) => byValue.get(v)?.unit))
  const unit = units.size === 1 ? (byValue.get(picked[0])?.unit ?? '') : ''
  const itemGroups = groupsOf(spec.item, menu)
  const amountGroups = groupsOf(spec.amount, menu)

  const setItemGroups = (groupIds: string[]) => onChange({ item: resplitItem(spec.item, groupIds, menu, ingredients) })

  // One bag picked in any cell: the empty cells are guessed from its name
  const setItemCell = (key: string, value: string | null) => {
    const cells = { ...spec.item.cells, [key]: value }
    const picked = value ? byValue.get(value) : undefined
    if (picked) {
      for (const combo of combos(itemGroups)) {
        const k = optionSetKey(combo.map((o) => o.id))
        if (!cells[k]) {
          cells[k] = guessCell(picked, combo, itemGroups, ingredients)
        }
      }
    }
    onChange({ item: { ...spec.item, cells } })
  }

  const setAmountCell = (key: string, value: string) =>
    onChange({
      amount: { ...spec.amount, cells: { ...spec.amount.cells, [key]: value } },
    })

  return (
    <Card className='gap-3 pt-0'>
      {/* Tucked into the corner rather than given a row: off a field row
          so it shortens no chips, off the card's padding so it costs no
          height. A bin, not an X: this deletes the ingredient. */}
      <CardHeader className='px-2 pt-2 pb-0'>
        <CardAction>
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
        </CardAction>
      </CardHeader>

      <CardContent className='flex flex-col gap-6'>
        <FieldRow
          label={t('whichItem')}
          groups={exclusive}
          split={spec.item.groupIds}
          onSplit={setItemGroups}
          control={
            <Combobox
              value={spec.item.cells[ONE] ?? null}
              onChange={(value) => onChange({ item: { groupIds: [], cells: { [ONE]: value } } })}
              options={options}
              placeholder={t('pickStockItem')}
              wrap
            />
          }
          cells={
            itemGroups.length > 0 && (
              <Cells
                groups={itemGroups}
                render={(key) => (
                  <Combobox
                    value={spec.item.cells[key] ?? null}
                    onChange={(v) => setItemCell(key, v)}
                    options={options}
                    placeholder={t('pickStockItem')}
                    wrap
                  />
                )}
              />
            )
          }
        />

        <FieldRow
          label={t('howMuch')}
          // The amount may hang on an add-on too: nothing for a choice is
          // how an ingredient is left out of a sale entirely
          groups={menu.groups}
          split={spec.amount.groupIds}
          onSplit={(groupIds) => onChange({ amount: resplit(spec.amount, groupIds, menu) })}
          control={
            <Quantity
              value={spec.amount.cells[ONE] ?? ''}
              unit={unit}
              onChange={(value) => onChange({ amount: { groupIds: [], cells: { [ONE]: value } } })}
            />
          }
          cells={
            amountGroups.length > 0 && (
              <Cells
                groups={amountGroups}
                render={(key) => (
                  <Quantity value={spec.amount.cells[key] ?? ''} unit={unit} onChange={(v) => setAmountCell(key, v)} />
                )}
              />
            )
          }
        />
      </CardContent>
    </Card>
  )
}
