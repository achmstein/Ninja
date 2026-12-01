import { useState, type ReactNode } from 'react'
import { Check, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@ninja/ui/alert'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { formatQuantity, unitLabel, type RecipeDraft } from '@/features/inventory/public'
import { type MenuGroup, type MenuOption, type MenuOptions } from '../menu-options'
import { newIngredient, type BuilderState, type IngredientSpec } from '../recipe-cards'
import { compile, reconstruct } from '../recipe-cards-compile'
import {
  madeLines,
  newLineKey,
  removeLine,
  rescope,
  setAmount,
  setItem,
  standardChoice,
  takeOffer,
  type MadeLine,
} from '../recipe-make-one'
import { Quantity } from './recipe-builder-parts'
import { RecipeSlotsEditor, type IngredientOption } from './recipe-editor'

/**
 * The recipe written by making one. The owner picks the item the way a
 * customer orders it and sees what goes into that one: a handful of lines,
 * each an ingredient and an amount, each saying which of the picked choices
 * it is for (none: every sale). Picking another flavour shows that one's
 * lines, with what its siblings take offered a tap away. Nothing else is
 * asked: the rules are worked out from the lines (recipe-make-one.ts) and
 * compiled into what the till deducts (recipe-cards-compile.ts). What the
 * cards cannot express is kept as custom rules for the advanced editor.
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
  // The item as it is being made: the options picked, as a customer would
  const [chosen, setChosen] = useState<string[]>(() => standardChoice(menu))
  // Lines being typed: shown though they deduct nothing yet
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  // The one line opened into its fields
  const [active, setActive] = useState<string | null>(null)

  // The cards hold option ids, so editing a customization on its own page
  // leaves them stale; re-read from the draft when the choices move
  const signature = menuSignature(menu)
  const [seen, setSeen] = useState(signature)
  if (seen !== signature) {
    setSeen(signature)
    setState(reconstruct(draft, menu))
    setChosen(standardChoice(menu))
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
  const replace = (key: number, next: IngredientSpec | null) =>
    commit({ ...state, ingredients: state.ingredients.flatMap((i) => (i.key === key ? (next ? [next] : []) : [i])) })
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

  const chosenSet = new Set(chosen)
  const picked = chosen.map((id) => menu.byId.get(id)).filter((o): o is MenuOption => !!o)
  const lines = madeLines(state.ingredients, menu, chosenSet, open)

  const pickGroup = (group: MenuGroup, values: string[]) => {
    const siblings = new Set(group.options.map((o) => o.id))
    setChosen((prev) => [...prev.filter((id) => !siblings.has(id)), ...values])
    setActive(null)
  }

  const add = () => {
    const fresh = newIngredient()
    commit({ ...state, ingredients: [...state.ingredients, fresh] })
    focus(newLineKey(fresh))
  }

  return (
    <div className='flex flex-col gap-3'>
      {menu.groups.length > 0 && (
        <Section title={t('recipeMakeOne')}>
          <div className='flex flex-col gap-2 p-3'>
            {menu.groups.map((group) => {
              const inGroup = group.options.map((o) => o.id).filter((id) => chosenSet.has(id))
              const items = group.options.map((option) => (
                <ToggleGroupItem
                  key={option.id}
                  value={option.id}
                  className='data-[state=on]:bg-primary data-[state=on]:text-primary-foreground px-2.5 text-xs'
                >
                  {option.label}
                </ToggleGroupItem>
              ))
              return (
                <div key={group.id} className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                  <span className='text-muted-foreground w-24 shrink-0 text-xs leading-normal'>{group.label}</span>
                  {group.allowMultiple ? (
                    <ToggleGroup
                      type='multiple'
                      variant='outline'
                      size='sm'
                      value={inGroup}
                      onValueChange={(values) => pickGroup(group, values)}
                      className='flex-wrap'
                    >
                      {items}
                    </ToggleGroup>
                  ) : (
                    <ToggleGroup
                      type='single'
                      variant='outline'
                      size='sm'
                      value={inGroup[0] ?? ''}
                      onValueChange={(value) => pickGroup(group, value ? [value] : [])}
                      className='flex-wrap'
                    >
                      {items}
                    </ToggleGroup>
                  )}
                </div>
              )
            })}
          </div>
        </Section>
      )}

      <Section title={menu.groups.length > 0 ? t('recipeGoesIn') : t('everySale')}>
        <ul className='divide-y'>
          {lines.map((line) => {
            const unit = (line.item && byValue.get(line.item)?.unit) || ''
            const label = (line.item && byValue.get(line.item)?.label) || t('pickStockItem')
            const scope =
              line.combo.length === 0
                ? t('everySale')
                : t('recipeOnlyWith', { choices: line.combo.map((o) => o.label).join(' · ') })

            if (line.offered) {
              return (
                <li key={line.key}>
                  <button
                    type='button'
                    className='text-muted-foreground hover:bg-muted/50 flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm'
                    onClick={() => {
                      replace(line.spec.key, takeOffer(line, menu))
                      focus(line.key)
                    }}
                  >
                    <span className='flex min-w-0 items-center gap-1.5'>
                      <Plus className='size-3.5 shrink-0' />
                      <span className='truncate'>{label}</span>
                      <span className='tabular-nums'>{formatQuantity(line.amount, unit, t)}</span>
                    </span>
                    <span className='shrink-0 text-xs'>{t('recipeAddHere')}</span>
                  </button>
                </li>
              )
            }

            if (active !== line.key) {
              return (
                <li key={line.key}>
                  <button
                    type='button'
                    className='hover:bg-muted/50 flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm'
                    onClick={() => focus(line.key)}
                  >
                    <span className='min-w-0'>
                      <span className={cn('block truncate', !line.item && 'text-muted-foreground')}>{label}</span>
                      <span className='text-muted-foreground block text-xs'>{scope}</span>
                    </span>
                    <span className='shrink-0 tabular-nums'>
                      {parseFloat(line.amount) > 0 ? formatQuantity(line.amount, unit, t) : '—'}
                    </span>
                  </button>
                </li>
              )
            }

            return (
              <li key={line.key} className='bg-muted/40 flex flex-col gap-2.5 px-3 py-3'>
                <LineFields
                  line={line}
                  unit={unit}
                  options={options}
                  onItem={(item) => replace(line.spec.key, setItem(line, item, menu))}
                  onAmount={(amount) => replace(line.spec.key, setAmount(line, amount, menu))}
                  onRemove={() => {
                    setActive(null)
                    replace(line.spec.key, removeLine(line, menu))
                  }}
                  onDone={() => setActive(null)}
                />
                {picked.length > 0 && (
                  <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                    <span className='text-muted-foreground text-xs'>{t('recipeOnlyFor')}</span>
                    <ToggleGroup
                      type='multiple'
                      variant='outline'
                      size='sm'
                      className='flex-wrap'
                      value={line.combo.map((o) => o.id)}
                      onValueChange={(ids) => {
                        // One option per group: the newest tick of a group replaces its sibling
                        const ticked = ids.map((id) => menu.byId.get(id)).filter((o): o is MenuOption => !!o)
                        const added = ticked.find((o) => !line.combo.some((c) => c.id === o.id))
                        const next = ticked.filter((o) => o === added || o.groupIndex !== added?.groupIndex)
                        const moved = rescope(line, next, menu)
                        replace(line.spec.key, moved.spec)
                        focus(moved.key)
                      }}
                    >
                      {picked.map((option) => (
                        <ToggleGroupItem
                          key={option.id}
                          value={option.id}
                          className='data-[state=on]:bg-primary data-[state=on]:text-primary-foreground bg-background px-2.5 text-xs'
                        >
                          {option.label}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <div className={cn('p-2', lines.length > 0 && 'border-t')}>
          <Button type='button' variant='ghost' size='sm' className='text-muted-foreground' onClick={add}>
            <Plus />
            {t('addIngredient')}
          </Button>
        </div>
      </Section>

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

/** The opened line: which ingredient, how much, and the ways out */
function LineFields({
  line,
  unit,
  options,
  onItem,
  onAmount,
  onRemove,
  onDone,
}: {
  line: MadeLine
  unit: string
  options: ComboboxOption[]
  onItem: (item: string | null) => void
  onAmount: (amount: string) => void
  onRemove: () => void
  onDone: () => void
}) {
  const t = useT()
  return (
    <div className='flex items-center gap-1.5'>
      <div className='min-w-0 flex-1'>
        <Combobox value={line.item} onChange={onItem} options={options} placeholder={t('pickStockItem')} />
      </div>
      <div className='w-28 shrink-0'>
        <Quantity value={line.amount} unit={unit} onChange={onAmount} />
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
        onClick={onDone}
      >
        <Check />
      </Button>
    </div>
  )
}
