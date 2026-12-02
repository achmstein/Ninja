import { useState } from 'react'
import { Plus, SlidersHorizontal } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@ninja/ui/alert'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { type ComboboxOption } from '@/components/combobox'
import { Tip } from '@/components/tip'
import { unitLabel, type RecipeDraft } from '@/features/inventory/public'
import { type MenuOptions } from '../menu-options'
import { addLine, clearLine, keyGroupIds, lineKey, linesFor, setLine } from '../recipe-by-choice'
import { newIngredient, ONE, single, type BuilderState, type IngredientSpec } from '../recipe-cards'
import { compile, reconstruct } from '../recipe-cards-compile'
import { RecipeSlotsEditor, type IngredientOption } from './recipe-editor'
import { AddRow, Block, Line } from './recipe-line'
import { RecipeTableBlock } from './recipe-table-block'
import { RecipeWizard } from './recipe-wizard'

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
  // Ingredients kept with the ones the choices decide, whatever they hang on so far: being written there
  const [tabled, setTabled] = useState<ReadonlySet<number>>(new Set())
  // Groups with nothing written under them yet, opened to write the first line
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(new Set())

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

  const shown = state.ingredients
  const setIngredients = (next: IngredientSpec[]) => commit({ ...state, ingredients: next })
  const replace = (key: number, next: IngredientSpec | null) =>
    setIngredients(shown.flatMap((i) => (i.key === key ? (next ? [next] : []) : [i])))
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
  const always = shown.filter((spec) => !isTable(spec) && keyGroupIds(spec).length === 0)
  const tables = shown.filter(isTable)
  // A card one group decides is that group's lines; one several decide is a line of its own kind
  const byChoice = shown.filter((spec) => !isTable(spec))

  // A group nothing depends on by itself is not a block: an empty "by roast" beside the roast and
  // spice table reads as something forgotten. It waits as a chip under the recipe
  const used = (groupId: string) =>
    byChoice.some((spec) => {
      const ids = keyGroupIds(spec)
      return ids.length === 1 && ids[0] === groupId
    })
  const groupsShown = menu.groups.filter((g) => used(g.id) || unfolded.has(g.id))
  const groupsFolded = menu.groups.filter((g) => !groupsShown.includes(g))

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
                  <div className='flex flex-wrap items-center gap-x-4 gap-y-1'>
                    {menu.groups.length > 0 && (
                      <Button
                        type='button'
                        variant='link'
                        size='sm'
                        className='text-muted-foreground h-auto p-0 text-xs'
                        onClick={() => {
                          setTabled((prev) => new Set(prev).add(spec.key))
                          setActive(`wizard:${spec.key}`)
                        }}
                      >
                        {t('recipeVariesBy')}
                      </Button>
                    )}
                  </div>
                }
              />
            )
          })}
        </ul>
        <AddRow
          label={t('addIngredient')}
          onClick={() => {
            const fresh = newIngredient()
            setIngredients([...shown, fresh])
            setActive(`every:${fresh.key}`)
          }}
        />
      </Block>

      {/* What the customer's choices decide together (the bag by roast and by spice): read as its table, written by a wizard in the same place */}
      {tables.map((spec) => {
        const leave = () =>
          setTabled((prev) => {
            const next = new Set(prev)
            next.delete(spec.key)
            return next
          })
        if (active === `wizard:${spec.key}`) {
          return (
            <RecipeWizard
              key={spec.key}
              spec={spec}
              menu={menu}
              options={options}
              byValue={byValue}
              startAt={keyGroupIds(spec).length > 0 ? 2 : 1}
              onChange={(patch) => replace(spec.key, { ...spec, ...patch })}
              onRemove={() => {
                setActive(null)
                leave()
                replace(spec.key, null)
              }}
              onDone={() => {
                setActive(null)
                leave()
              }}
            />
          )
        }
        const prefix = `table:${spec.key}:`
        return (
          <RecipeTableBlock
            key={spec.key}
            spec={spec}
            menu={menu}
            options={options}
            byValue={byValue}
            active={active?.startsWith(prefix) ? active.slice(prefix.length) : null}
            onActive={(cell) => setActive(cell === null ? null : prefix + cell)}
            onChange={(patch) => replace(spec.key, { ...spec, ...patch })}
            onRemove={() => replace(spec.key, null)}
            onStructure={() => {
              setTabled((prev) => new Set(prev).add(spec.key))
              setActive(`wizard:${spec.key}`)
            }}
          />
        )
      })}
      {menu.groups.filter((g) => !g.allowMultiple).length > 1 && (
        <Button
          type='button'
          variant='outline'
          size='sm'
          className='self-start border-dashed'
          onClick={() => {
            const fresh = newIngredient()
            setIngredients([...shown, fresh])
            setTabled((prev) => new Set(prev).add(fresh.key))
            setActive(`wizard:${fresh.key}`)
          }}
        >
          <Plus />
          {t('recipeAddVarying')}
        </Button>
      )}

      {groupsShown.map((group) => (
        <Block
          key={group.id}
          title={t('recipeByChoice', { groups: group.label })}
          hint={group.allowMultiple ? t('recipeOnlyWhenPicked') : undefined}
          // Opened by its chip and nothing written under it: it can be put away again
          onClose={
            used(group.id)
              ? undefined
              : () => {
                  setActive(null)
                  setIngredients(
                    shown.filter((spec) => {
                      const ids = keyGroupIds(spec)
                      return !(ids.length === 1 && ids[0] === group.id)
                    })
                  )
                  setUnfolded((prev) => {
                    const next = new Set(prev)
                    next.delete(group.id)
                    return next
                  })
                }
          }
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
                      const spec = shown.find((s) => s.key === line.specKey)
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
                  <Tip label={t('addIngredient')}>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      className='text-muted-foreground size-8'
                      aria-label={`${t('addIngredient')}: ${option.label}`}
                      onClick={() => {
                        const added = addLine(byChoice, group, option.id, open)
                        setIngredients([...added.ingredients, ...tables])
                        focus(lineKey(added.specKey, option.id))
                      }}
                    >
                      <Plus />
                    </Button>
                  </Tip>
                </li>
              )
            })}
          </ul>
        </Block>
      ))}

      {groupsFolded.length > 0 && (
        <div className='flex flex-wrap items-center gap-1.5'>
          <span className='text-muted-foreground text-xs'>{t('recipeAddForGroup')}</span>
          {groupsFolded.map((group) => (
            <Button
              key={group.id}
              type='button'
              variant='outline'
              size='sm'
              className='h-7 border-dashed px-2.5 text-xs'
              onClick={() => setUnfolded((prev) => new Set(prev).add(group.id))}
            >
              <Plus />
              {group.label}
            </Button>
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
