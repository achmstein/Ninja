import { describe, expect, it } from 'vitest'
import { draftLines, fromApi, resolve } from '@/features/inventory/recipe-model'
import { type MenuGroup, type MenuOption, type MenuOptions } from './menu-options'
import { newIngredient, single, type IngredientSpec } from './recipe-cards'
import { compile, reconstruct } from './recipe-cards-compile'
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
} from './recipe-make-one'

// The editor writes a recipe by making one item at a time. These tests make items the way an owner
// would and read the result through the resolver the till's deduction mirrors.

function group(
  index: number,
  id: string,
  options: Array<[id: string, name: string, isDefault?: true]>,
  allowMultiple = false
): MenuGroup {
  return {
    id,
    label: id,
    allowMultiple,
    isRequired: !allowMultiple,
    options: options.map(([optionId, name, isDefault], i) => ({
      id: optionId,
      label: name,
      names: [name],
      groupIndex: index,
      index: i,
      isDefault: isDefault === true,
    })),
  }
}

const menuOf = (...groups: MenuGroup[]): MenuOptions => ({
  groups,
  byId: new Map(groups.flatMap((g) => g.options.map((o) => [o.id, o] as const))),
})

const flavor = group(0, 'flavor', [
  ['20', 'Vanilla', true],
  ['21', 'Chocolate'],
  ['22', 'Caramel'],
])
const extras = group(
  1,
  'extras',
  [
    ['30', 'Whipped cream'],
    ['31', 'Nutella'],
  ],
  true
)
const menu = menuOf(flavor, extras)
const option = (m: MenuOptions, id: string): MenuOption => m.byId.get(id)!

const MILK = '1'
const VANILLA_ICE = '2'
const CHOCOLATE_ICE = '3'
const CARAMEL = '4'
const CREAM = '5'
const NUTELLA = '6'

/** An owner at the editor: the item as picked, and the cards so far */
class Bench {
  cards: IngredientSpec[] = []
  open = new Set<string>()
  chosen: string[]

  constructor(readonly menu: MenuOptions) {
    this.chosen = standardChoice(menu)
  }

  pick(...ids: string[]) {
    this.chosen = ids
    return this
  }

  lines(): MadeLine[] {
    return madeLines(this.cards, this.menu, new Set(this.chosen), this.open)
  }

  private put(key: number, next: IngredientSpec | null) {
    this.cards = this.cards.flatMap((c) => (c.key === key ? (next ? [next] : []) : [c]))
  }

  private line(key: string): MadeLine {
    return this.lines().find((l) => l.key === key)!
  }

  /** A line added and typed; `onlyWith` ticks the picked choices it is for */
  add(item: string, amount: string, ...onlyWith: string[]): string {
    const fresh = newIngredient()
    this.cards = [...this.cards, fresh]
    let key = newLineKey(fresh)
    this.open.add(key)
    this.put(fresh.key, setItem(this.line(key), item, this.menu))
    this.put(fresh.key, setAmount(this.line(key), amount, this.menu))
    if (onlyWith.length > 0) {
      const moved = rescope(
        this.line(key),
        onlyWith.map((id) => option(this.menu, id)),
        this.menu
      )
      this.put(fresh.key, moved.spec)
      key = moved.key
      this.open.add(key)
    }
    return key
  }

  amount(key: string, amount: string) {
    const line = this.line(key)
    this.put(line.spec.key, setAmount(line, amount, this.menu))
  }

  item(key: string, item: string) {
    const line = this.line(key)
    this.put(line.spec.key, setItem(line, item, this.menu))
  }

  remove(key: string) {
    const line = this.line(key)
    this.put(line.spec.key, removeLine(line, this.menu))
  }

  take(offer: MadeLine) {
    this.put(offer.spec.key, takeOffer(offer, this.menu))
    this.open.add(offer.key)
    return offer.key
  }

  /** What one sale with these options takes off the shelf */
  sale(...chosen: string[]) {
    const draft = compile({ ingredients: this.cards, custom: [] }, this.menu)
    return Object.fromEntries(resolve(draftLines(draft), new Set(chosen)))
  }

  /** Saved and opened again: what the editor shows for the item as picked */
  reopened() {
    const draft = compile({ ingredients: this.cards, custom: [] }, this.menu)
    const read = fromApi(
      { lines: draftLines(draft) } as never,
      (id) => this.menu.groups[this.menu.byId.get(id)?.groupIndex ?? -1]?.id,
      this.menu.groups.map((g) => g.id)
    )
    const again = new Bench(this.menu)
    again.cards = reconstruct(read, this.menu).ingredients
    again.chosen = this.chosen
    return again
  }
}

const shown = (bench: Bench) =>
  bench.lines().map((l) => `${l.offered ? '+' : ''}${l.item} ${l.amount} [${l.combo.map((o) => o.label).join(',')}]`)

describe('writing a recipe by making one', () => {
  it('starts on what the till sends untouched', () => {
    expect(standardChoice(menu)).toEqual(['20'])
  })

  it('takes an every-sale line off every sale', () => {
    const bench = new Bench(menu)
    bench.add(MILK, '110')

    expect(bench.sale('20')).toEqual({ [MILK]: 110 })
    expect(bench.sale('22', '31')).toEqual({ [MILK]: 110 })
  })

  it('keeps a line ticked for a flavour to that flavour, and offers it on the others', () => {
    const bench = new Bench(menu)
    bench.add(MILK, '110')
    bench.add(VANILLA_ICE, '450', '20')

    expect(bench.sale('20')).toEqual({ [MILK]: 110, [VANILLA_ICE]: 450 })
    expect(bench.sale('21')).toEqual({ [MILK]: 110 })

    // Chocolate: the ice cream is offered, taken, and corrected to its own
    bench.pick('21')
    expect(shown(bench)).toEqual([`${MILK} 110 []`, `+${VANILLA_ICE} 450 [Chocolate]`])
    const key = bench.take(bench.lines().find((l) => l.offered)!)
    bench.item(key, CHOCOLATE_ICE)

    expect(bench.sale('21')).toEqual({ [MILK]: 110, [CHOCOLATE_ICE]: 450 })
    expect(bench.sale('20')).toEqual({ [MILK]: 110, [VANILLA_ICE]: 450 })
    expect(bench.sale('22')).toEqual({ [MILK]: 110 })
  })

  it('changes one flavour’s amount without touching another’s', () => {
    const bench = new Bench(menu)
    const vanilla = bench.add(VANILLA_ICE, '450', '20')
    bench.pick('21')
    const chocolate = bench.take(bench.lines().find((l) => l.offered)!)
    bench.amount(chocolate, '400')

    expect(bench.sale('21')).toEqual({ [VANILLA_ICE]: 400 })
    expect(bench.sale('20')).toEqual({ [VANILLA_ICE]: 450 })
    expect(vanilla).not.toEqual(chocolate)
  })

  it('deducts every extra a sale carries, and never offers an extra on another', () => {
    const bench = new Bench(menu).pick('20', '30', '31')
    bench.add(CREAM, '30', '30')
    bench.add(NUTELLA, '40', '31')

    expect(bench.sale('20')).toEqual({})
    expect(bench.sale('20', '31')).toEqual({ [NUTELLA]: 40 })
    expect(bench.sale('20', '30', '31')).toEqual({ [CREAM]: 30, [NUTELLA]: 40 })

    bench.pick('20', '30')
    expect(shown(bench)).toEqual([`${CREAM} 30 [Whipped cream]`])
  })

  it('removes a line from the picked choice only', () => {
    const bench = new Bench(menu)
    bench.add(CARAMEL, '50', '20')
    bench.pick('22')
    const caramel = bench.take(bench.lines().find((l) => l.offered)!)
    bench.pick('20')
    bench.remove(bench.lines()[0].key)

    expect(bench.sale('20')).toEqual({})
    expect(bench.sale('22')).toEqual({ [CARAMEL]: 50 })
    expect(caramel).toBeTruthy()
  })

  it('unticks a line back to every sale', () => {
    const bench = new Bench(menu)
    const key = bench.add(MILK, '110', '20')
    const moved = rescope(
      bench.lines().find((l) => l.key === key)!,
      [],
      menu
    )
    bench.cards = [moved.spec]

    expect(bench.sale('21')).toEqual({ [MILK]: 110 })
    expect(bench.sale('20')).toEqual({ [MILK]: 110 })
  })

  it('reads a saved recipe back as the same lines', () => {
    const bench = new Bench(menu)
    bench.add(MILK, '110')
    bench.add(VANILLA_ICE, '450', '20')
    bench.pick('20', '31')
    bench.add(NUTELLA, '40', '31')

    const again = bench.reopened()
    expect(shown(again)).toEqual([`${MILK} 110 []`, `${VANILLA_ICE} 450 [Vanilla]`, `${NUTELLA} 40 [Nutella]`])
  })
})

describe('an ingredient two choices decide together', () => {
  const roast = group(0, 'roast', [
    ['1', 'Light', true],
    ['2', 'Dark'],
  ])
  const spice = group(1, 'spice', [
    ['3', 'Plain', true],
    ['4', 'Spiced'],
  ])
  const size = group(2, 'size', [
    ['5', 'Single', true],
    ['6', 'Double'],
  ])
  const coffee = menuOf(roast, spice, size)

  it('is a line ticked for both, offered on the other combinations', () => {
    const bench = new Bench(coffee)
    bench.add('11', '7', '1', '3')

    expect(bench.sale('1', '3', '5')).toEqual({ '11': 7 })
    expect(bench.sale('2', '3', '5')).toEqual({})

    bench.pick('2', '4', '5')
    const key = bench.take(bench.lines().find((l) => l.offered)!)
    bench.item(key, '14')

    expect(bench.sale('2', '4', '5')).toEqual({ '14': 7 })
    expect(bench.sale('1', '3', '6')).toEqual({ '11': 7 })
  })

  it('keeps the bag for a roast when only the amount follows the size', () => {
    // As the cards save it: the bag by roast and spice, the amount by size
    const bench = new Bench(coffee)
    bench.cards = [
      {
        key: 1,
        item: {
          groupIds: ['roast', 'spice'],
          cells: { '1+3': '11', '1+4': '12', '2+3': '13', '2+4': '14' },
        },
        amount: { groupIds: ['size'], cells: { '5': '7', '6': '14' } },
      },
    ]
    bench.pick('2', '4', '6')
    expect(shown(bench)).toEqual(['14 14 [Dark,Spiced,Double]'])

    bench.amount(bench.lines()[0].key, '15')
    expect(bench.sale('1', '3', '6')).toEqual({ '11': 15 })
    expect(bench.sale('1', '3', '5')).toEqual({ '11': 7 })
  })

  it('leaves an untouched card alone', () => {
    const spec: IngredientSpec = { key: 9, item: single<string | null>(MILK), amount: single('110') }
    expect(madeLines([spec], coffee, new Set(['1', '3', '5']), new Set())[0].spec).toBe(spec)
  })
})
