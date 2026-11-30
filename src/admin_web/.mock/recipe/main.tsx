// The recipe summary as the admin draws it, over Cove's recipes: the Milkshake (a flavour and
// extras), the Espresso (a size that swaps the coffee and the cup) and the Latte (extras only).
// Not part of the app; built to one HTML file by build.mjs.
import { useState } from 'react'
import ReactDOM from 'react-dom/client'
import { type RecipeView } from '@ninja/api/inventory'
import { useLanguage } from '@/lib/i18n'
import { RecipeSummary } from '@/features/menu/components/recipe-summary'
import { type MenuGroup, type MenuOptions } from '@/features/menu/menu-options'
import '@/styles/index.css'

type Two = [en: string, ar: string]

const STOCK: Record<number, { name: Two; unit: string }> = {
  33: { name: ['Whole Milk', 'حليب كامل الدسم'], unit: 'ml' },
  51: { name: ['Vanilla Ice Cream', 'آيس كريم فانيليا'], unit: 'ml' },
  52: { name: ['Chocolate Ice Cream', 'آيس كريم شيكولاتة'], unit: 'ml' },
  53: { name: ['Mango Ice Cream', 'آيس كريم مانجا'], unit: 'ml' },
  54: { name: ['Caramel Sauce', 'صوص كراميل'], unit: 'ml' },
  55: { name: ['Blueberry Sauce', 'صوص بلوبيري'], unit: 'ml' },
  59: { name: ['Oreo Pack', 'أوريو (كيس)'], unit: 'pcs' },
  56: { name: ['Strawberry Sauce', 'صوص فراولة'], unit: 'ml' },
  57: { name: ['Ube Sauce', 'صوص يوبي'], unit: 'ml' },
  38: { name: ['Lotus Spread', 'زبدة اللوتس'], unit: 'g' },
  43: { name: ['Nutella', 'نوتيلا'], unit: 'g' },
  58: { name: ['Pistachio', 'بيستاشيو'], unit: 'g' },
  34: { name: ['Chocolate Sauce', 'صوص شوكولاتة'], unit: 'ml' },
  36: { name: ['White Chocolate Sauce', 'صوص شوكولاتة بيضاء'], unit: 'ml' },
  81: { name: ['Whipped Cream', 'كريمة مخفوقة'], unit: 'ml' },
  1: { name: ['Espresso Beans', 'بن إسبريسو'], unit: 'g' },
  2: { name: ['4 oz Cup', 'كوب 4 أونص'], unit: 'pcs' },
  3: { name: ['8 oz Cup', 'كوب 8 أونص'], unit: 'pcs' },
  4: { name: ['12 oz Cup', 'كوب 12 أونص'], unit: 'pcs' },
  5: { name: ['Vanilla Syrup', 'سيرب فانيليا'], unit: 'ml' },
}

type GroupSpec = { name: Two; multi?: boolean; options: Array<[id: number, name: Two]> }
type Line = [slot: number, stock: number, quantity: number, options?: number[], none?: boolean]
type Item = { name: Two; groups: GroupSpec[]; lines: Line[] }

const ITEMS: Item[] = [
  {
    name: ['Milkshake', 'ميلك شيك'],
    groups: [
      {
        name: ['Flavor', 'النكهة'],
        options: [
          [20, ['Vanilla', 'فانيليا']],
          [21, ['Chocolate', 'شيكولاتة']],
          [22, ['Caramel', 'كراميل']],
          [23, ['Mango', 'مانجا']],
          [24, ['Blueberry', 'بلوبيري']],
          [25, ['Oreo', 'أوريو']],
          [26, ['Strawberry', 'فراولة']],
          [27, ['Ube', 'يوبي']],
          [50, ['Lotus', 'لوتس']],
          [51, ['Nutella', 'نوتيلا']],
          [52, ['Pistachio', 'بيستاشيو']],
        ],
      },
      {
        name: ['Extras', 'إضافات'],
        multi: true,
        options: [
          [371, ['Chocolate Sauce', 'صوص شوكليت']],
          [372, ['White Chocolate Sauce', 'صوص وايت شوكليت']],
          [373, ['Caramel Sauce', 'صوص كراميل']],
          [374, ['Whipped Cream', 'كريمة مخفوقة']],
          [375, ['Lotus', 'لوتس']],
          [376, ['Nutella', 'نوتيلا']],
        ],
      },
    ],
    lines: [
      [1, 33, 110],
      [2, 51, 450, [20]],
      [2, 52, 450, [21]],
      [2, 51, 450, [22]],
      [2, 53, 450, [23]],
      [2, 51, 450, [24]],
      [2, 51, 450, [25]],
      [2, 51, 450, [26]],
      [2, 51, 450, [27]],
      [2, 51, 450, [50]],
      [2, 51, 450, [51]],
      [2, 51, 450, [52]],
      [3, 54, 50, [22]],
      [3, 55, 60, [24]],
      [3, 59, 1, [25]],
      [3, 56, 60, [26]],
      [3, 57, 45, [27]],
      [3, 38, 45, [50]],
      [3, 43, 45, [51]],
      [3, 58, 40, [52]],
      [4, 34, 30, [371]],
      [5, 36, 30, [372]],
      [6, 54, 30, [373]],
      [7, 81, 30, [374]],
      [8, 38, 30, [375]],
      [9, 43, 40, [376]],
    ],
  },
  {
    name: ['Espresso', 'إسبريسو'],
    groups: [
      {
        name: ['Size', 'الحجم'],
        options: [
          [1, ['Single', 'سنجل']],
          [2, ['Double', 'دبل']],
        ],
      },
    ],
    lines: [
      [1, 1, 7.5],
      [1, 1, 14, [2]],
      [2, 2, 1],
      [2, 3, 1, [2]],
    ],
  },
  {
    name: ['Latte', 'لاتيه'],
    groups: [
      {
        name: ['Extras', 'إضافات'],
        multi: true,
        options: [
          [301, ['Extra Shot', 'شوت إضافي']],
          [302, ['Extra Milk', 'حليب إضافي']],
          [303, ['Vanilla Syrup', 'سيرب فانيليا']],
          [304, ['Whipped Cream', 'كريمة مخفوقة']],
        ],
      },
    ],
    lines: [
      [1, 1, 14],
      [2, 33, 250],
      [3, 4, 1],
      [4, 1, 7.5, [301]],
      [5, 33, 100, [302]],
      [6, 5, 30, [303]],
      [7, 81, 30, [304]],
    ],
  },
]

function Page() {
  const language = useLanguage((s) => s.language)
  const setLanguage = useLanguage((s) => s.setLanguage)
  const [at, setAt] = useState(0)
  const pick = (two: Two) => (language === 'ar' ? two[1] : two[0])
  const item = ITEMS[at]

  const byId: MenuOptions['byId'] = new Map()
  const groups: MenuGroup[] = item.groups.map((g, groupIndex) => ({
    id: String(groupIndex + 1),
    label: pick(g.name),
    allowMultiple: !!g.multi,
    isRequired: !g.multi,
    options: g.options.map(([id, name], index) => {
      const option = { id: String(id), label: pick(name), names: name, groupIndex, index, isDefault: false }
      byId.set(option.id, option)
      return option
    }),
  }))
  const stock = new Map(Object.entries(STOCK).map(([id, s]) => [id, { label: pick(s.name), unit: s.unit }]))
  const recipe = {
    lines: item.lines.map(([slot, stockItemId, quantity, optionIds = [], isNone = false]) => ({
      slot,
      stockItemId,
      quantity,
      optionIds,
      isNone,
    })),
  } as unknown as RecipeView

  const tab = (on: boolean) =>
    `rounded-md px-3 py-1.5 text-sm ${on ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`

  return (
    <div dir={language === 'ar' ? 'rtl' : 'ltr'} className='bg-muted/40 min-h-svh p-4'>
      <div className='mx-auto max-w-xl space-y-3'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex flex-wrap gap-1.5'>
            {ITEMS.map((it, i) => (
              <button key={it.name[0]} type='button' className={tab(i === at)} onClick={() => setAt(i)}>
                {pick(it.name)}
              </button>
            ))}
          </div>
          <button type='button' className={tab(false)} onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}>
            {language === 'ar' ? 'English' : 'عربي'}
          </button>
        </div>
        <div className='bg-background rounded-xl border p-4 shadow-sm'>
          <RecipeSummary key={`${at}-${language}`} recipe={recipe} menu={{ groups, byId }} stock={stock} />
        </div>
      </div>
    </div>
  )
}

useLanguage.getState().setLanguage('ar')
ReactDOM.createRoot(document.getElementById('root')!).render(<Page />)
