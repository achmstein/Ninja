// The recipe summary as the admin draws it: Chillax's Turkish coffee (the bag by roast and spice,
// the amount by size; an example, Chillax has no recipe saved), and Cove's Milkshake (a flavour and
// extras), Espresso (a size that swaps the coffee and the cup) and Latte (extras only).
// Not part of the app; built to one HTML file by build.mjs.
import { useEffect, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { CookingPot, MoreHorizontal } from 'lucide-react'
import { type RecipeView } from '@ninja/api/inventory'
import { useLanguage, useT } from '@/lib/i18n'
import { DirectionProvider, useDirection } from '@/context/direction-provider'
import { Button } from '@/components/ui/button'
import { draftLines, fromApi, type RecipeDraft } from '@/features/inventory/public'
import { DeductionPreview } from '@/features/menu/components/deduction-preview'
import { RecipeBuilder } from '@/features/menu/components/recipe-builder'
import { RecipeSummary } from '@/features/menu/components/recipe-summary'
import { type MenuGroup, type MenuOptions } from '@/features/menu/menu-options'
import './mock.css'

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
  151: { name: ['Turkish Coffee Light Plain', 'بن تركي فاتح ساده'], unit: 'g' },
  152: { name: ['Turkish Coffee Light Spiced', 'بن تركي فاتح محوج'], unit: 'g' },
  153: { name: ['Turkish Coffee Medium Plain', 'بن تركي وسط ساده'], unit: 'g' },
  154: { name: ['Turkish Coffee Medium Spiced', 'بن تركي وسط محوج'], unit: 'g' },
  155: { name: ['Turkish Coffee Dark Plain', 'بن تركي غامق ساده'], unit: 'g' },
  156: { name: ['Turkish Coffee Dark Spiced', 'بن تركي غامق محوج'], unit: 'g' },
  160: { name: ['Sugar', 'سكر'], unit: 'g' },
}

type GroupSpec = { name: Two; multi?: boolean; options: Array<[id: number, name: Two, isDefault?: boolean]> }
type Line = [slot: number, stock: number, quantity: number, options?: number[], none?: boolean]
type Item = { name: Two; groups: GroupSpec[]; lines: Line[] }

const ITEMS: Item[] = [
  {
    name: ['Turkish Coffee (Chillax)', 'قهوة تركي (Chillax)'],
    groups: [
      {
        name: ['Roasting', 'التحميص'],
        options: [
          [291, ['Light', 'فاتح']],
          [292, ['Medium', 'وسط'], true],
          [293, ['Dark', 'غامق']],
        ],
      },
      {
        name: ['Tahwiga', 'التحويجة'],
        options: [
          [294, ['Plain', 'سادة'], true],
          [295, ['Spiced', 'محوج']],
        ],
      },
      {
        name: ['Sugar Level', 'السكر'],
        options: [
          [296, ['Plain', 'سادة']],
          [297, ['Light Sugar', 'على الريحة']],
          [298, ['Medium Sugar', 'مضبوط'], true],
          [299, ['Sweet', 'زيادة']],
          [300, ['Extra Sweet', 'مانو']],
        ],
      },
      {
        name: ['Cup', 'الكوباية'],
        options: [
          [301, ['Cup', 'كوباية'], true],
          [302, ['Finjan', 'فنجان']],
        ],
      },
      {
        name: ['Size', 'الحجم'],
        options: [
          [303, ['Single', 'سنجل'], true],
          [304, ['Double', 'دبل']],
        ],
      },
    ],
    lines: [
      [1, 153, 7],
      [1, 151, 7, [291, 294, 303]],
      [1, 151, 14, [291, 294, 304]],
      [1, 152, 7, [291, 295, 303]],
      [1, 152, 14, [291, 295, 304]],
      [1, 153, 7, [292, 294, 303]],
      [1, 153, 14, [292, 294, 304]],
      [1, 154, 7, [292, 295, 303]],
      [1, 154, 14, [292, 295, 304]],
      [1, 155, 7, [293, 294, 303]],
      [1, 155, 14, [293, 294, 304]],
      [1, 156, 7, [293, 295, 303]],
      [1, 156, 14, [293, 295, 304]],
      [2, 160, 7],
      [2, 160, 0, [296, 303], true],
      [2, 160, 0, [296, 304], true],
      [2, 160, 3, [297, 303]],
      [2, 160, 6, [297, 304]],
      [2, 160, 7, [298, 303]],
      [2, 160, 14, [298, 304]],
      [2, 160, 10, [299, 303]],
      [2, 160, 20, [299, 304]],
      [2, 160, 14, [300, 303]],
      [2, 160, 28, [300, 304]],
    ],
  },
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
  {
    name: ['New item', 'صنف جديد'],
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
    lines: [],
  },
]

/** The menu's choices and the shelf, in the page's language */
function useItem(item: Item, language: 'ar' | 'en') {
  const pick = (two: Two) => (language === 'ar' ? two[1] : two[0])
  const byId: MenuOptions['byId'] = new Map()
  const groups: MenuGroup[] = item.groups.map((g, groupIndex) => ({
    id: String(groupIndex + 1),
    label: pick(g.name),
    allowMultiple: !!g.multi,
    isRequired: !g.multi,
    options: g.options.map(([id, name, isDefault = false], index) => {
      const option = { id: String(id), label: pick(name), names: name, groupIndex, index, isDefault }
      byId.set(option.id, option)
      return option
    }),
  }))
  const menu: MenuOptions = { groups, byId }
  const stock = new Map(Object.entries(STOCK).map(([id, s]) => [id, { label: pick(s.name), unit: s.unit }]))
  const ingredients = Object.entries(STOCK).map(([id, s]) => ({
    value: id,
    label: pick(s.name),
    unit: s.unit,
    names: [...s.name],
  }))
  return { menu, stock, ingredients }
}

const read = (item: Item, menu: MenuOptions): RecipeDraft =>
  fromApi(
    {
      lines: item.lines.map(([slot, stockItemId, quantity, optionIds = [], isNone = false]) => ({
        slot,
        stockItemId,
        quantity,
        optionIds,
        isNone,
      })),
    } as unknown as RecipeView,
    (optionId) => {
      const option = menu.byId.get(optionId)
      return option ? menu.groups[option.groupIndex]?.id : undefined
    },
    menu.groups.map((g) => g.id)
  )

/**
 * The item's panel as the admin opens it: the same width, header, tabs, padding and footer
 * (entity-sheet.tsx at sm:max-w-2xl, as item-sheet.tsx asks), with the Stock tab's own layout
 * inside (stock-rule-section.tsx): the summary with its Edit button, or the editor with Save
 * and Cancel in the footer.
 */
function ItemPanel({ item, language }: { item: Item; language: 'ar' | 'en' }) {
  const t = useT()
  const ar = language === 'ar'
  const { menu, stock, ingredients } = useItem(item, language)
  const [saved, setSaved] = useState<RecipeDraft>(() => read(item, menu))
  const [draft, setDraft] = useState<RecipeDraft>(saved)
  const [editing, setEditing] = useState(false)
  const lines = draftLines(editing ? draft : saved)
  const recipe = { lines: draftLines(saved) } as unknown as RecipeView
  const tabs = ar
    ? ['التفاصيل', 'الاختيارات', 'يُقترح معه', 'المخزون', 'الفرع']
    : ['Details', 'Choices', 'Goes with', 'Stock', 'Branch']

  return (
    <div className='bg-background flex h-svh w-full flex-col border-s shadow-lg sm:max-w-2xl'>
      <div className='flex flex-col gap-3 p-4'>
        <div className='text-foreground font-semibold'>{ar ? item.name[1] : item.name[0]}</div>
        <div className='bg-muted text-muted-foreground inline-flex h-9 w-full items-center justify-start gap-1 rounded-lg p-[3px]'>
          {tabs.map((label, i) => (
            <span
              key={label}
              className={
                i === 3
                  ? 'bg-background text-foreground rounded-md px-2 py-1 text-sm font-medium shadow-sm'
                  : 'px-2 py-1 text-sm font-medium'
              }
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5'>
        {editing ? (
          <div className='space-y-4'>
            <RecipeBuilder draft={draft} onChange={setDraft} menu={menu} ingredients={ingredients} />
            <DeductionPreview lines={lines} menu={menu} stock={stock} />
          </div>
        ) : (
          <div className='flex flex-col gap-4'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <h3 className='flex items-center gap-2 text-sm font-medium'>
                <CookingPot className='text-muted-foreground h-4 w-4' />
                {t('usesIngredients')}
              </h3>
              <div className='flex items-center gap-2'>
                <Button
                  type='button'
                  size='sm'
                  onClick={() => {
                    setDraft(saved)
                    setEditing(true)
                  }}
                >
                  <CookingPot />
                  {t('editRecipe')}
                </Button>
                <Button type='button' variant='ghost' size='icon' className='size-9' aria-label={t('moreActions')}>
                  <MoreHorizontal className='h-4 w-4' />
                </Button>
              </div>
            </div>
            {recipe.lines.length > 0 && <RecipeSummary recipe={recipe} menu={menu} stock={stock} />}
            <DeductionPreview lines={lines} menu={menu} stock={stock} />
          </div>
        )}
      </div>

      {editing && (
        <div className='border-border/60 bg-background flex items-center justify-end gap-2 border-t p-4'>
          <Button type='button' variant='outline' size='sm' onClick={() => setEditing(false)}>
            {t('cancel')}
          </Button>
          <Button
            type='button'
            size='sm'
            onClick={() => {
              setSaved(draft)
              setEditing(false)
            }}
          >
            {t('save')}
          </Button>
        </div>
      )}
    </div>
  )
}

function Page() {
  const language = useLanguage((s) => s.language)
  const setLanguage = useLanguage((s) => s.setLanguage)
  const { setDir } = useDirection()
  const [at, setAt] = useState(0)
  const ar = language === 'ar'
  // The admin's fonts and mirroring hang on the page's direction
  useEffect(() => setDir(ar ? 'rtl' : 'ltr'), [ar, setDir])

  const tab = (on: boolean) =>
    `rounded-md px-3 py-1.5 text-sm ${on ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground border'}`

  return (
    <div className='flex h-svh'>
      {/* What sits behind the panel in the admin is the menu page, dimmed; here, the switches */}
      <div className='bg-muted flex min-w-0 flex-1 flex-col gap-3 p-4'>
        <div className='text-muted-foreground text-xs'>
          {ar ? 'اختر صنفًا لعرض لوحته كما تظهر في الإدارة' : 'Pick an item to see its panel as the admin shows it'}
        </div>
        <div className='flex flex-col items-start gap-1.5'>
          {ITEMS.map((it, i) => (
            <button key={it.name[0]} type='button' className={tab(i === at)} onClick={() => setAt(i)}>
              {ar ? it.name[1] : it.name[0]}
            </button>
          ))}
        </div>
        <button type='button' className={`${tab(false)} self-start`} onClick={() => setLanguage(ar ? 'en' : 'ar')}>
          {ar ? 'English' : 'عربي'}
        </button>
      </div>
      <ItemPanel key={`${at}-${language}`} item={ITEMS[at]} language={ar ? 'ar' : 'en'} />
    </div>
  )
}

useLanguage.getState().setLanguage('ar')
ReactDOM.createRoot(document.getElementById('root')!).render(
  <DirectionProvider>
    <Page />
  </DirectionProvider>
)
