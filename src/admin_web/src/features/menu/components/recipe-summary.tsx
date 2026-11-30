import { type ReactNode } from 'react'
import { type RecipeView } from '@ninja/api/inventory'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { formatQuantity, fromApi, optionSetKey } from '@/features/inventory/public'
import { type MenuGroup, type MenuOption, type MenuOptions } from '../menu-options'
import { combos, ONE, type IngredientSpec, type Varying } from '../recipe-cards'
import { reconstruct } from '../recipe-cards-compile'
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

/** The rows of one group of choices ("Flavor"), or of a combination of groups */
type Section = {
  key: string
  groups: MenuGroup[]
  rows: Row[]
  /** Nothing here replaces an every-sale ingredient: each row only adds */
  addsOnly: boolean
}

/**
 * A saved recipe read the way the café thinks of it: what every sale
 * uses, then, group by group, what each choice uses. An ingredient two or
 * more groups decide together (the bag by roast and spice, the amount by
 * size) gets a card of its own, laid out as the table it is. A slot the
 * cards cannot express is listed rule by rule, each rule saying what it
 * replaces.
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
  const name = (id: string | null | undefined) => (id && stock.get(id)?.label) || t('pickStockItem')
  const amount = (quantity: string, id: string | null | undefined) =>
    formatQuantity(quantity, (id && stock.get(id)?.unit) || '', t)

  const draft = fromApi(
    recipe,
    (optionId) => {
      const option = menu.byId.get(optionId)
      return option ? menu.groups[option.groupIndex]?.id : undefined
    },
    menu.groups.map((g) => g.id)
  )
  const { ingredients, custom } = reconstruct(draft, menu)

  const always: Part[] = []
  const tables: IngredientSpec[] = []
  const sections = new Map<string, Section>()

  const rowOf = (optionIds: string[], adds: boolean): Row => {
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
    if (!adds) section.addsOnly = false

    const rowKey = optionSetKey(optionIds)
    let row = section.rows.find((r) => r.key === rowKey)
    if (!row) {
      row = { key: rowKey, optionIds, options, parts: [] }
      section.rows.push(row)
    }
    return row
  }

  for (const spec of ingredients) {
    const groupIds = [...new Set([...spec.item.groupIds, ...spec.amount.groupIds])]
    const group = menu.groups.find((g) => g.id === groupIds[0])

    if (groupIds.length === 0) {
      const id = spec.item.cells[ONE]
      always.push({ key: String(spec.key), label: name(id), quantity: amount(spec.amount.cells[ONE] ?? '', id) })
    } else if (groupIds.length === 1 && group) {
      // One group decides it: each of its choices says what it takes
      for (const option of group.options) {
        const id = cell(spec.item, option.id)
        const quantity = cell(spec.amount, option.id) ?? ''
        if (!id || !(toNumber(quantity) > 0)) continue
        rowOf([option.id], group.allowMultiple).parts.push({
          key: `${spec.key}:${option.id}`,
          label: name(id),
          quantity: amount(quantity, id),
        })
      }
    } else {
      tables.push(spec)
    }
  }

  for (const slot of custom) {
    if (slot.hasDefault) {
      always.push({
        key: String(slot.key),
        label: name(slot.stockItemId),
        quantity: amount(slot.quantity, slot.stockItemId),
      })
    }
    for (const rule of slot.overrides) {
      if (rule.optionIds.length === 0) continue
      // Nothing for a choice that had nothing to drop says nothing
      if (rule.none && !slot.hasDefault) continue

      const row = rowOf(rule.optionIds, !slot.hasDefault)
      const key = `${slot.key}:${rule.key}`
      if (rule.none) {
        row.parts.push({ key, label: t('recipeWithout', { item: name(slot.stockItemId) }), quantity: '' })
        continue
      }
      const id = rule.stockItemId ?? slot.stockItemId
      const was = amount(slot.quantity, slot.stockItemId)
      row.parts.push({
        key,
        label: name(id),
        quantity: amount(rule.quantity || slot.quantity, id),
        note: slot.hasDefault
          ? t('recipeInsteadOf', { what: rule.stockItemId ? `${name(slot.stockItemId)} ${was}` : was })
          : undefined,
      })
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
      {tables.map((spec) => (
        <TableCard key={spec.key} spec={spec} menu={menu} stock={stock} />
      ))}
      {ordered.map((section) => {
        const [group] = section.groups
        const single = section.groups.length === 1
        return (
          <Card
            key={section.key}
            title={section.groups.length > 0 ? byGroups(section.groups, t) : t('recipeRemovedChoices')}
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

type T = ReturnType<typeof useT>

const byGroups = (groups: MenuGroup[], t: T) => t('recipeByChoice', { groups: groups.map((g) => g.label).join(' × ') })

/** What a split says for one option of the one group it is split by; its single value when not split */
const cell = <V,>(varying: Varying<V>, optionId: string): V | undefined =>
  varying.groupIds.length === 0 ? varying.cells[ONE] : varying.cells[optionId]

/** The groups a value is split by, as the menu has them */
const groupsOf = (varying: Varying<unknown>, menu: MenuOptions): MenuGroup[] =>
  varying.groupIds.map((id) => menu.groups.find((g) => g.id === id)).filter((g): g is MenuGroup => !!g)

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

/**
 * An ingredient several groups decide together: which item, as a table
 * over the groups that pick it, then how much, over the groups that
 * change the amount.
 */
function TableCard({ spec, menu, stock }: { spec: IngredientSpec; menu: MenuOptions; stock: Map<string, StockInfo> }) {
  const t = useT()
  const itemGroups = groupsOf(spec.item, menu)
  const amountGroups = groupsOf(spec.amount, menu)
  const ids = [...new Set(Object.values(spec.item.cells).filter((id): id is string => !!id))]
  const label = (id: string | null | undefined) => (id && stock.get(id)?.label) || '—'
  // Every bag the choices pick between is weighed the same way, or the amounts carry no unit
  const units = new Set(ids.map((id) => stock.get(id)?.unit ?? ''))
  const unit = units.size === 1 ? [...units][0] : ''
  const quantity = (value: string | undefined) =>
    toNumber(value ?? '') > 0 ? formatQuantity(value ?? '', unit, t) : t('nothing')

  return (
    <Card title={itemGroups.length > 0 ? byGroups(itemGroups, t) : label(spec.item.cells[ONE])}>
      {itemGroups.length > 0 && (
        <div className='px-3 py-1.5'>
          <Cells varying={spec.item} groups={itemGroups} menu={menu} render={label} />
        </div>
      )}
      <div className={itemGroups.length > 0 ? 'border-t px-3 py-1.5' : 'px-3 py-1.5'}>
        {amountGroups.length === 0 ? (
          <div className='flex items-baseline justify-between gap-x-3'>
            <span className='text-muted-foreground'>{t('recipeAmount')}</span>
            <span className='tabular-nums'>{quantity(spec.amount.cells[ONE])}</span>
          </div>
        ) : (
          <>
            <div className='text-muted-foreground mb-1 text-xs'>
              {t('recipeAmountBy', { groups: amountGroups.map((g) => g.label).join(' × ') })}
            </div>
            <Cells varying={spec.amount} groups={amountGroups} menu={menu} render={quantity} numeric />
          </>
        )}
      </div>
    </Card>
  )
}

/** A split value's cells: rows for one group, a table for two, one line per combination beyond */
function Cells<V>({
  varying,
  groups,
  menu,
  render,
  numeric,
}: {
  varying: Varying<V>
  groups: MenuGroup[]
  menu: MenuOptions
  render: (value: V | undefined) => string
  numeric?: boolean
}) {
  const at = (ids: string[]) => varying.cells[optionSetKey(ids)]
  const value = numeric ? 'tabular-nums' : undefined

  if (groups.length === 1) {
    return (
      <ul className='space-y-0.5'>
        {groups[0].options.map((o) => (
          <li key={o.id} className='flex items-baseline justify-between gap-x-3'>
            <span className='font-medium'>{o.label}</span>
            <span className={value}>{render(at([o.id]))}</span>
          </li>
        ))}
      </ul>
    )
  }

  if (groups.length === 2) {
    const [rows, cols] = groups
    return (
      <div className='overflow-x-auto'>
        <table className='w-full'>
          <thead>
            <tr>
              <th />
              {cols.options.map((c) => (
                <th key={c.id} className='text-muted-foreground ps-3 pb-1 text-start text-xs font-medium'>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.options.map((r) => (
              <tr key={r.id} className='border-t'>
                <td className='py-1 font-medium whitespace-nowrap'>{r.label}</td>
                {cols.options.map((c) => (
                  <td key={c.id} className={value ? `py-1 ps-3 ${value}` : 'py-1 ps-3'}>
                    {render(at([r.id, c.id]))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <ul className='space-y-1'>
      {combos(groups).map((combo) => {
        const ids = combo.map((o) => o.id)
        return (
          <li key={optionSetKey(ids)} className='flex flex-wrap items-baseline justify-between gap-x-3'>
            <OptionChips optionIds={ids} menu={menu} />
            <span className={value}>{render(at(ids))}</span>
          </li>
        )
      })}
    </ul>
  )
}
