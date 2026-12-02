import { useState } from 'react'
import { Plus, SlidersHorizontal } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@ninja/ui/alert'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { type ComboboxOption } from '@/components/combobox'
import { unitLabel, type RecipeDraft } from '@/features/inventory/public'
import { type MenuOptions } from '../menu-options'
import { addLine, clearLine, keyGroupIds, lineKey, linesFor, setLine } from '../recipe-by-choice'
import { newIngredient, ONE, single, type BuilderState, type IngredientSpec } from '../recipe-cards'
import { compile, reconstruct, representative } from '../recipe-cards-compile'
import {
  isSizeGroup,
  matchSiblings,
  multiplied,
  multiply,
  multiplyingGroups,
  setMultiple,
  unmultiply,
  type SiblingMatch,
} from '../recipe-smart'
import { RecipeDependsPanel } from './recipe-depends-panel'
import { RecipeSlotsEditor, type IngredientOption } from './recipe-editor'
import { AddRow, Block, Line } from './recipe-line'
import { SiblingOffer, SizeMultiple } from './recipe-smart-bits'
import { SmartLine } from './recipe-smart-line'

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
  const [tabled, setTabled] = useState<ReadonlySet<number>>(new Set())
  // A picked item with siblings on the shelf: the offer to use the one that matches the choice
  const [offer, setOffer] = useState<{ specKey: number; match: SiblingMatch } | null>(null)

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

  // A size that multiplies the recipe says so once, on the size; amounts are shown unmultiplied
  const multiples = multiplied(state.ingredients, menu)
  const view = state.ingredients.map((spec) => unmultiply(spec, menu, multiples))
  const shown = view.map((v) => v.spec)
  const followed = new Map(view.map((v) => [v.spec.key, v.groupIds]))
  const raw = new Map(state.ingredients.map((spec) => [spec.key, spec]))
  const written = (spec: IngredientSpec) => Object.values(spec.amount.cells).some((v) => parseFloat(v) > 0)
  const store = (spec: IngredientSpec): IngredientSpec => {
    const before = raw.get(spec.key)
    // An ingredient just added follows the sizes that multiply; one told not to stays as it was told
    const groupIds = before && written(before) ? (followed.get(spec.key) ?? []) : multiplyingGroups(menu, multiples)
    return multiply(spec, groupIds, menu, multiples)
  }
  const setIngredients = (next: IngredientSpec[]) => commit({ ...state, ingredients: next.map(store) })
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
  const sizes = multiplyingGroups(menu, multiples)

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
                onItem={(next) => {
                  replace(spec.key, { ...spec, item: single(next) })
                  const picked = next ? byValue.get(next) : undefined
                  const match = picked ? matchSiblings(picked, menu, ingredients) : null
                  setOffer(match ? { specKey: spec.key, match } : null)
                }}
                onAmount={(next) => replace(spec.key, { ...spec, amount: single(next) })}
                onRemove={() => {
                  setActive(null)
                  replace(spec.key, null)
                }}
                more={
                  offer?.specKey === spec.key ? (
                    <SiblingOffer
                      match={offer.match}
                      nameOf={nameOf}
                      onYes={() => {
                        replace(spec.key, { ...spec, item: offer.match.item })
                        setOffer(null)
                        setActive(`smart:${spec.key}`)
                      }}
                      onNo={() => setOffer(null)}
                    />
                  ) : (
                    <div className='flex flex-wrap items-center gap-x-4 gap-y-1'>
                      {sizes.length > 0 && written(spec) && (
                        <label className='text-muted-foreground flex items-center gap-1.5 text-xs'>
                          <input
                            type='checkbox'
                            checked={(followed.get(spec.key) ?? []).length > 0}
                            onChange={(e) =>
                              commit({
                                ...state,
                                ingredients: state.ingredients.map((i) =>
                                  i.key === spec.key
                                    ? multiply(spec, e.target.checked ? sizes : [], menu, multiples)
                                    : i
                                ),
                              })
                            }
                          />
                          {t('recipeFollowsSize')}
                        </label>
                      )}
                      {menu.groups.length > 0 && (
                        <Button
                          type='button'
                          variant='link'
                          size='sm'
                          className='text-muted-foreground h-auto p-0 text-xs'
                          onClick={() => {
                            setActive(null)
                            setTabled((prev) => new Set(prev).add(spec.key))
                          }}
                        >
                          {t('recipeVariesBy')}
                        </Button>
                      )}
                    </div>
                  )
                }
              />
            )
          })}
          {tables
            .filter((spec) => !tabled.has(spec.key))
            .map((spec) => {
              const key = `smart:${spec.key}`
              const cellPrefix = `${key}:`
              return (
                <SmartLine
                  key={key}
                  spec={spec}
                  menu={menu}
                  options={options}
                  byValue={byValue}
                  open={active === key || !!active?.startsWith(cellPrefix)}
                  cell={active?.startsWith(cellPrefix) ? active.slice(cellPrefix.length) : null}
                  onOpen={() => setActive(key)}
                  onClose={() => setActive(null)}
                  onCell={(cell) => setActive(cell === null ? key : cellPrefix + cell)}
                  onChange={(patch) => replace(spec.key, { ...spec, ...patch })}
                  onRemove={() => {
                    setActive(null)
                    replace(spec.key, null)
                  }}
                  onStructure={() => {
                    setActive(null)
                    setTabled((prev) => new Set(prev).add(spec.key))
                  }}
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

      {/* The ingredient several choices decide together (the bag by roast and by spice) has its own way in */}
      {menu.groups.filter((g) => !g.allowMultiple).length > 1 && (
        <Button
          type='button'
          variant='outline'
          size='sm'
          className='self-start'
          onClick={() => {
            const fresh = newIngredient()
            setIngredients([...shown, fresh])
            setActive(null)
            setTabled((prev) => new Set(prev).add(fresh.key))
          }}
        >
          <Plus />
          {t('recipeAddVarying')}
        </Button>
      )}

      {tables
        .filter((spec) => tabled.has(spec.key))
        .map((spec) => (
          <RecipeDependsPanel
            key={spec.key}
            spec={spec}
            menu={menu}
            ingredients={ingredients}
            onChange={(patch) => replace(spec.key, { ...spec, ...patch })}
            onRemove={() => replace(spec.key, null)}
            onDone={() => {
              setTabled((prev) => {
                const next = new Set(prev)
                next.delete(spec.key)
                return next
              })
              // Several choices decide it: its line opens on which kind goes with each
              if (keyGroupIds(spec).length > 1) setActive(`smart:${spec.key}`)
            }}
          />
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
                    {isSizeGroup(group) && option !== representative(group) && shown.some(written) && (
                      <SizeMultiple
                        value={multiples.get(option.id) ?? 1}
                        onPick={(k) =>
                          commit({ ...state, ingredients: setMultiple(state.ingredients, menu, option, k) })
                        }
                      />
                    )}
                    {lines.length === 0 && !(isSizeGroup(group) && option !== representative(group)) && (
                      <li className='text-muted-foreground py-1.5'>—</li>
                    )}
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
