import { useState, type ReactNode } from 'react'
import { Check, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@ninja/ui/alert'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { formatQuantity, unitLabel, type RecipeDraft } from '@/features/inventory/public'
import { type MenuOptions } from '../menu-options'
import { addLine, clearLine, keyGroupIds, lineKey, linesFor, setLine } from '../recipe-by-choice'
import { newIngredient, ONE, single, type BuilderState, type IngredientSpec } from '../recipe-cards'
import { compile, reconstruct } from '../recipe-cards-compile'
import { Quantity } from './recipe-builder-parts'
import { RecipeSlotsEditor, type IngredientOption } from './recipe-editor'
import { IngredientCard } from './recipe-ingredient-card'

/**
 * The recipe edited where it is read. The editor is the summary
 * (recipe-summary.tsx) with its lines open to a tap: what every sale takes,
 * then, group by group, what each choice takes, every line an ingredient
 * and its amount in plain text. A tapped line turns into its two fields and
 * back; a plus adds a line where it stands. Nothing else is on the page.
 * Only an ingredient several groups decide together (the bag by roast and
 * spice) opens as a card with its own table, from the line it started as.
 * Underneath, a line is a cell of an ingredient card (recipe-by-choice.ts)
 * and the cards compile to what the till deducts (recipe-cards-compile.ts);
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
  // The one line opened into its fields
  const [active, setActive] = useState<string | null>(null)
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
  const nameOf = (item: string | null) => (item && byValue.get(item)?.label) || null
  const unitOf = (item: string | null) => (item && byValue.get(item)?.unit) || ''

  const commit = (next: BuilderState) => {
    setState(next)
    onChange(compile(next, menu))
  }
  const setIngredients = (next: IngredientSpec[]) => commit({ ...state, ingredients: next })
  const replace = (key: number, next: IngredientSpec | null) =>
    setIngredients(state.ingredients.flatMap((i) => (i.key === key ? (next ? [next] : []) : [i])))
  const focus = (key: string) => {
    setOpen((prev) => new Set(prev).add(key))
    setActive(key)
  }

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

  return (
    <div className='flex flex-col gap-2 text-sm'>
      <Block title={t('everySale')}>
        <ul className='px-3 py-1'>
          {always.map((spec) => {
            const key = `every:${spec.key}`
            const item = spec.item.cells[ONE] ?? null
            const amount = spec.amount.cells[ONE] ?? ''
            return (
              <Line
                key={key}
                name={nameOf(item)}
                item={item}
                amount={amount}
                unit={unitOf(item)}
                options={options}
                active={active === key}
                onOpen={() => setActive(key)}
                onClose={() => setActive(null)}
                onItem={(next) => replace(spec.key, { ...spec, item: single(next) })}
                onAmount={(next) => replace(spec.key, { ...spec, amount: single(next) })}
                onRemove={() => {
                  setActive(null)
                  replace(spec.key, null)
                }}
                more={
                  menu.groups.length > 0 && (
                    <Button
                      type='button'
                      variant='link'
                      size='sm'
                      className='text-muted-foreground h-auto self-start p-0 text-xs'
                      onClick={() => {
                        setActive(null)
                        setTabled((prev) => new Set(prev).add(spec.key))
                      }}
                    >
                      {t('recipeVariesBy')}
                    </Button>
                  )
                }
              />
            )
          })}
        </ul>
        <AddRow
          label={t('addIngredient')}
          onClick={() => {
            const fresh = newIngredient()
            setIngredients([...state.ingredients, fresh])
            setActive(`every:${fresh.key}`)
          }}
        />
      </Block>

      {tables.map((spec) => (
        <div key={spec.key} className='flex flex-col gap-2'>
          <IngredientCard
            spec={spec}
            menu={menu}
            options={options}
            byValue={byValue}
            ingredients={ingredients}
            onChange={(patch) => replace(spec.key, { ...spec, ...patch })}
            onRemove={() => replace(spec.key, null)}
          />
          {tabled.has(spec.key) && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='self-end'
              onClick={() =>
                setTabled((prev) => {
                  const next = new Set(prev)
                  next.delete(spec.key)
                  return next
                })
              }
            >
              <Check />
              {t('done')}
            </Button>
          )}
        </div>
      ))}

      {menu.groups.map((group) => (
        <Block
          key={group.id}
          title={t('recipeByChoice', { groups: group.label })}
          hint={group.allowMultiple ? t('recipeOnlyWhenPicked') : undefined}
        >
          <ul className='divide-y'>
            {group.options.map((option) => {
              const lines = linesFor(byChoice, group, option.id, open)
              return (
                <li
                  key={option.id}
                  className='grid grid-cols-[minmax(4.5rem,30%)_1fr_auto] items-start gap-x-3 ps-3 pe-1'
                >
                  <div className='min-w-0 py-1.5 font-medium'>{option.label}</div>
                  <ul className='min-w-0'>
                    {lines.map((line) => {
                      const spec = state.ingredients.find((s) => s.key === line.specKey)
                      if (!spec) return null
                      const key = lineKey(spec.key, option.id)
                      return (
                        <Line
                          key={key}
                          name={nameOf(line.item)}
                          item={line.item}
                          amount={line.amount}
                          unit={unitOf(line.item)}
                          options={options}
                          active={active === key}
                          onOpen={() => focus(key)}
                          onClose={() => setActive(null)}
                          onItem={(item) => replace(spec.key, setLine(spec, group, option.id, { item }))}
                          onAmount={(amount) => replace(spec.key, setLine(spec, group, option.id, { amount }))}
                          onRemove={() => {
                            const rest = new Set(open)
                            rest.delete(key)
                            setOpen(rest)
                            setActive(null)
                            replace(spec.key, clearLine(spec, group, option.id, rest))
                          }}
                        />
                      )
                    })}
                    {lines.length === 0 && <li className='text-muted-foreground py-1.5'>—</li>}
                  </ul>
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    className='text-muted-foreground size-8'
                    aria-label={`${t('addIngredient')}: ${option.label}`}
                    title={t('addIngredient')}
                    onClick={() => {
                      const added = addLine(byChoice, group, option.id, open)
                      setIngredients([...added.ingredients, ...tables])
                      focus(lineKey(added.specKey, option.id))
                    }}
                  >
                    <Plus />
                  </Button>
                </li>
              )
            })}
          </ul>
        </Block>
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
    </div>
  )
}

/** A titled block of the recipe, drawn as the summary draws it */
function Block({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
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

/** The foot of a block: one more line */
function AddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className='border-t px-1 py-1'>
      <Button type='button' variant='ghost' size='sm' className='text-muted-foreground h-8' onClick={onClick}>
        <Plus />
        {label}
      </Button>
    </div>
  )
}

/**
 * One ingredient and how much of it. Read, it is the summary's line: the
 * name, and the amount at the far end. Tapped, it is its two fields, with
 * the bin and a tick to close it.
 */
function Line({
  name,
  item,
  amount,
  unit,
  options,
  active,
  onOpen,
  onClose,
  onItem,
  onAmount,
  onRemove,
  more,
}: {
  name: string | null
  item: string | null
  amount: string
  unit: string
  options: ComboboxOption[]
  active: boolean
  onOpen: () => void
  onClose: () => void
  onItem: (item: string | null) => void
  onAmount: (amount: string) => void
  onRemove: () => void
  more?: ReactNode
}) {
  const t = useT()

  if (!active) {
    return (
      <li>
        <button
          type='button'
          className='hover:bg-muted/60 -mx-1.5 flex w-[calc(100%+0.75rem)] items-baseline justify-between gap-x-3 rounded-md px-1.5 py-1.5 text-start'
          onClick={onOpen}
        >
          <span className={cn('min-w-0', !name && 'text-muted-foreground')}>{name ?? t('pickStockItem')}</span>
          <span className='shrink-0 tabular-nums'>
            {parseFloat(amount) > 0 ? formatQuantity(amount, unit, t) : '—'}
          </span>
        </button>
      </li>
    )
  }

  return (
    <li className='flex flex-col gap-1.5 py-1.5'>
      <div className='flex items-center gap-1.5'>
        <div className='min-w-0 flex-1'>
          <Combobox value={item} onChange={onItem} options={options} placeholder={t('pickStockItem')} />
        </div>
        <div className='w-28 shrink-0'>
          <Quantity value={amount} unit={unit} onChange={onAmount} />
        </div>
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
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='size-8 shrink-0'
          aria-label={t('done')}
          onClick={onClose}
        >
          <Check />
        </Button>
      </div>
      {more}
    </li>
  )
}
