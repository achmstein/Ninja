import { Check, Trash2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import { resplit, resplitItem, type IngredientSpec } from '../recipe-cards'
import { type IngredientOption } from './recipe-editor'

/**
 * What an ingredient depends on, asked once and in two plain questions:
 * which choices pick the item (the bag differs by roast and by spice), and
 * which change the amount (by size). Ticking a group lays the ingredient
 * out over its options, each cell starting from what it held (and a bag
 * guessed from its name, where the shelf has one per choice); the cells
 * themselves are filled in the table below, not here.
 */
export function RecipeDependsPanel({
  spec,
  menu,
  ingredients,
  onChange,
  onRemove,
  onDone,
}: {
  spec: IngredientSpec
  menu: MenuOptions
  ingredients: IngredientOption[]
  onChange: (patch: Partial<IngredientSpec>) => void
  onRemove: () => void
  onDone: () => void
}) {
  const t = useT()
  // An item is decided by pick-one choices only: a sale can carry several
  // options of an add-on group at once, so it cannot name one bag
  const exclusive = menu.groups.filter((g) => !g.allowMultiple)

  return (
    <section className='border-primary/40 bg-muted/30 flex flex-col gap-3 rounded-lg border p-3'>
      <Chips
        label={t('recipeItemVaries')}
        groups={exclusive}
        value={spec.item.groupIds}
        onChange={(groupIds) => onChange({ item: resplitItem(spec.item, groupIds, menu, ingredients) })}
      />
      <Chips
        label={t('recipeAmountVaries')}
        groups={menu.groups}
        value={spec.amount.groupIds}
        onChange={(groupIds) => onChange({ amount: resplit(spec.amount, groupIds, menu) })}
      />
      <div className='flex items-center justify-between'>
        <Button
          type='button'
          variant='ghost'
          size='sm'
          className='text-muted-foreground hover:text-destructive'
          onClick={onRemove}
        >
          <Trash2 />
          {t('removeLine')}
        </Button>
        <Button type='button' size='sm' onClick={onDone}>
          <Check />
          {t('done')}
        </Button>
      </div>
    </section>
  )
}

function Chips({
  label,
  groups,
  value,
  onChange,
}: {
  label: string
  groups: MenuGroup[]
  value: string[]
  onChange: (groupIds: string[]) => void
}) {
  return (
    <div className='flex flex-col gap-1.5'>
      <span className='text-xs font-medium'>{label}</span>
      <ToggleGroup
        type='multiple'
        variant='outline'
        size='sm'
        className='flex-wrap'
        value={value}
        onValueChange={onChange}
      >
        {groups.map((group) => (
          <ToggleGroupItem
            key={group.id}
            value={group.id}
            className='bg-background data-[state=on]:bg-primary data-[state=on]:text-primary-foreground px-2.5 text-xs'
          >
            {group.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
