import { type ReactNode } from 'react'
import { type RecipeView } from '@ninja/api/inventory'
import { useT } from '@/lib/i18n'
import { formatQuantity, optionSetKey, type SlotLine } from '@/features/inventory/public'
import { type MenuGroup, type MenuOption, type MenuOptions } from '../menu-options'
import { OptionChips, type StockInfo } from './recipe-editor'

/** One thing a sale takes off the shelf: "Vanilla ice cream … 450 ml" */
type Part = {
  key: string
  label: string
  quantity: string
  /** What it stands in for, when the choice swaps an ingredient every sale uses */
  note?: string
}

/** One choice (or combination of choices) and what it takes */
type Row = { key: string; optionIds: string[]; options: MenuOption[]; parts: Part[] }

/** The rows of one group of choices ("Flavor"), or of a combination of groups ("Size × Milk") */
type Section = {
  key: string
  groups: MenuGroup[]
  rows: Row[]
  /** Nothing here replaces an every-sale ingredient: each row only adds */
  addsOnly: boolean
}

/**
 * A saved recipe read the way the café thinks of it: what every sale
 * uses, then, group by group, what each choice uses. A choice that
 * swaps an every-sale ingredient says what it replaces.
 */
export function RecipeSummary({
  recipe,
  menu,
  stock,
}: {
  recipe: RecipeView
  menu: MenuOptions
  stock: Map<string, StockInfo>
}) {
  const t = useT()
  const name = (id: number | string) => stock.get(String(id))?.label ?? t('pickStockItem')
  const amount = (line: SlotLine) => formatQuantity(line.quantity, stock.get(String(line.stockItemId))?.unit ?? '', t)

  const slots = new Map<string, SlotLine[]>()
  for (const line of recipe.lines as SlotLine[]) {
    const key = String(line.slot)
    slots.set(key, [...(slots.get(key) ?? []), line])
  }

  const always: Part[] = []
  const sections = new Map<string, Section>()
  for (const [slotKey, lines] of slots) {
    const base = lines.find((l) => l.optionIds.length === 0 && !l.isNone)
    if (base) always.push({ key: slotKey, label: name(base.stockItemId), quantity: amount(base) })

    for (const line of lines) {
      if (line === base || line.optionIds.length === 0) continue
      // Nothing for a choice that had nothing to drop says nothing
      if (line.isNone && !base) continue

      const optionIds = line.optionIds.map(String)
      const options = optionIds.map((id) => menu.byId.get(id)).filter((o): o is MenuOption => !!o)
      const known = options.length === optionIds.length
      options.sort((a, b) => a.groupIndex - b.groupIndex || a.index - b.index)
      const groupIndexes = known ? [...new Set(options.map((o) => o.groupIndex))] : []
      const sectionKey = known ? groupIndexes.join('+') : 'removed'

      let section = sections.get(sectionKey)
      if (!section) {
        section = { key: sectionKey, groups: groupIndexes.map((i) => menu.groups[i]), rows: [], addsOnly: true }
        sections.set(sectionKey, section)
      }
      if (base) section.addsOnly = false

      const rowKey = optionSetKey(optionIds)
      let row = section.rows.find((r) => r.key === rowKey)
      if (!row) {
        row = { key: rowKey, optionIds, options, parts: [] }
        section.rows.push(row)
      }

      const partKey = `${slotKey}:${rowKey}`
      if (line.isNone && base) {
        row.parts.push({ key: partKey, label: t('recipeWithout', { item: name(base.stockItemId) }), quantity: '' })
      } else {
        const sameItem = base && String(base.stockItemId) === String(line.stockItemId)
        row.parts.push({
          key: partKey,
          label: name(line.stockItemId),
          quantity: amount(line),
          note: base
            ? t('recipeInsteadOf', {
                what: sameItem ? amount(base) : `${name(base.stockItemId)} ${amount(base)}`,
              })
            : undefined,
        })
      }
    }
  }

  // Groups in the menu's order, their choices in the group's; what the menu no longer has goes last
  const ordered = [...sections.values()].sort((a, b) => sectionOrder(a) - sectionOrder(b))
  for (const section of ordered) section.rows.sort(rowOrder)

  return (
    <div className='space-y-2 text-sm'>
      {always.length > 0 && (
        <Card title={t('everySale')}>
          <PartList parts={always} />
        </Card>
      )}
      {ordered.map((section) => {
        const [group] = section.groups
        const single = section.groups.length === 1
        return (
          <Card
            key={section.key}
            title={
              section.groups.length > 0
                ? t('recipeByChoice', { groups: section.groups.map((g) => g.label).join(' × ') })
                : t('recipeRemovedChoices')
            }
            hint={single && group.allowMultiple && section.addsOnly ? t('recipeOnlyWhenPicked') : undefined}
          >
            <ul className='divide-y'>
              {section.rows.map((row) => (
                <li key={row.key} className='grid grid-cols-[minmax(4.5rem,30%)_1fr] gap-x-3 px-3 py-1.5'>
                  <div className='min-w-0 font-medium'>
                    {single ? row.options[0].label : <OptionChips optionIds={row.optionIds} menu={menu} />}
                  </div>
                  <PartList parts={row.parts} bare />
                </li>
              ))}
            </ul>
          </Card>
        )
      })}
    </div>
  )
}

/** One group before combinations of groups, each in the menu's order; removed choices last */
const sectionOrder = (section: Section) =>
  section.groups.length === 0
    ? Number.MAX_SAFE_INTEGER
    : section.groups.length * 1000 + Math.min(...section.rows.flatMap((r) => r.options.map((o) => o.groupIndex)))

function rowOrder(a: Row, b: Row) {
  for (let i = 0; i < Math.min(a.options.length, b.options.length); i++) {
    const diff = a.options[i].groupIndex - b.options[i].groupIndex || a.options[i].index - b.options[i].index
    if (diff !== 0) return diff
  }
  return a.options.length - b.options.length
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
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

/** Ingredient on one side, its amount on the other, so the amounts line up down the card */
function PartList({ parts, bare }: { parts: Part[]; bare?: boolean }) {
  return (
    <ul className={bare ? 'space-y-0.5' : 'space-y-0.5 px-3 py-1.5'}>
      {parts.map((part) => (
        <li key={part.key} className='flex items-baseline justify-between gap-x-3'>
          <span className='min-w-0'>
            {part.label}
            {part.note && <span className='text-muted-foreground ms-1.5 text-xs'>{part.note}</span>}
          </span>
          <span className='shrink-0 tabular-nums'>{part.quantity}</span>
        </li>
      ))}
    </ul>
  )
}
