import { useState } from 'react'
import { CookingPot, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { unitLabel } from '@/features/inventory/format'
import { optionSetKey, type RecipeDraft } from '@/features/inventory/recipe-model'
import { type MenuGroup, type MenuOptions } from '../menu-options'
import {
  combos,
  guessCell,
  newIngredient,
  ONE,
  resplit,
  resplitItem,
  type BuilderState,
  type IngredientSpec,
  type Varying,
} from '../recipe-cards'
import { compile, reconstruct } from '../recipe-cards-compile'
import { Cells, FieldRow, Quantity } from './recipe-builder-parts'
import { RecipeSlotsEditor, type IngredientOption } from './recipe-editor'

/**
 * The recipe the way the admin describes it. Each ingredient answers two
 * things — which item, and how much — and each answer is either one value
 * or, once it is *split* by a choice, one value per combination. Splitting
 * is the only verb, and it sits on the field it applies to as a row of
 * chips, so what a recipe depends on is readable without opening anything.
 * There is no third "when" question: an amount of nothing is how a choice
 * drops an ingredient (سادة takes no sugar). The slot draft the till reads
 * is compiled from the answers (recipe-cards.ts); what the cards cannot
 * express is kept as custom rules for the advanced editor.
 */
type Props = {
  draft: RecipeDraft
  onChange: (draft: RecipeDraft) => void
  menu: MenuOptions
  ingredients: IngredientOption[]
}

/** The groups a value is split by, as the menu has them */
const groupsOf = (varying: Varying<unknown>, menu: MenuOptions): MenuGroup[] =>
  varying.groupIds.map((id) => menu.groups.find((g) => g.id === id)).filter((g): g is MenuGroup => !!g)

/** What the menu's choices are, as one string: it changes when a customization is edited */
const menuSignature = (menu: MenuOptions) =>
  menu.groups.map((g) => `${g.id}:${g.options.map((o) => o.id).join(',')}`).join('|')

export function RecipeBuilder({ draft, onChange, menu, ingredients }: Props) {
  const t = useT()
  const [advanced, setAdvanced] = useState(false)
  const [state, setState] = useState<BuilderState>(() => reconstruct(draft, menu))

  // The cards hold option ids, so editing a customization on its own page
  // leaves them stale; re-read from the draft when the choices move
  const signature = menuSignature(menu)
  const [seen, setSeen] = useState(signature)
  if (seen !== signature) {
    setSeen(signature)
    setState(reconstruct(draft, menu))
  }

  const byValue = new Map(ingredients.map((i) => [i.value, i]))
  const options: ComboboxOption[] = ingredients.map((i) => ({
    value: i.value,
    label: i.label,
    hint: unitLabel(i.unit, t),
  }))

  const commit = (next: BuilderState) => {
    setState(next)
    onChange(compile(next, menu))
  }
  const update = (key: number, patch: Partial<IngredientSpec>) =>
    commit({
      ...state,
      ingredients: state.ingredients.map((i) => (i.key === key ? { ...i, ...patch } : i)),
    })
  const add = () =>
    commit({
      ...state,
      ingredients: [...state.ingredients, newIngredient()],
    })

  if (advanced) {
    return (
      <div className='flex flex-col gap-3'>
        <RecipeSlotsEditor draft={draft} onChange={onChange} menu={menu} ingredients={ingredients} />
        <Button
          type='button'
          variant='link'
          size='sm'
          className='h-auto self-start p-0'
          onClick={() => {
            setState(reconstruct(draft, menu))
            setAdvanced(false)
          }}
        >
          {t('simpleEditor')}
        </Button>
      </div>
    )
  }

  if (state.ingredients.length === 0 && state.custom.length === 0) {
    return (
      <Empty className='border border-dashed'>
        <EmptyHeader>
          <EmptyMedia variant='icon'>
            <CookingPot />
          </EmptyMedia>
          <EmptyTitle>{t('noIngredientsTitle')}</EmptyTitle>
          <EmptyDescription>{t('noIngredientsHint')}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button type='button' onClick={add}>
            <Plus />
            {t('addIngredient')}
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <div className='flex flex-col gap-4'>
      {state.ingredients.map((spec) => (
        <IngredientCard
          key={spec.key}
          spec={spec}
          menu={menu}
          options={options}
          byValue={byValue}
          ingredients={ingredients}
          onChange={(patch) => update(spec.key, patch)}
          onRemove={() =>
            commit({
              ...state,
              ingredients: state.ingredients.filter((i) => i.key !== spec.key),
            })
          }
        />
      ))}

      {state.custom.length > 0 && (
        <Alert>
          <SlidersHorizontal />
          <AlertTitle>{t('customRulesCount', { count: state.custom.length })}</AlertTitle>
          <AlertDescription>
            <div className='flex flex-wrap items-center gap-4'>
              <Button type='button' variant='link' size='sm' className='h-auto p-0' onClick={() => setAdvanced(true)}>
                {t('advancedEditor')}
              </Button>
              <Button
                type='button'
                variant='link'
                size='sm'
                className='text-muted-foreground h-auto p-0'
                onClick={() => commit({ ...state, custom: [] })}
              >
                {t('dropCustomRules')}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* No standing way into the slots editor: it is the older model, and
          the alert above is the only thing that still needs it */}
      <div>
        <Button type='button' variant='outline' size='sm' onClick={add}>
          <Plus />
          {t('addIngredient')}
        </Button>
      </div>
    </div>
  )
}

function IngredientCard({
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
