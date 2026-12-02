// The recipe interview: a different way to write a recipe, to be tried before any of it goes into
// the app. Ninja asks one plain question at a time and the owner answers it: what goes into the
// item as it is ordered untouched, whether a group of choices changes anything, what each choice
// uses (starting from the standard, so only what differs is touched), and, where two choices name
// different items for the same thing, whether the item Ninja matched from the shelf's names is
// right. The recipe builds itself beside the questions in the admin's own summary.
// Drawn with the admin's components. Built to one HTML file by build.mjs. Sample only: its model
// (model.ts) is not the app's, and engine.ts writes it out as the app's engine would keep it.
import { useEffect, useState, type ReactNode } from 'react'
import ReactDOM from 'react-dom/client'
import { ArrowLeft, ArrowRight, Check, CircleCheck, Plus, RotateCcw, Sparkles, X } from 'lucide-react'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { DirectionProvider, useDirection } from '@/context/direction-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { Quantity } from '@/features/menu/components/recipe-builder-parts'
import { RecipeSummary } from '@/features/menu/components/recipe-summary'
import { ITEMS } from './data'
import { menuOf, stockOf, toRecipeView } from './engine'
import {
  change,
  newLine,
  putLine,
  questions,
  resolve,
  setScale,
  type Group,
  type Item,
  type Line,
  type Option,
  type Recipe,
  type Resolved,
} from './model'
import './mock.css'

/** The app's unit codes, which the amount box turns into the unit's name */
const UNIT: Record<string, string> = { جم: 'g', مل: 'ml', قطعة: 'pcs' }

type Step =
  | { key: string; kind: 'base'; label: string }
  | { key: string; kind: 'ask'; label: string; group: Group }
  | { key: string; kind: 'option'; label: string; group: Group; option: Option }
  | { key: string; kind: 'combos'; label: string }
  | { key: string; kind: 'done'; label: string }

/** A group's sheets written already say it changes something */
const answeredYes = (group: Group, recipe: Recipe) => group.options.some((o) => recipe.sheets[o.id])

function Interview({ item, recipe, onRecipe }: { item: Item; recipe: Recipe; onRecipe: (next: Recipe) => void }) {
  // Whether each group changes what goes in: asked, unless its choices are written already
  const [answers, setAnswers] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(item.groups.filter((g) => answeredYes(g, recipe)).map((g) => [g.id, true]))
  )
  const [at, setAt] = useState('base')

  const stock = new Map(item.stock.map((s) => [s.id, s]))
  const options: ComboboxOption[] = item.stock.map((s) => ({ value: s.id, label: s.name, hint: s.unit }))
  const unitOf = (id: string | null) => (id && UNIT[stock.get(id)?.unit ?? '']) || ''
  const nameOf = (id: string | null) => (id && stock.get(id)?.name) || 'صنف'
  const optionOf = new Map(item.groups.flatMap((g) => g.options.map((o) => [o.id, o] as const)))
  const asked = questions({ ...item, recipe })

  const steps: Step[] = [
    { key: 'base', kind: 'base', label: 'الطلب الأساسي' },
    ...item.groups.flatMap((group): Step[] => {
      const others = group.options.filter((o) => !o.standard)
      if (others.length === 0) return []
      return [
        { key: `ask:${group.id}`, kind: 'ask', label: group.name, group },
        ...(answers[group.id]
          ? others.map((option): Step => ({ key: `opt:${option.id}`, kind: 'option', label: option.name, group, option }))
          : []),
      ]
    }),
    ...(asked.length > 0 || at === 'combos' ? [{ key: 'combos', kind: 'combos', label: 'التركيبات' } as Step] : []),
    { key: 'done', kind: 'done', label: 'المراجعة' },
  ]
  const index = Math.max(
    0,
    steps.findIndex((s) => s.key === at)
  )
  const step = steps[index]
  const next = steps[index + 1]
  const go = (key: string) => setAt(key)

  const menu = menuOf(item)
  const view = toRecipeView(item, recipe)
  const standard = item.groups.flatMap((g) => g.options.filter((o) => o.standard))
  const baseReady = recipe.base.some((l) => l.item && l.amount)

  // A group answered no: nothing its choices said stays
  const answer = (group: Group, yes: boolean) => {
    setAnswers((prev) => ({ ...prev, [group.id]: yes }))
    if (!yes) {
      const ids = new Set(group.options.map((o) => o.id))
      const sheets = Object.fromEntries(Object.entries(recipe.sheets).filter(([key]) => !key.split('+').some((id) => ids.has(id))))
      onRecipe({ ...recipe, sheets })
    }
    const others = group.options.filter((o) => !o.standard)
    const after = steps.slice(index + 1).find((s) => !(s.kind === 'option' && s.group === group))
    go(yes ? `opt:${others[0].id}` : (after?.key ?? 'done'))
  }

  return (
    <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]'>
      <Card className='gap-0 py-0'>
        {/* Where the interview stands */}
        <div className='flex items-center gap-3 border-b px-6 py-3'>
          <span className='text-muted-foreground text-xs tabular-nums'>
            {index + 1} من {steps.length}
          </span>
          <div className='bg-muted h-1.5 flex-1 overflow-hidden rounded-full'>
            <div
              className='bg-primary h-full rounded-full transition-[width] duration-300'
              style={{ width: `${((index + 1) / steps.length) * 100}%` }}
            />
          </div>
          <span className='text-sm font-medium'>{item.name}</span>
        </div>

        {step.kind === 'base' && (
          <>
            <Question
              title={`ما الذي يدخل في ${item.name}؟`}
              description={standard.length > 0 ? 'كما يُطلب دون أي تغيير:' : 'اكتب كل مكوّن وكميته.'}
              chips={standard.map((o) => o.name)}
            />
            <CardContent className='flex flex-col gap-2 px-6 pb-6'>
              {recipe.base.map((line) => (
                <Row
                  key={line.id}
                  item={line.item}
                  amount={line.amount}
                  unit={unitOf(line.item)}
                  options={options}
                  onItem={(next) => onRecipe(putLine(recipe, 'base', { ...line, item: next }))}
                  onAmount={(next) => onRecipe(putLine(recipe, 'base', { ...line, amount: next }))}
                  onRemove={() => onRecipe(putLine(recipe, 'base', line, true))}
                />
              ))}
              <AddButton onClick={() => onRecipe(putLine(recipe, 'base', newLine()))} />
            </CardContent>
          </>
        )}

        {step.kind === 'ask' && (
          <>
            <Question
              title={
                step.group.multi
                  ? `هل ${step.group.name} تضيف شيئًا إلى ما يدخل فيه؟`
                  : `هل ${step.group.name} يغيّر ما يدخل فيه؟`
              }
              description='اختيارات هذه المجموعة:'
              chips={step.group.options.map((o) => o.name)}
            />
            <CardContent className='grid grid-cols-2 gap-3 px-6 pb-8'>
              <Button
                type='button'
                size='lg'
                variant={answers[step.group.id] === true ? 'default' : 'outline'}
                className='h-16 text-lg'
                onClick={() => answer(step.group, true)}
              >
                نعم
              </Button>
              <Button
                type='button'
                size='lg'
                variant={answers[step.group.id] === false ? 'default' : 'outline'}
                className='h-16 text-lg'
                onClick={() => answer(step.group, false)}
              >
                لا
              </Button>
            </CardContent>
          </>
        )}

        {step.kind === 'option' && (
          <OptionStep
            key={step.key}
            item={item}
            recipe={recipe}
            onRecipe={onRecipe}
            group={step.group}
            option={step.option}
            options={options}
            unitOf={unitOf}
          />
        )}

        {step.kind === 'combos' && (
          <CombosStep
            asked={asked}
            recipe={recipe}
            options={options}
            nameOf={nameOf}
            optionName={(id) => optionOf.get(id)?.name ?? '?'}
            onConfirm={(next) => {
              onRecipe(next)
              go('done')
            }}
          />
        )}

        {step.kind === 'done' && (
          <>
            <Question title='هذه هي الوصفة' description='راجعها. للتعديل اضغط أي خطوة من القائمة.' />
            <CardContent className='px-6 pb-6'>
              {view.lines.length > 0 ? (
                <RecipeSummary recipe={view} menu={menu} stock={stockOf(item)} />
              ) : (
                <p className='text-muted-foreground text-sm'>لم يُكتب شيء بعد.</p>
              )}
            </CardContent>
          </>
        )}

        <CardFooter className='justify-between border-t px-6 py-4'>
          <Button type='button' variant='ghost' disabled={index === 0} onClick={() => go(steps[index - 1].key)}>
            <ArrowRight />
            السابق
          </Button>
          {step.kind === 'done' ? (
            <Button type='button'>
              <Check />
              حفظ الوصفة
            </Button>
          ) : step.kind === 'ask' || step.kind === 'combos' ? (
            <span className='text-muted-foreground text-xs'>
              {step.kind === 'ask' ? 'اختر نعم أو لا' : 'أكّد التركيبات للمتابعة'}
            </span>
          ) : (
            <Button type='button' disabled={step.kind === 'base' && !baseReady} onClick={() => next && go(next.key)}>
              التالي{next ? `: ${next.label}` : ''}
              <ArrowLeft />
            </Button>
          )}
        </CardFooter>
      </Card>

      {/* Beside the questions: every step a tap away, and the recipe as it stands */}
      <div className='flex flex-col gap-4'>
        <Card className='gap-3 py-4'>
          <CardHeader className='px-4'>
            <CardTitle className='text-sm'>الخطوات</CardTitle>
          </CardHeader>
          <CardContent className='flex flex-wrap gap-1.5 px-4'>
            {steps.map((s, i) => (
              <button
                key={s.key}
                type='button'
                onClick={() => go(s.key)}
                className={cn(
                  'flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs',
                  i === index
                    ? 'bg-primary text-primary-foreground border-primary'
                    : i < index
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground'
                )}
              >
                {i < index && <CircleCheck className='size-3' />}
                {s.label}
                {s.kind === 'ask' && '؟'}
              </button>
            ))}
          </CardContent>
        </Card>

        {step.kind !== 'done' && (
          <Card className='gap-3 py-4'>
            <CardHeader className='px-4'>
              <CardTitle className='text-sm'>الوصفة حتى الآن</CardTitle>
              <CardDescription className='text-xs'>تُبنى من إجاباتك</CardDescription>
            </CardHeader>
            <CardContent className='px-4'>
              {view.lines.length > 0 ? (
                <RecipeSummary recipe={view} menu={menu} stock={stockOf(item)} />
              ) : (
                <p className='text-muted-foreground text-xs'>ستظهر هنا بعد أول إجابة.</p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

/** The question on the card: large, with what it is about under it */
function Question({ title, description, chips }: { title: ReactNode; description?: string; chips?: string[] }) {
  return (
    <CardHeader className='gap-2 px-6 pt-8 pb-5'>
      <CardTitle className='text-2xl leading-snug'>{title}</CardTitle>
      {(description || chips) && (
        <CardDescription className='flex flex-wrap items-center gap-1.5'>
          {description}
          {chips?.map((chip) => (
            <Badge key={chip} variant='secondary' className='font-normal'>
              {chip}
            </Badge>
          ))}
        </CardDescription>
      )}
    </CardHeader>
  )
}

function AddButton({ onClick, label = 'أضف مكوّنًا' }: { onClick: () => void; label?: string }) {
  return (
    <Button type='button' variant='outline' size='sm' className='self-start border-dashed' onClick={onClick}>
      <Plus />
      {label}
    </Button>
  )
}

/** One ingredient and how much of it, with what marks it beside it */
function Row({
  item,
  amount,
  unit,
  options,
  onItem,
  onAmount,
  onRemove,
  mark,
}: {
  item: string | null
  amount: number | null
  unit: string
  options: ComboboxOption[]
  onItem: (item: string | null) => void
  onAmount: (amount: number | null) => void
  onRemove: () => void
  mark?: ReactNode
}) {
  return (
    <div className='flex items-center gap-2'>
      <div className='min-w-0 flex-1'>
        <Combobox value={item} onChange={onItem} options={options} placeholder='اختر صنفًا من المخزون' hintInListOnly />
      </div>
      <div className='w-32 shrink-0'>
        <Quantity
          value={amount === null ? '' : String(amount)}
          unit={unit}
          onChange={(raw) => onAmount(raw === '' ? null : Number(raw))}
        />
      </div>
      {mark}
      <Button
        type='button'
        variant='ghost'
        size='icon'
        className='text-muted-foreground hover:text-destructive size-9 shrink-0'
        aria-label='إزالة'
        onClick={onRemove}
      >
        <X />
      </Button>
    </div>
  )
}

/**
 * What one choice uses. A pick-one choice starts from the standard order, so only what differs is
 * touched (and "next" alone says it is the same); an add-on starts empty, as it only adds.
 */
function OptionStep({
  item,
  recipe,
  onRecipe,
  group,
  option,
  options,
  unitOf,
}: {
  item: Item
  recipe: Recipe
  onRecipe: (next: Recipe) => void
  group: Group
  option: Option
  options: ComboboxOption[]
  unitOf: (id: string | null) => string
}) {
  const key = option.id
  const sheet = recipe.sheets[key]
  const standard = group.options.find((o) => o.standard)
  const lines = resolve(recipe, [key]).filter((r) => !group.multi || r.origin === key)
  const differs = (r: Resolved) => r.origin === 'base' && (r.itemChanged || r.amountNote !== 'same' || r.removed)

  return (
    <>
      <Question
        title={
          group.multi ? (
            <>
              ما الذي يضيفه <Em>{option.name}</Em>؟
            </>
          ) : (
            <>
              ما الذي يدخل في {item.name} <Em>{option.name}</Em>؟
            </>
          )
        }
        description={
          group.multi
            ? 'يُخصم فقط عندما يختاره العميل.'
            : `بدأنا من الطلب الأساسي${standard ? ` (${standard.name})` : ''}. غيّر ما يختلف فقط، أو اضغط التالي إن كان مثله.`
        }
      />
      <CardContent className='flex flex-col gap-2 px-6 pb-6'>
        {!group.multi && recipe.base.length > 0 && (
          <div className='mb-2 flex flex-wrap items-center gap-1.5 text-sm'>
            <span className='text-muted-foreground'>كل الكميات:</span>
            {[undefined, 1.5, 2, 3].map((k) => (
              <Button
                key={k ?? 0}
                type='button'
                size='sm'
                variant={(sheet?.scale ?? undefined) === k ? 'default' : 'outline'}
                className='h-8 tabular-nums'
                onClick={() => onRecipe(setScale(recipe, key, k))}
              >
                {k ? `×${k}` : 'كما هي'}
              </Button>
            ))}
          </div>
        )}

        {lines.map((r) => {
          const line: Line = r.line
          const own = r.origin === key
          if (r.removed) {
            return (
              <div key={line.id} className='bg-muted/50 flex items-center justify-between rounded-md px-3 py-2 text-sm'>
                <span className='text-muted-foreground line-through'>
                  {options.find((o) => o.value === line.item)?.label}
                </span>
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='h-7'
                  onClick={() => onRecipe(change(recipe, key, line, { removed: false }))}
                >
                  <RotateCcw />
                  أعده
                </Button>
              </div>
            )
          }
          return (
            <Row
              key={line.id}
              item={own ? line.item : r.item}
              amount={own ? line.amount : r.amount}
              unit={unitOf(own ? line.item : r.item)}
              options={options}
              onItem={(next) =>
                onRecipe(own ? putLine(recipe, key, { ...line, item: next }) : change(recipe, key, line, { item: next }))
              }
              onAmount={(next) => {
                if (own) onRecipe(putLine(recipe, key, { ...line, amount: next }))
                else if (next !== null) onRecipe(change(recipe, key, line, { amount: next }))
              }}
              onRemove={() =>
                onRecipe(own ? putLine(recipe, key, line, true) : change(recipe, key, line, { removed: true }))
              }
              mark={
                own && !group.multi ? (
                  <Badge variant='secondary' className='shrink-0 font-normal'>
                    يُضاف
                  </Badge>
                ) : differs(r) ? (
                  <Badge variant='secondary' className='shrink-0 font-normal'>
                    مختلف
                  </Badge>
                ) : undefined
              }
            />
          )
        })}
        {lines.length === 0 && group.multi && <p className='text-muted-foreground text-sm'>لا شيء بعد.</p>}
        <AddButton
          label={group.multi ? 'أضف مكوّنًا' : `أضف مكوّنًا مع ${option.name} فقط`}
          onClick={() => onRecipe(putLine(recipe, key, newLine()))}
        />
      </CardContent>
    </>
  )
}

const Em = ({ children }: { children: ReactNode }) => (
  <span className='bg-primary/10 text-primary rounded-md px-2 py-0.5'>{children}</span>
)

/** Two choices that each name another item for the same thing: the item for the two together, matched and confirmed */
function CombosStep({
  asked,
  recipe,
  options,
  nameOf,
  optionName,
  onConfirm,
}: {
  asked: ReturnType<typeof questions>
  recipe: Recipe
  options: ComboboxOption[]
  nameOf: (id: string | null) => string
  optionName: (id: string) => string
  onConfirm: (next: Recipe) => void
}) {
  const [picked, setPicked] = useState<Record<string, string | null>>({})
  const id = (q: (typeof asked)[number]) => `${q.answerKey}:${q.lineId}`
  const valueOf = (q: (typeof asked)[number]) => (id(q) in picked ? picked[id(q)] : q.suggestion)
  const ready = asked.every((q) => valueOf(q))
  const matched = asked.filter((q) => q.suggestion).length

  return (
    <>
      <Question
        title='عند اختيار الاثنين معًا، أي صنف يُستخدم؟'
        description={
          matched > 0
            ? `طابقت Ninja ${matched} من ${asked.length} من أسماء المخزون. راجعها ثم أكّد.`
            : 'اختر الصنف لكل تركيبة.'
        }
      />
      <CardContent className='flex flex-col gap-3 px-6 pb-6'>
        <div className='grid gap-3 sm:grid-cols-2'>
          {asked.map((q) => {
            const line = recipe.base.find((l) => l.id === q.lineId)
            return (
              <div key={id(q)} className='flex flex-col gap-2 rounded-lg border p-3'>
                <div className='flex flex-wrap items-center gap-1.5'>
                  {q.keys.map((k, i) => (
                    <span key={k} className='flex items-center gap-1.5'>
                      {i > 0 && <span className='text-muted-foreground text-xs'>+</span>}
                      <Badge>{optionName(k)}</Badge>
                    </span>
                  ))}
                  {q.suggestion && valueOf(q) === q.suggestion && (
                    <Sparkles className='text-muted-foreground ms-auto size-3.5' aria-label='مقترح' />
                  )}
                </div>
                <Combobox
                  value={valueOf(q)}
                  onChange={(value) => setPicked((prev) => ({ ...prev, [id(q)]: value }))}
                  options={options}
                  placeholder={`بدل ${nameOf(line?.item ?? null)}`}
                  hintInListOnly
                  wrap
                />
              </div>
            )
          })}
        </div>
        <Button
          type='button'
          size='lg'
          className='self-start'
          disabled={!ready}
          onClick={() => {
            let next = recipe
            for (const q of asked) {
              const line = recipe.base.find((l) => l.id === q.lineId)
              const value = valueOf(q)
              if (line && value) next = change(next, q.answerKey, line, { item: value })
            }
            onConfirm(next)
          }}
        >
          <Check />
          صحيح
        </Button>
      </CardContent>
    </>
  )
}

function App() {
  const { setDir } = useDirection()
  const [at, setAt] = useState(0)
  const [recipes, setRecipes] = useState<Record<string, Recipe>>(() =>
    Object.fromEntries(ITEMS.map((i) => [i.id, i.recipe]))
  )
  // The admin's fonts and mirroring hang on the page's direction
  useEffect(() => setDir('rtl'), [setDir])
  const item = ITEMS[at]

  return (
    <div className='bg-muted/40 min-h-svh'>
      <div className='mx-auto flex max-w-5xl flex-col gap-5 p-5'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <div className='text-xl font-semibold'>اكتب الوصفة بالإجابة عن أسئلة</div>
            <div className='text-muted-foreground text-sm'>Ninja تسأل سؤالًا واحدًا في كل مرة، وتبني الوصفة من إجاباتك.</div>
          </div>
          <div className='flex flex-wrap gap-1.5'>
            {ITEMS.map((it, i) => (
              <Button key={it.id} type='button' size='sm' variant={i === at ? 'default' : 'outline'} onClick={() => setAt(i)}>
                {it.name}
              </Button>
            ))}
          </div>
        </div>
        <Interview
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
ReactDOM.createRoot(document.getElementById('root')!).render(
  <DirectionProvider>
    <App />
  </DirectionProvider>
)
