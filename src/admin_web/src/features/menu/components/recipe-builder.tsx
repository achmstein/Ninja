import { useState, type ReactNode } from 'react'
import { Plus, SlidersHorizontal, Trash2, Waypoints } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@ninja/ui/alert'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { unitLabel, type RecipeDraft } from '@/features/inventory/public'
import { type MenuOptions } from '../menu-options'
import { addLine, clearLine, keyGroupIds, lineKey, linesFor, setLine } from '../recipe-by-choice'
import { newIngredient, ONE, single, type BuilderState, type IngredientSpec } from '../recipe-cards'
import { compile, reconstruct } from '../recipe-cards-compile'
import { Quantity } from './recipe-builder-parts'
import { RecipeSlotsEditor, type IngredientOption } from './recipe-editor'
import { IngredientCard } from './recipe-ingredient-card'

/**
 * The recipe written the way it is read back (recipe-summary.tsx): what
 * every sale takes, then, under each choice of each group, what that choice
 * takes. A line is an ingredient and an amount, nothing else. Only an
 * ingredient several groups decide together (the bag by roast and spice,
 * its amount by size) opens as a card with its own table. Underneath, each
 * line is a cell of an ingredient card (recipe-by-choice.ts), and the slot
 * draft the till reads is compiled from the cards (recipe-cards-compile.ts);
 * what the cards cannot express is kept as custom rules for the advanced
 * editor.
 */
type Props = {
  draft: RecipeDraft
  onChange: (draft: RecipeDraft) => void
  menu: MenuOptions
  ingredients: IngredientOption[]
}

/** What the menu's choices are, as one string: it changes when a customization is edited */
const menuSignature = (menu: MenuOptions) =>
  menu.groups.map((g) => `${g.id}:${g.options.map((o) => o.id).join(',')}`).join('|')

export function RecipeBuilder({ draft, onChange, menu, ingredients }: Props) {
  const t = useT()
  const [advanced, setAdvanced] = useState(false)
  const [state, setState] = useState<BuilderState>(() => reconstruct(draft, menu))
  // Lines being typed: shown though they deduct nothing yet
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  // Ingredients opened as a card with its own table, whatever they hang on so far
  const [tabled, setTabled] = useState<ReadonlySet<number>>(new Set())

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
  const unitOf = (item: string | null) => (item ? (byValue.get(item)?.unit ?? '') : '')

  const commit = (next: BuilderState) => {
    setState(next)
    onChange(compile(next, menu))
  }
  const setIngredients = (next: IngredientSpec[]) => commit({ ...state, ingredients: next })
  const replace = (key: number, next: IngredientSpec | null) =>
    setIngredients(state.ingredients.flatMap((i) => (i.key === key ? (next ? [next] : []) : [i])))
  const keepOpen = (key: string) => setOpen((prev) => new Set(prev).add(key))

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

  const isTable = (spec: IngredientSpec) => tabled.has(spec.key) || keyGroupIds(spec).length > 1
  const always = state.ingredients.filter((spec) => !isTable(spec) && keyGroupIds(spec).length === 0)
  const tables = state.ingredients.filter(isTable)
  // A card one group decides is that group's lines; one opened as a table stays a table
  const byChoice = state.ingredients.filter((spec) => !isTable(spec))

  const addAlways = () => {
    const fresh = newIngredient()
    setIngredients([...state.ingredients, fresh])
  }

  return (
    <div className='flex flex-col gap-3'>
      <Section title={t('everySale')}>
        <div className='flex flex-col gap-2 p-3'>
          {always.map((spec) => (
            <Line
              key={spec.key}
              item={spec.item.cells[ONE] ?? null}
              amount={spec.amount.cells[ONE] ?? ''}
              unit={unitOf(spec.item.cells[ONE] ?? null)}
              options={options}
              onItem={(item) => replace(spec.key, { ...spec, item: single(item) })}
              onAmount={(amount) => replace(spec.key, { ...spec, amount: single(amount) })}
              onRemove={() => replace(spec.key, null)}
              extra={
                menu.groups.length > 0 && (
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    className='text-muted-foreground size-8 shrink-0'
                    title={t('recipeSeveralChoices')}
                    aria-label={t('recipeSeveralChoices')}
                    onClick={() => setTabled((prev) => new Set(prev).add(spec.key))}
                  >
                    <Waypoints />
                  </Button>
                )
              }
            />
          ))}
          <AddButton onClick={addAlways} />
        </div>
      </Section>

      {menu.groups.map((group) => (
        <Section
          key={group.id}
          title={t('recipeByChoice', { groups: group.label })}
          hint={group.allowMultiple ? t('recipeOnlyWhenPicked') : undefined}
        >
          <ul className='divide-y'>
            {group.options.map((option) => {
              const lines = linesFor(byChoice, group, option.id, open)
              return (
                <li key={option.id} className='grid gap-x-3 gap-y-1.5 px-3 py-2 sm:grid-cols-[7rem_1fr]'>
                  <div className='pt-1.5 text-sm leading-normal font-medium'>{option.label}</div>
                  <div className='flex min-w-0 flex-col gap-2'>
                    {lines.map((line) => {
                      const spec = state.ingredients.find((s) => s.key === line.specKey)
                      if (!spec) return null
                      const key = lineKey(spec.key, option.id)
                      return (
                        <Line
                          key={key}
                          item={line.item}
                          amount={line.amount}
                          unit={unitOf(line.item)}
                          options={options}
                          onItem={(item) => {
                            keepOpen(key)
                            replace(spec.key, setLine(spec, group, option.id, { item }))
                          }}
                          onAmount={(amount) => {
                            keepOpen(key)
                            replace(spec.key, setLine(spec, group, option.id, { amount }))
                          }}
                          onRemove={() => {
                            const rest = new Set(open)
                            rest.delete(key)
                            setOpen(rest)
                            replace(spec.key, clearLine(spec, group, option.id, rest))
                          }}
                        />
                      )
                    })}
                    <AddButton
                      quiet={lines.length > 0}
                      onClick={() => {
                        const added = addLine(byChoice, group, option.id, open)
                        keepOpen(lineKey(added.specKey, option.id))
                        setIngredients([...added.ingredients, ...tables])
                      }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </Section>
      ))}

      {tables.length > 0 && (
        <div className='flex flex-col gap-3'>
          <div className='text-muted-foreground text-xs font-medium'>{t('recipeSeveralChoices')}</div>
          {tables.map((spec) => (
            <IngredientCard
              key={spec.key}
              spec={spec}
              menu={menu}
              options={options}
              byValue={byValue}
              ingredients={ingredients}
              onChange={(patch) => replace(spec.key, { ...spec, ...patch })}
              onRemove={() => replace(spec.key, null)}
            />
          ))}
        </div>
      )}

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
    </div>
  )
}

/** A titled block of the recipe, the same shape the summary reads it back in */
function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className='overflow-hidden rounded-lg border'>
      <header className='bg-muted/50 flex flex-wrap items-baseline justify-between gap-x-3 border-b px-3 py-1.5'>
        <h4 className='text-xs font-semibold'>{title}</h4>
        {hint && <span className='text-muted-foreground text-xs'>{hint}</span>}
      </header>
      {children}
    </section>
  )
}

/** One ingredient and how much of it */
function Line({
  item,
  amount,
  unit,
  options,
  onItem,
  onAmount,
  onRemove,
  extra,
}: {
  item: string | null
  amount: string
  unit: string
  options: ComboboxOption[]
  onItem: (item: string | null) => void
  onAmount: (amount: string) => void
  onRemove: () => void
  extra?: ReactNode
}) {
  const t = useT()
  return (
    <div className='flex items-center gap-1.5'>
      <div className='min-w-0 flex-1'>
        <Combobox value={item} onChange={onItem} options={options} placeholder={t('pickStockItem')} />
      </div>
      <div className='w-28 shrink-0'>
        <Quantity value={amount} unit={unit} onChange={onAmount} />
      </div>
      {extra}
      <Button
        type='button'
        variant='ghost'
        size='icon'
        className='text-muted-foreground hover:text-destructive size-8 shrink-0'
        aria-label={t('removeLine')}
        onClick={onRemove}
      >
        <Trash2 />
      </Button>
    </div>
  )
}

function AddButton({ onClick, quiet }: { onClick: () => void; quiet?: boolean }) {
  const t = useT()
  return (
    <Button
      type='button'
      variant='ghost'
      size='sm'
      className={
        quiet
          ? 'text-muted-foreground h-7 self-start px-2 text-xs'
          : 'text-muted-foreground h-8 self-start border border-dashed px-2.5'
      }
      onClick={onClick}
    >
      <Plus />
      {t('addIngredient')}
    </Button>
  )
}
