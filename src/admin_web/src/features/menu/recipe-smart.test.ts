import { describe, expect, it } from 'vitest'
import { type MenuGroup, type MenuOptions } from './menu-options'
import { single, type IngredientSpec } from './recipe-cards'
import { familyName, isSizeGroup, matchSiblings, multiplied, multiply, setMultiple, unmultiply } from './recipe-smart'

function group(
  index: number,
  id: string,
  label: string,
  options: Array<[id: string, name: string, isDefault?: true]>,
  allowMultiple = false
): MenuGroup {
  return {
    id,
    label,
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

// Chillax's Turkish coffee, as its menu and its shelf spell things
const roast = group(0, 'roast', 'التحميص', [
  ['291', 'فاتح'],
  ['292', 'وسط', true],
  ['293', 'غامق'],
])
const spice = group(1, 'spice', 'التحويجة', [
  ['294', 'سادة', true],
  ['295', 'محوج'],
])
const sugar = group(2, 'sugar', 'السكر', [
  ['297', 'على الريحة'],
  ['298', 'مضبوط', true],
  ['299', 'زيادة'],
])
const size = group(3, 'size', 'الحجم', [
  ['303', 'سنجل', true],
  ['304', 'دبل'],
])
const extras = group(4, 'extras', 'إضافات', [['400', 'هيل']], true)
const menu: MenuOptions = {
  groups: [roast, spice, sugar, size, extras],
  byId: new Map([roast, spice, sugar, size, extras].flatMap((g) => g.options.map((o) => [o.id, o] as const))),
}

const shelf = [
  { value: '151', names: ['بن تركي فاتح ساده'] },
  { value: '152', names: ['بن تركي فاتح محوج'] },
  { value: '153', names: ['بن تركي وسط ساده'] },
  { value: '154', names: ['بن تركي وسط محوج'] },
  { value: '155', names: ['بن تركي غامق ساده'] },
  { value: '156', names: ['بن تركي غامق محوج'] },
  { value: '160', names: ['سكر'] },
  { value: '170', names: ['كوب ورق'] },
]

describe('the bag that matches the choice', () => {
  it('finds every sibling from one picked bag, across the shelf’s own spelling', () => {
    const match = matchSiblings(shelf[2], menu, shelf)

    expect(match?.groups.map((g) => g.id)).toEqual(['roast', 'spice'])
    expect(match?.found).toBe(6)
    expect(match?.item.cells).toEqual({
      '291+294': '151',
      '291+295': '152',
      '292+294': '153',
      '292+295': '154',
      '293+294': '155',
      '293+295': '156',
    })
  })

  it('says what it could not find, and offers nothing for an item with no siblings', () => {
    const thin = shelf.filter((s) => s.value !== '156')
    const match = matchSiblings(thin[2], menu, thin)
    expect(match?.found).toBe(5)
    expect(match?.item.cells['293+295']).toBeNull()

    expect(matchSiblings(shelf[6], menu, shelf)).toBeNull()
    // A name that names a choice, alone on the shelf, is just that item
    expect(matchSiblings(shelf[2], menu, [shelf[2], shelf[6]])).toBeNull()
  })

  it('names the family by what the bags’ names share', () => {
    expect(familyName(shelf.slice(0, 6).map((s) => s.names[0]))).toBe('بن تركي')
    expect(familyName(['سكر'])).toBe('سكر')
  })
})

const beans: IngredientSpec = { key: 1, item: single<string | null>('153'), amount: single('7') }
const sweet: IngredientSpec = {
  key: 2,
  item: single<string | null>('160'),
  amount: { groupIds: ['sugar'], cells: { '297': '3', '298': '7', '299': '10' } },
}
const cup: IngredientSpec = { key: 3, item: single<string | null>('170'), amount: single('1') }
const cardamom: IngredientSpec = {
  key: 4,
  item: single<string | null>('160'),
  amount: { groupIds: ['extras'], cells: { '400': '2' } },
}

describe('a size that is the recipe multiplied', () => {
  const double = menu.byId.get('304')!

  it('doubles every amount, the ones that follow another choice too, and reads back as plain', () => {
    const made = setMultiple([beans, sweet, cardamom], menu, double, 2)

    expect(made[0].amount).toEqual({ groupIds: ['size'], cells: { '303': '7', '304': '14' } })
    expect(made[1].amount.cells).toEqual({
      '297+303': '3',
      '297+304': '6',
      '298+303': '7',
      '298+304': '14',
      '299+303': '10',
      '299+304': '20',
    })
    // An extra is its own thing: a double does not double it
    expect(made[2]).toBe(cardamom)

    const multiples = multiplied(made, menu)
    expect([...multiples]).toEqual([['304', 2]])
    expect(unmultiply(made[0], menu, multiples)).toEqual({ spec: beans, groupIds: ['size'] })
    expect(unmultiply(made[1], menu, multiples).spec.amount).toEqual(sweet.amount)
  })

  it('keeps an ingredient told not to double out of it, through later changes', () => {
    const made = setMultiple([beans, cup], menu, double, 2)
    // The cup is put back to one for every size
    const kept = [made[0], cup]
    expect([...multiplied(kept, menu)]).toEqual([['304', 2]])

    const tripled = setMultiple(kept, menu, double, 3)
    expect(tripled[0].amount.cells).toEqual({ '303': '7', '304': '21' })
    expect(tripled[1]).toBe(cup)
  })

  it('turns a multiple off, and writes an edited amount back multiplied', () => {
    const made = setMultiple([beans, sweet], menu, double, 2)
    const multiples = multiplied(made, menu)

    const edited = { ...unmultiply(made[0], menu, multiples).spec, amount: single('8') }
    expect(multiply(edited, ['size'], menu, multiples).amount.cells).toEqual({ '303': '8', '304': '16' })

    const off = setMultiple(made, menu, double, 1)
    expect(off[0].amount).toEqual(single('7'))
    expect(off[1].amount).toEqual(sweet.amount)
    expect(multiplied(off, menu).size).toBe(0)
  })

  it('leaves amounts written per size in their own way alone', () => {
    const own: IngredientSpec = { ...beans, amount: { groupIds: ['size'], cells: { '303': '7', '304': '12' } } }
    expect(multiplied([own], menu).size).toBe(0)
    expect(unmultiply(own, menu, new Map([['304', 2]])).groupIds).toEqual([])
  })

  it('knows a size group by its name or its options', () => {
    expect(isSizeGroup(size)).toBe(true)
    expect(isSizeGroup(roast)).toBe(false)
    expect(isSizeGroup(extras)).toBe(false)
  })
})
