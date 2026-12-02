// The recipe lab: a different way to write a recipe, to be tried before any of it goes into the app.
// The recipe is a card (the item as ordered when nothing is touched) and a sheet per choice laid over
// it, holding only what that choice changes. Picking a choice lays its sheet on the card and what it
// changes is written there, as a correction on the card's own lines. Picking several stacks them and
// shows the item as sold; where two sheets name different items for one line, the lab asks once for
// the two together, with the shelf item whose name fits already offered.
// Built to one HTML file by build.mjs. Sample only: its model (model.ts) is not the app's.
import { useState } from 'react'
import ReactDOM from 'react-dom/client'
import { ArrowLeft, Check, Layers, Plus, RotateCcw, Sparkles, Trash2, X } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { ITEMS } from './data'
import {
  change,
  keyIds,
  newLine,
  putLine,
  questions,
  resolve,
  setScale,
  sheetCount,
  sheetKey,
  type Group,
  type Item,
  type Line,
  type Option,
  type Recipe,
  type Resolved,
} from './model'
import './mock.css'

/** A colour per group of choices: its tabs, its sheet behind the card, its marks */
const TONES = [
  { on: 'bg-amber-500 border-amber-500 text-white', off: 'border-amber-300 bg-amber-50 text-amber-900', sheet: 'bg-amber-300', chip: 'bg-amber-100 text-amber-900' },
  { on: 'bg-sky-500 border-sky-500 text-white', off: 'border-sky-300 bg-sky-50 text-sky-900', sheet: 'bg-sky-300', chip: 'bg-sky-100 text-sky-900' },
  { on: 'bg-rose-500 border-rose-500 text-white', off: 'border-rose-300 bg-rose-50 text-rose-900', sheet: 'bg-rose-300', chip: 'bg-rose-100 text-rose-900' },
  { on: 'bg-emerald-500 border-emerald-500 text-white', off: 'border-emerald-300 bg-emerald-50 text-emerald-900', sheet: 'bg-emerald-300', chip: 'bg-emerald-100 text-emerald-900' },
  { on: 'bg-violet-500 border-violet-500 text-white', off: 'border-violet-300 bg-violet-50 text-violet-900', sheet: 'bg-violet-300', chip: 'bg-violet-100 text-violet-900' },
]

const fmt = (n: number) => String(Math.round(n * 100) / 100)

function Lab({ item, recipe, onRecipe }: { item: Item; recipe: Recipe; onRecipe: (next: Recipe) => void }) {
  // What is picked in each group: the standard option of a pick-one group, nothing of an add-on group
  const [picks, setPicks] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(item.groups.map((g) => [g.id, g.multi ? [] : g.options.filter((o) => o.standard).map((o) => o.id)]))
  )
  const [open, setOpen] = useState<string | null>(null)

  const toneOf = new Map<string, (typeof TONES)[number]>()
  const optionOf = new Map<string, Option>()
  item.groups.forEach((g, i) =>
    g.options.forEach((o) => {
      toneOf.set(o.id, TONES[i % TONES.length])
      optionOf.set(o.id, o)
    })
  )
  const stockOf = new Map(item.stock.map((s) => [s.id, s]))
  const options: ComboboxOption[] = item.stock.map((s) => ({ value: s.id, label: s.name, hint: s.unit }))
  const nameOf = (id: string | null) => (id && stockOf.get(id)?.name) || 'اختر صنفًا'
  const unitOf = (id: string | null) => (id && stockOf.get(id)?.unit) || ''
  const optionName = (id: string) => optionOf.get(id)?.name ?? '?'

  // The sheets on the card: every picked option that is not its group's standard
  const laid = item.groups.flatMap((g) => (picks[g.id] ?? []).filter((id) => !optionOf.get(id)?.standard))
  const mode = laid.length === 0 ? 'base' : laid.length === 1 ? 'sheet' : 'stack'
  const key = mode === 'base' ? 'base' : sheetKey(laid)
  const sheet = mode === 'sheet' ? recipe.sheets[key] : undefined
  const lines = resolve(recipe, laid)
  const asked = questions({ ...item, recipe })

  const pick = (group: Group, option: Option) => {
    setOpen(null)
    setPicks((prev) => {
      const now = prev[group.id] ?? []
      if (group.multi) {
        return { ...prev, [group.id]: now.includes(option.id) ? now.filter((id) => id !== option.id) : [...now, option.id] }
      }
      return { ...prev, [group.id]: [option.id] }
    })
  }
  const backToCard = () => {
    setOpen(null)
    setPicks(Object.fromEntries(item.groups.map((g) => [g.id, g.multi ? [] : g.options.filter((o) => o.standard).map((o) => o.id)])))
  }

  const standard = item.groups.flatMap((g) => g.options.filter((o) => o.standard).map((o) => o.name))

  return (
    <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]'>
      <div className='flex flex-col gap-5'>
        {/* The tabs: every choice is a sheet waiting to be laid on the card */}
        <div className='flex flex-col gap-2'>
          {item.groups.map((group, i) => {
            const tone = TONES[i % TONES.length]
            return (
              <div key={group.id} className='flex flex-wrap items-center gap-x-3 gap-y-1.5'>
                <span className='text-muted-foreground w-20 shrink-0 text-xs'>{group.name}</span>
                <div className='flex flex-wrap gap-1.5'>
                  {group.options.map((option) => {
                    const on = (picks[group.id] ?? []).includes(option.id)
                    const count = sheetCount(recipe.sheets[option.id])
                    return (
                      <button
                        key={option.id}
                        type='button'
                        onClick={() => pick(group, option)}
                        className={cn(
                          'relative rounded-full border px-3 py-1 text-sm transition-all',
                          option.standard
                            ? on
                              ? 'border-foreground/20 bg-foreground/5 text-foreground'
                              : 'text-muted-foreground border-dashed'
                            : on
                              ? cn(tone.on, 'shadow-md')
                              : tone.off
                        )}
                      >
                        {option.name}
                        {option.standard && <span className='text-muted-foreground ms-1.5 text-[10px]'>الأساسي</span>}
                        {!option.standard && count > 0 && (
                          <span className={cn('ms-1.5 rounded-full px-1.5 text-[10px] tabular-nums', on ? 'bg-white/25' : 'bg-white')}>
                            {count}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        {/* The card, with the sheets laid on it showing behind */}
        <div className='relative mx-auto w-full max-w-xl pt-3 pe-4'>
          {laid.map((id, i) => (
            <div
              key={id}
              className={cn('absolute inset-0 rounded-2xl opacity-80 transition-transform duration-300', toneOf.get(id)?.sheet)}
              style={{ transform: `translate(${-7 * (laid.length - i)}px, ${-5 * (laid.length - i)}px) rotate(${(i % 2 ? 1 : -1) * 0.8}deg)` }}
            />
          ))}
          <div className='bg-card relative rounded-2xl border shadow-xl'>
            <div className='border-b border-dashed px-5 py-4'>
              {mode === 'base' && (
                <>
                  <div className='text-lg font-semibold'>الطلب الأساسي</div>
                  <div className='text-muted-foreground mt-0.5 text-xs'>
                    {standard.length > 0 ? `كما يُطلب دون تغيير: ${standard.join(' · ')}` : 'ما يدخل في كل طلب'}
                  </div>
                </>
              )}
              {mode === 'sheet' && (
                <>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='text-lg font-semibold'>
                      ما الذي يتغيّر مع{' '}
                      <span className={cn('rounded-md px-2 py-0.5', toneOf.get(laid[0])?.chip)}>{optionName(laid[0])}</span>؟
                    </div>
                    <Button type='button' variant='ghost' size='sm' onClick={backToCard}>
                      <ArrowLeft />
                      الأساسي
                    </Button>
                  </div>
                  <div className='mt-2 flex flex-wrap items-center gap-1.5 text-xs'>
                    <span className='text-muted-foreground'>يضاعف كل الكميات:</span>
                    {[undefined, 1.5, 2, 3].map((k) => (
                      <button
                        key={k ?? 0}
                        type='button'
                        onClick={() => onRecipe(setScale(recipe, key, k))}
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 tabular-nums',
                          (sheet?.scale ?? undefined) === k ? 'bg-foreground text-background border-foreground' : 'bg-background'
                        )}
                      >
                        {k ? `×${k}` : 'لا'}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {mode === 'stack' && (
                <>
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex flex-wrap items-center gap-1.5 text-lg font-semibold'>
                      <Layers className='size-5' />
                      معًا:
                      {laid.map((id) => (
                        <span key={id} className={cn('rounded-md px-2 py-0.5 text-base', toneOf.get(id)?.chip)}>
                          {optionName(id)}
                        </span>
                      ))}
                    </div>
                    <Button type='button' variant='ghost' size='sm' onClick={backToCard}>
                      <ArrowLeft />
                      الأساسي
                    </Button>
                  </div>
                  <div className='text-muted-foreground mt-0.5 text-xs'>
                    هذا ما يُخصم عند بيعه هكذا. للتعديل اختر تغييرًا واحدًا فقط.
                  </div>
                </>
              )}
            </div>

            <ul className='divide-y divide-dashed'>
              {lines.map((r) => (
                <Row
                  key={r.line.id}
                  r={r}
                  mode={mode}
                  sheetKeyNow={key}
                  scaled={!!sheet?.scale}
                  kept={!!sheet?.changes[r.line.id]?.keep}
                  open={open === r.line.id}
                  onOpen={() => setOpen(mode === 'stack' ? null : r.line.id)}
                  onClose={() => setOpen(null)}
                  options={options}
                  nameOf={nameOf}
                  unitOf={unitOf}
                  optionName={optionName}
                  recipe={recipe}
                  onRecipe={onRecipe}
                />
              ))}
              {lines.length === 0 && (
                <li className='text-muted-foreground px-5 py-6 text-center text-sm'>
                  البطاقة فارغة. ابدأ بما يدخل في الطلب الأساسي.
                </li>
              )}
            </ul>

            {mode !== 'stack' && (
              <div className='border-t border-dashed p-2'>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='text-muted-foreground'
                  onClick={() => {
                    const line = newLine()
                    onRecipe(putLine(recipe, key, line))
                    setOpen(line.id)
                  }}
                >
                  <Plus />
                  {mode === 'base' ? 'أضف مكوّنًا للأساسي' : `أضف مكوّنًا مع «${optionName(laid[0])}» فقط`}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Beside the card: what the lab needs answered, and every sheet at a glance */}
      <div className='flex flex-col gap-4'>
        {asked.length > 0 && (
          <div className='rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-1.5 font-medium text-amber-900'>
                <Sparkles className='size-4' />
                {asked.length === 1 ? 'تركيبة تحتاج إجابة' : `${asked.length} تركيبات تحتاج إجابة`}
              </div>
              {asked.some((q) => q.suggestion) && (
                <Button
                  type='button'
                  size='sm'
                  onClick={() => {
                    let next = recipe
                    for (const q of asked) {
                      const line = recipe.base.find((l) => l.id === q.lineId)
                      if (q.suggestion && line) next = change(next, q.answerKey, line, { item: q.suggestion })
                    }
                    onRecipe(next)
                  }}
                >
                  <Check />
                  اقبل الاقتراحات
                </Button>
              )}
            </div>
            <ul className='mt-2 space-y-2'>
              {asked.map((q) => {
                const line = recipe.base.find((l) => l.id === q.lineId)
                if (!line) return null
                return (
                  <li key={`${q.answerKey}:${q.lineId}`} className='bg-background rounded-lg border p-2'>
                    <div className='mb-1.5 flex flex-wrap items-center gap-1 text-xs'>
                      {q.keys.map((id) => (
                        <span key={id} className={cn('rounded px-1.5 py-0.5', toneOf.get(id)?.chip)}>
                          {optionName(id)}
                        </span>
                      ))}
                      <span className='text-muted-foreground'>معًا: أي صنف بدل «{nameOf(line.item)}»؟</span>
                    </div>
                    <Combobox
                      value={null}
                      onChange={(value) => value && onRecipe(change(recipe, q.answerKey, line, { item: value }))}
                      options={options}
                      placeholder={q.suggestion ? `المقترح: ${nameOf(q.suggestion)}` : 'اختر الصنف'}
                      hintInListOnly
                    />
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        <div className='bg-card rounded-xl border p-3 text-sm'>
          <div className='mb-2 font-medium'>كل التغييرات</div>
          {Object.keys(recipe.sheets).length === 0 ? (
            <p className='text-muted-foreground text-xs'>
              لا تغييرات بعد. اختر أي اختيار من الأعلى، واكتب على البطاقة ما يتغيّر معه.
            </p>
          ) : (
            <ul className='space-y-2'>
              {Object.entries(recipe.sheets).map(([k, s]) => (
                <li key={k} className='flex flex-col gap-1'>
                  <div className='flex flex-wrap items-center gap-1'>
                    {keyIds(k).map((id) => (
                      <span key={id} className={cn('rounded px-1.5 py-0.5 text-xs', toneOf.get(id)?.chip)}>
                        {optionName(id)}
                      </span>
                    ))}
                  </div>
                  <ul className='text-muted-foreground space-y-0.5 text-xs'>
                    {s.scale && <li>كل الكميات ×{s.scale}</li>}
                    {Object.entries(s.changes).map(([lineId, c]) => {
                      const line =
                        recipe.base.find((l) => l.id === lineId) ??
                        Object.values(recipe.sheets)
                          .flatMap((x) => x.adds)
                          .find((l) => l.id === lineId)
                      if (!line) return null
                      const was = nameOf(line.item)
                      if (c.removed) return <li key={lineId}>بدون {was}</li>
                      return (
                        <li key={lineId}>
                          {c.item !== undefined ? `${was} ← ${nameOf(c.item)}` : was}
                          {c.amount !== undefined && ` · ${fmt(c.amount)} ${unitOf(c.item ?? line.item)}`}
                          {c.keep && ' · لا يتضاعف'}
                        </li>
                      )
                    })}
                    {s.adds.map((l) => (
                      <li key={l.id}>
                        + {nameOf(l.item)} {l.amount ? `${fmt(l.amount)} ${unitOf(l.item)}` : ''}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

/** One line of the card: read as text with what the sheet changed marked on it; tapped, its fields */
function Row({
  r,
  mode,
  sheetKeyNow,
  scaled,
  kept,
  open,
  onOpen,
  onClose,
  options,
  nameOf,
  unitOf,
  optionName,
  recipe,
  onRecipe,
}: {
  r: Resolved
  mode: 'base' | 'sheet' | 'stack'
  sheetKeyNow: string
  scaled: boolean
  kept: boolean
  open: boolean
  onOpen: () => void
  onClose: () => void
  options: ComboboxOption[]
  nameOf: (id: string | null) => string
  unitOf: (id: string | null) => string
  optionName: (id: string) => string
  recipe: Recipe
  onRecipe: (next: Recipe) => void
}) {
  const own = r.origin === sheetKeyNow || mode === 'base'
  const added = r.origin !== 'base'
  const line = r.line
  const unit = unitOf(r.item ?? line.item)
  const amountChanged = r.amountNote !== 'same'

  if (open && mode !== 'stack') {
    // The line's own home (the card, or the sheet that added it) rewrites the line; a sheet over it writes a change
    const setItem = (item: string | null) =>
      onRecipe(own ? putLine(recipe, r.origin, { ...line, item }) : change(recipe, sheetKeyNow, line, { item }))
    const setAmount = (raw: string) => {
      const amount = raw === '' ? null : Number(raw)
      if (own) onRecipe(putLine(recipe, r.origin, { ...line, amount }))
      else if (amount !== null) onRecipe(change(recipe, sheetKeyNow, line, { amount, removed: false }))
    }
    return (
      <li className='bg-muted/40 flex flex-col gap-2 px-5 py-3'>
        <div className='flex items-center gap-1.5'>
          <div className='min-w-0 flex-1'>
            <Combobox
              value={own ? line.item : r.item}
              onChange={setItem}
              options={options}
              placeholder='اختر صنفًا'
              hintInListOnly
            />
          </div>
          <div className='border-input bg-background flex h-8 w-28 shrink-0 items-center rounded-md border px-2'>
            <input
              type='number'
              min='0'
              step='any'
              aria-label='الكمية'
              placeholder='0'
              className='w-full bg-transparent text-end text-sm tabular-nums outline-none'
              value={own ? (line.amount ?? '') : r.removed ? '' : r.amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <span className='text-muted-foreground ms-1.5 text-xs'>{unit}</span>
          </div>
          <Button type='button' variant='ghost' size='icon' className='size-8 shrink-0' aria-label='تم' onClick={onClose}>
            <Check />
          </Button>
        </div>
        <div className='flex flex-wrap items-center gap-1.5'>
          {own ? (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              className='text-muted-foreground hover:text-destructive h-7 text-xs'
              onClick={() => {
                onClose()
                onRecipe(putLine(recipe, r.origin, line, true))
              }}
            >
              <Trash2 />
              احذف المكوّن
            </Button>
          ) : (
            <>
              <Button
                type='button'
                variant={r.removed ? 'default' : 'outline'}
                size='sm'
                className='h-7 text-xs'
                onClick={() => onRecipe(change(recipe, sheetKeyNow, line, { removed: !r.removed }))}
              >
                <X />
                بدونه مع «{optionName(sheetKeyNow)}»
              </Button>
              {scaled && (
                <Button
                  type='button'
                  variant={kept ? 'default' : 'outline'}
                  size='sm'
                  className='h-7 text-xs'
                  onClick={() => onRecipe(change(recipe, sheetKeyNow, line, { keep: !kept }))}
                >
                  لا يتضاعف
                </Button>
              )}
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='text-muted-foreground h-7 text-xs'
                onClick={() => onRecipe(change(recipe, sheetKeyNow, line, null))}
              >
                <RotateCcw />
                كما في الأساسي
              </Button>
            </>
          )}
        </div>
      </li>
    )
  }

  return (
    <li>
      <button
        type='button'
        onClick={onOpen}
        className={cn(
          'flex w-full items-baseline justify-between gap-3 px-5 py-2.5 text-start',
          mode !== 'stack' && 'hover:bg-muted/50',
          added && mode !== 'base' && 'bg-emerald-50',
          r.removed && 'bg-rose-50'
        )}
      >
        <span className='min-w-0'>
          {added && mode !== 'base' && <span className='me-1.5 font-semibold text-emerald-600'>+</span>}
          {r.itemConflict ? (
            <span className='font-medium text-amber-700'>{nameOf(line.item)} ؟ تحتاج إجابة للتركيبة</span>
          ) : r.itemChanged ? (
            <>
              <span className='text-muted-foreground line-through'>{nameOf(line.item)}</span>
              <span className='text-muted-foreground mx-1.5'>←</span>
              <span className='font-semibold'>{nameOf(r.item)}</span>
            </>
          ) : (
            <span className={cn(r.removed && 'text-muted-foreground line-through', !line.item && 'text-muted-foreground')}>
              {nameOf(line.item)}
            </span>
          )}
          {r.removed && <span className='ms-2 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] text-rose-700'>بدون</span>}
        </span>
        <span className='flex shrink-0 items-baseline gap-1.5 tabular-nums'>
          {amountChanged && !r.removed && line.amount !== null && (
            <span className='text-muted-foreground text-xs line-through'>{fmt(line.amount)}</span>
          )}
          <span className={cn(amountChanged && !r.removed && 'font-semibold', r.removed && 'text-muted-foreground line-through')}>
            {r.removed ? fmt(line.amount ?? 0) : r.amount ? fmt(r.amount) : '—'} {unit}
          </span>
          {r.amountNote === 'worked-out' && (
            <span className='rounded bg-sky-100 px-1.5 py-0.5 text-[10px] text-sky-700'>محسوبة</span>
          )}
        </span>
      </button>
    </li>
  )
}

function App() {
  const [at, setAt] = useState(0)
  const [recipes, setRecipes] = useState<Record<string, Recipe>>(() => Object.fromEntries(ITEMS.map((i) => [i.id, i.recipe])))
  const item = ITEMS[at]

  return (
    <div className='bg-muted/40 min-h-svh'>
      <div className='mx-auto flex max-w-5xl flex-col gap-5 p-5'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <div className='text-xl font-semibold'>الوصفة: بطاقة وشفّافات</div>
            <div className='text-muted-foreground text-xs'>
              اكتب الطلب الأساسي مرة واحدة، ثم اختر أي اختيار واكتب ما يتغيّر معه فقط.
            </div>
          </div>
          <div className='flex flex-wrap gap-1.5'>
            {ITEMS.map((it, i) => (
              <button
                key={it.id}
                type='button'
                onClick={() => setAt(i)}
                className={cn(
                  'rounded-md border px-3 py-1.5 text-sm',
                  i === at ? 'bg-primary text-primary-foreground border-primary' : 'bg-background'
                )}
              >
                {it.name}
              </button>
            ))}
          </div>
        </div>
        <Lab
          key={item.id}
          item={item}
          recipe={recipes[item.id]}
          onRecipe={(next) => setRecipes((prev) => ({ ...prev, [item.id]: next }))}
        />
      </div>
    </div>
  )
}

useLanguage.getState().setLanguage('ar')
document.documentElement.dir = 'rtl'
document.documentElement.lang = 'ar'
ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
