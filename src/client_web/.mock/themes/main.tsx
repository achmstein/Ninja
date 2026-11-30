// Theme ideas for the customer website, as Cove: three layouts drawn with the app's own sheet,
// stylesheet and brand colour over Cove's real menu. Each is a whole little flow (menu, an item, the
// basket) so a layout can be judged as it would be used. Not part of the app; built to one HTML file
// by build.mjs. The theme comes in the frame's hash: #theme=delivery|grid|showcase
import { useEffect, useMemo, useRef, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { Bike, Check, ChevronLeft, Clock, Minus, Plus, Search, ShoppingBag, Store, X } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { pillAction } from '@/components/ui/ninja-sheet'
import { applyBrandTheme } from '@/lib/brand-theme'
import { cn } from '@/lib/utils'
import menu from './cove-menu.json'
import './mock.css'

document.documentElement.dir = 'rtl'
document.documentElement.lang = 'ar'

type Theme = 'delivery' | 'grid' | 'showcase'
const theme = (new URLSearchParams(location.hash.slice(1)).get('theme') ?? 'delivery') as Theme

applyBrandTheme({
  primaryColor: '#50000d',
  theme: { accent: null, surface: null, radius: null, fontLatin: null, fontArabic: null, dark: null, headerSize: 'sm', mode: 'light', style: 'ninja', slab: null },
} as never)
const LOGO = 'https://cove.ninjapp.net/api/tenant/images/logo?v=639265794642166399'
const WORDMARK = 'https://cove.ninjapp.net/api/tenant/images/wordmark-en?v=639265985370458857'

type Option = { name: string; add: number; default: boolean }
type Group = { name: string; required: boolean; multi: boolean; options: Option[] }
type Item = { id: number; name: string; type: number; typeName: string; price: number; photo: string | null; order: number; groups: Group[] }
type Line = { key: string; item: Item; picks: string[]; unit: number; qty: number }

const items = (menu as Item[]).filter((i) => i.photo)
const sections = [...new Set(items.map((i) => i.type))]
  .sort((a, b) => a - b)
  .map((type) => ({ type, name: items.find((i) => i.type === type)!.typeName, items: items.filter((i) => i.type === type).sort((a, b) => a.order - b.order) }))
// Stands in for the customer's own most ordered (the menu's "top" list): a few from different sections
const top = [7, 24, 3, 1, 30, 50].map((id) => items.find((i) => i.id === id)).filter(Boolean) as Item[]
const egp = (n: number) => `${n} ج.م`
const FEE = 30

/** The basket, shared by every theme: what is in it, adding, changing the count */
function useBasket() {
  const [lines, setLines] = useState<Line[]>([])
  const add = (item: Item, picks: string[], unit: number, qty: number) =>
    setLines((ls) => {
      const key = `${item.id}:${picks.join('|')}`
      const found = ls.find((l) => l.key === key)
      return found ? ls.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l)) : [...ls, { key, item, picks, unit, qty }]
    })
  const change = (key: string, by: number) => setLines((ls) => ls.flatMap((l) => (l.key !== key ? [l] : l.qty + by > 0 ? [{ ...l, qty: l.qty + by }] : [])))
  const count = lines.reduce((s, l) => s + l.qty, 0)
  const total = lines.reduce((s, l) => s + l.unit * l.qty, 0)
  const countOf = (id: number) => lines.filter((l) => l.item.id === id).reduce((s, l) => s + l.qty, 0)
  return { lines, add, change, count, total, countOf, clear: () => setLines([]) }
}
type Basket = ReturnType<typeof useBasket>

/** What a theme's menu is given: the basket, and the way to open an item or the basket */
type MenuProps = { basket: Basket; open: (item: Item) => void; quickAdd: (item: Item) => void; showBasket: () => void }

function App() {
  const basket = useBasket()
  const [item, setItem] = useState<Item | null>(null)
  const [basketOpen, setBasketOpen] = useState(false)
  const [sent, setSent] = useState(false)
  // An item with nothing to choose goes straight in from its + ; one with choices opens
  const quickAdd = (i: Item) => (i.groups.length ? setItem(i) : basket.add(i, [], i.price, 1))
  const props: MenuProps = { basket, open: setItem, quickAdd, showBasket: () => setBasketOpen(true) }

  return (
    <>
      {theme === 'grid' ? <GridMenu {...props} /> : theme === 'showcase' ? <ShowcaseMenu {...props} /> : <DeliveryMenu {...props} />}
      <ItemSheet item={item} onClose={() => setItem(null)} onAdd={(i, picks, unit, qty) => (basket.add(i, picks, unit, qty), setItem(null))} />
      <BasketSheet
        open={basketOpen}
        basket={basket}
        onClose={() => setBasketOpen(false)}
        onOrder={() => (setBasketOpen(false), basket.clear(), setSent(true), setTimeout(() => setSent(false), 2600))}
      />
      {sent && (
        <div className='bg-foreground text-background fixed inset-x-4 top-4 z-[60] flex items-center gap-3 rounded-2xl p-4 shadow-xl'>
          <Check className='size-5' /> <span className='text-body font-semibold'>طلبك اتبعت</span>
        </div>
      )}
    </>
  )
}

/* ───────────────────────── Theme 1: Delivery (the ordering apps' layout) ───────────────────────── */

function DeliveryMenu({ basket, open, quickAdd, showBasket }: MenuProps) {
  const [mode, setMode] = useState<'delivery' | 'pickup'>('delivery')
  const [active, setActive] = useState(sections[0].type)
  const tabs = useRef<HTMLDivElement>(null)

  // The tab of the section being read lights up as the page scrolls
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (hit) setActive(Number((hit.target as HTMLElement).dataset.type))
      },
      { rootMargin: '-120px 0px -65% 0px' }
    )
    document.querySelectorAll('[data-type]').forEach((s) => seen.observe(s))
    return () => seen.disconnect()
  }, [])
  useEffect(() => {
    tabs.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [active])
  const jump = (type: number) => {
    const el = document.querySelector<HTMLElement>(`[data-type="${type}"]`)
    if (el) window.scrollTo({ top: el.offsetTop - 56, behavior: 'smooth' })
  }

  return (
    <div className='bg-background min-h-svh pb-28'>
      {/* Cover: the business's own photo, buttons over it */}
      <div className='relative h-48'>
        <img src={items.find((i) => i.id === 24)?.photo ?? ''} className='size-full object-cover' />
        <div className='absolute inset-0 bg-gradient-to-b from-black/30 to-transparent' />
        <div className='absolute inset-x-4 top-4 flex justify-between'>
          <span className='grid size-10 place-items-center rounded-full bg-white/90 shadow'>
            <Search className='size-5' />
          </span>
          <span className='grid size-10 place-items-center rounded-full bg-white/90 shadow'>
            <ChevronLeft className='size-5 rotate-180' />
          </span>
        </div>
      </div>
      {/* The business card over the cover's edge */}
      <div className='bg-card relative mx-4 -mt-10 rounded-3xl p-4 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.25)]'>
        <div className='flex items-center gap-3'>
          <img src={LOGO} className='bg-background size-14 rounded-2xl border object-contain p-1' />
          <div className='min-w-0 flex-1'>
            <h1 className='heading text-headline font-bold'>كوف</h1>
            <p className='text-muted-foreground text-note truncate'>قهوة · فرابيه · ساندوتشات · كيك</p>
          </div>
          <span className='rounded-full bg-emerald-50 px-2.5 py-1 text-caption font-semibold text-emerald-700'>مفتوح</span>
        </div>
        <div className='text-muted-foreground mt-3 flex items-center gap-4 border-t pt-3 text-note'>
          <span className='flex items-center gap-1'>
            <Clock className='size-4' /> ٢٥–٣٥ دقيقة
          </span>
          <span className='flex items-center gap-1'>
            <Bike className='size-4' /> توصيل {egp(FEE)}
          </span>
        </div>
        <div className='bg-muted mt-3 grid grid-cols-2 rounded-full p-1'>
          {(['delivery', 'pickup'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={cn('flex items-center justify-center gap-1.5 rounded-full py-2 text-note font-semibold', mode === m ? 'bg-background shadow-sm' : 'text-muted-foreground')}
            >
              {m === 'delivery' ? <Bike className='size-4' /> : <Store className='size-4' />}
              {m === 'delivery' ? 'توصيل' : 'استلام من الفرع'}
            </button>
          ))}
        </div>
      </div>

      {/* The customer's most ordered, one tap from adding again */}
      <h2 className='heading text-name mx-4 mt-6 mb-3 font-bold'>الأكثر طلباً</h2>
      <div className='no-bar flex gap-3 overflow-x-auto px-4'>
        {top.map((i) => (
          <button key={i.id} onClick={() => open(i)} className='w-32 shrink-0 text-start'>
            <div className='relative'>
              <img src={i.photo!} className='aspect-square w-full rounded-2xl object-cover' />
              <AddButton item={i} basket={basket} onAdd={quickAdd} className='absolute bottom-2 start-2' />
            </div>
            <p className='mt-1.5 truncate text-note font-semibold'>{i.name}</p>
            <p className='text-muted-foreground text-caption'>{egp(i.price)}</p>
          </button>
        ))}
      </div>

      {/* The sections' tabs, held at the top while the menu scrolls under them */}
      <div ref={tabs} className='bg-background/95 no-bar sticky top-0 z-20 mt-6 flex gap-1 overflow-x-auto border-b px-3 backdrop-blur'>
        {sections.map((s) => (
          <button
            key={s.type}
            data-tab={s.type}
            onClick={() => jump(s.type)}
            className={cn(
              'shrink-0 border-b-2 px-3 py-3.5 text-note font-semibold whitespace-nowrap transition-colors',
              active === s.type ? 'border-primary text-primary' : 'text-muted-foreground border-transparent'
            )}
          >
            {s.name}
          </button>
        ))}
      </div>

      {sections.map((s) => (
        <section key={s.type} data-type={s.type} className='px-4 pt-5'>
          <h2 className='heading text-name mb-1 font-bold'>{s.name}</h2>
          {s.items.map((i) => (
            <button key={i.id} onClick={() => open(i)} className='flex w-full items-center gap-3 border-b py-4 text-start last:border-0'>
              <div className='min-w-0 flex-1'>
                <p className='text-body font-semibold'>{i.name}</p>
                {i.groups.length > 0 && <p className='text-muted-foreground text-caption mt-0.5'>{i.groups.map((g) => g.options.map((o) => o.name).join(' / ')).join(' · ')}</p>}
                <p className='mt-2 text-note font-bold'>{egp(i.price)}</p>
              </div>
              <div className='relative shrink-0'>
                <img src={i.photo!} className='size-24 rounded-2xl object-cover' />
                <AddButton item={i} basket={basket} onAdd={quickAdd} className='absolute -bottom-2 start-1/2 -translate-x-1/2 rtl:translate-x-1/2' />
              </div>
            </button>
          ))}
        </section>
      ))}

      {basket.count > 0 && (
        <div className='fixed inset-x-0 bottom-0 z-30 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]'>
          <button onClick={showBasket} className='bg-primary text-primary-foreground flex h-14 w-full items-center gap-3 rounded-2xl px-4 shadow-lg'>
            <span className='grid size-7 place-items-center rounded-lg bg-white/20 text-note font-bold'>{basket.count}</span>
            <span className='flex-1 text-start text-body font-bold'>عرض السلة</span>
            <span className='text-body font-bold'>{egp(basket.total)}</span>
          </button>
        </div>
      )}
    </div>
  )
}

/** The + on an item's photo; once some are in the basket it shows how many */
function AddButton({ item, basket, onAdd, className }: { item: Item; basket: Basket; onAdd: (i: Item) => void; className?: string }) {
  const n = basket.countOf(item.id)
  return (
    <span
      role='button'
      onClick={(e) => (e.stopPropagation(), onAdd(item))}
      className={cn(
        'grid h-8 min-w-8 place-items-center rounded-full px-2 text-note font-bold shadow-md transition-transform active:scale-90',
        n ? 'bg-primary text-primary-foreground' : 'bg-background text-primary',
        className
      )}
    >
      {n ? n : <Plus className='size-4' strokeWidth={3} />}
    </span>
  )
}

/* ───────────────────────── Theme 2: Grid (big photos, one section at a time) ───────────────────────── */

function GridMenu({ basket, open, quickAdd, showBasket }: MenuProps) {
  const [type, setType] = useState(sections[0].type)
  const shown = sections.find((s) => s.type === type)!
  return (
    <div className='bg-muted/40 min-h-svh pb-28'>
      <header className='bg-background px-4 pt-5 pb-4'>
        <img src={WORDMARK} className='mx-auto h-6' />
        <h1 className='heading text-title mt-5 font-bold'>صباح الخير</h1>
        <p className='text-muted-foreground text-body'>تحب تشرب إيه النهارده؟</p>
        <div className='bg-muted text-muted-foreground mt-4 flex h-12 items-center gap-2 rounded-2xl px-4 text-body'>
          <Search className='size-5' /> ابحث في المنيو
        </div>
      </header>
      <div className='bg-background no-bar sticky top-0 z-20 flex gap-2 overflow-x-auto px-4 pb-3 shadow-[0_6px_12px_-10px_rgb(0_0_0/0.3)]'>
        {sections.map((s) => (
          <button
            key={s.type}
            onClick={() => (setType(s.type), window.scrollTo({ top: 0 }))}
            className={cn('shrink-0 rounded-full px-4 py-2 text-note font-semibold whitespace-nowrap', type === s.type ? 'bg-primary text-primary-foreground' : 'bg-muted')}
          >
            {s.name}
          </button>
        ))}
      </div>
      <div className='grid grid-cols-2 gap-3 p-4'>
        {shown.items.map((i) => (
          <button key={i.id} onClick={() => open(i)} className='bg-card overflow-hidden rounded-3xl text-start shadow-sm'>
            <img src={i.photo!} className='aspect-[4/5] w-full object-cover' />
            <div className='flex items-end gap-2 p-3'>
              <div className='min-w-0 flex-1'>
                <p className='truncate text-note font-semibold'>{i.name}</p>
                <p className='text-primary text-note font-bold'>{egp(i.price)}</p>
              </div>
              <AddButton item={i} basket={basket} onAdd={quickAdd} className='bg-primary text-primary-foreground shadow-none' />
            </div>
          </button>
        ))}
      </div>
      {basket.count > 0 && (
        <button onClick={showBasket} className='bg-primary text-primary-foreground fixed end-4 bottom-6 z-30 grid size-16 place-items-center rounded-full shadow-xl'>
          <ShoppingBag className='size-6' />
          <span className='bg-background text-primary absolute -top-1 -start-1 grid size-6 place-items-center rounded-full text-caption font-bold shadow'>{basket.count}</span>
        </button>
      )}
    </div>
  )
}

/* ───────────────────────── Theme 3: Showcase (featured first, rows to swipe) ───────────────────────── */

function ShowcaseMenu({ basket, open, quickAdd, showBasket }: MenuProps) {
  const featured = [24, 7, 50, 30].map((id) => items.find((i) => i.id === id)).filter(Boolean) as Item[]
  return (
    <div className='bg-background min-h-svh pb-28'>
      <header className='flex items-center justify-between px-4 py-4'>
        <img src={WORDMARK} className='h-6' />
        <span className='bg-muted grid size-10 place-items-center rounded-full'>
          <Search className='size-5' />
        </span>
      </header>
      <div className='no-bar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4'>
        {featured.map((i, n) => (
          <button key={i.id} onClick={() => open(i)} className='relative h-80 w-[85%] shrink-0 snap-center overflow-hidden rounded-[2rem] text-start'>
            <img src={i.photo!} className='absolute inset-0 size-full object-cover' />
            <div className='absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent' />
            <div className='absolute inset-x-5 bottom-5 text-white'>
              <span className='rounded-full bg-white/20 px-2.5 py-1 text-caption font-semibold backdrop-blur'>{n === 0 ? 'جديد' : 'مختار لك'}</span>
              <p className='heading text-title mt-2 font-bold'>{i.name}</p>
              <p className='text-body opacity-90'>{egp(i.price)}</p>
            </div>
          </button>
        ))}
      </div>
      {sections.map((s) => (
        <section key={s.type} className='mt-7'>
          <div className='mb-3 flex items-baseline justify-between px-4'>
            <h2 className='heading text-headline font-bold'>{s.name}</h2>
            <span className='text-primary text-note font-semibold'>الكل ({s.items.length})</span>
          </div>
          <div className='no-bar flex gap-3 overflow-x-auto px-4'>
            {s.items.map((i) => (
              <button key={i.id} onClick={() => open(i)} className='w-36 shrink-0 text-start'>
                <div className='relative'>
                  <img src={i.photo!} className='aspect-[3/4] w-full rounded-3xl object-cover' />
                  <AddButton item={i} basket={basket} onAdd={quickAdd} className='absolute end-2 bottom-2' />
                </div>
                <p className='mt-2 line-clamp-2 text-note font-semibold'>{i.name}</p>
                <p className='text-muted-foreground text-caption'>{egp(i.price)}</p>
              </button>
            ))}
          </div>
        </section>
      ))}
      {basket.count > 0 && (
        <div className='fixed inset-x-0 bottom-6 z-30 flex justify-center'>
          <button onClick={showBasket} className='bg-foreground text-background flex h-14 items-center gap-3 rounded-full ps-3 pe-6 shadow-xl'>
            <span className='bg-primary text-primary-foreground grid size-9 place-items-center rounded-full text-note font-bold'>{basket.count}</span>
            <span className='text-body font-bold'>السلة · {egp(basket.total)}</span>
          </button>
        </div>
      )}
    </div>
  )
}

/* ───────────────────────── Shared: an item, and the basket ───────────────────────── */

function ItemSheet({ item, onClose, onAdd }: { item: Item | null; onClose: () => void; onAdd: (i: Item, picks: string[], unit: number, qty: number) => void }) {
  const [picks, setPicks] = useState<Record<string, string[]>>({})
  const [qty, setQty] = useState(1)
  // Each time an item opens: its defaults chosen, one of it
  useEffect(() => {
    if (!item) return
    setQty(1)
    setPicks(Object.fromEntries(item.groups.map((g) => [g.name, g.options.filter((o) => o.default).map((o) => o.name)])))
  }, [item])
  const unit = useMemo(
    () => (item ? item.price + item.groups.reduce((s, g) => s + g.options.filter((o) => picks[g.name]?.includes(o.name)).reduce((a, o) => a + o.add, 0), 0) : 0),
    [item, picks]
  )
  const missing = item?.groups.some((g) => g.required && !picks[g.name]?.length)
  const toggle = (g: Group, o: Option) =>
    setPicks((p) => {
      const now = p[g.name] ?? []
      return { ...p, [g.name]: g.multi ? (now.includes(o.name) ? now.filter((x) => x !== o.name) : [...now, o.name]) : [o.name] }
    })

  return (
    <Sheet open={!!item} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className='p-0'>
        {item && (
          <div className='flex max-h-[85svh] flex-col'>
            <div className='overflow-y-auto'>
              <img src={item.photo!} className='aspect-[4/3] w-full object-cover' />
              <div className='p-5'>
                <SheetTitle className='heading text-title font-bold'>{item.name}</SheetTitle>
                <p className='text-primary text-headline mt-1 font-bold'>{egp(item.price)}</p>
                {item.groups.map((g) => (
                  <div key={g.name} className='mt-5'>
                    <div className='mb-2 flex items-center justify-between'>
                      <p className='text-name font-bold'>{g.name}</p>
                      {g.required && <span className='bg-muted rounded-full px-2 py-0.5 text-caption font-semibold'>مطلوب</span>}
                    </div>
                    {g.options.map((o) => {
                      const on = picks[g.name]?.includes(o.name)
                      return (
                        <button key={o.name} onClick={() => toggle(g, o)} className='flex w-full items-center gap-3 border-b py-3 text-start last:border-0'>
                          <span className={cn('grid size-5 place-items-center border-2', g.multi ? 'rounded-md' : 'rounded-full', on ? 'border-primary bg-primary' : 'border-border')}>
                            {on && <Check className='text-primary-foreground size-3' strokeWidth={4} />}
                          </span>
                          <span className='flex-1 text-body'>{o.name}</span>
                          {o.add > 0 && <span className='text-muted-foreground text-note'>+{egp(o.add)}</span>}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
            <div className='flex items-center gap-3 border-t p-4'>
              <Stepper qty={qty} onChange={(by) => setQty((q) => Math.max(1, q + by))} />
              <button disabled={missing} onClick={() => onAdd(item, Object.values(picks).flat(), unit, qty)} className={cn(pillAction, 'flex-1 justify-between px-5')}>
                <span>أضف للسلة</span>
                <span>{egp(unit * qty)}</span>
              </button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Stepper({ qty, onChange, small }: { qty: number; onChange: (by: number) => void; small?: boolean }) {
  return (
    <div className={cn('bg-muted flex items-center rounded-full', small ? 'h-9' : 'h-12')}>
      <button onClick={() => onChange(-1)} className={cn('grid place-items-center', small ? 'size-9' : 'size-12')}>
        <Minus className='size-4' />
      </button>
      <span className='w-6 text-center text-body font-bold'>{qty}</span>
      <button onClick={() => onChange(1)} className={cn('grid place-items-center', small ? 'size-9' : 'size-12')}>
        <Plus className='size-4' />
      </button>
    </div>
  )
}

function BasketSheet({ open, basket, onClose, onOrder }: { open: boolean; basket: Basket; onClose: () => void; onOrder: () => void }) {
  useEffect(() => {
    if (open && basket.count === 0) onClose()
  }, [open, basket.count, onClose])
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent>
        <SheetTitle className='heading text-headline mb-2 font-bold'>سلتك</SheetTitle>
        <div className='max-h-[50svh] overflow-y-auto'>
          {basket.lines.map((l) => (
            <div key={l.key} className='flex items-center gap-3 border-b py-3 last:border-0'>
              <img src={l.item.photo!} className='size-14 rounded-xl object-cover' />
              <div className='min-w-0 flex-1'>
                <p className='truncate text-body font-semibold'>{l.item.name}</p>
                {l.picks.length > 0 && <p className='text-muted-foreground text-caption'>{l.picks.join('، ')}</p>}
                <p className='text-note font-bold'>{egp(l.unit * l.qty)}</p>
              </div>
              <Stepper small qty={l.qty} onChange={(by) => basket.change(l.key, by)} />
            </div>
          ))}
        </div>
        <div className='text-muted-foreground mt-3 space-y-1.5 border-t pt-3 text-note'>
          <div className='flex justify-between'>
            <span>المجموع</span>
            <span>{egp(basket.total)}</span>
          </div>
          <div className='flex justify-between'>
            <span>التوصيل</span>
            <span>{egp(FEE)}</span>
          </div>
          <div className='text-foreground flex justify-between text-body font-bold'>
            <span>الإجمالي</span>
            <span>{egp(basket.total + FEE)}</span>
          </div>
        </div>
        <button onClick={onOrder} className={cn(pillAction, 'mt-4')}>
          اطلب الآن
        </button>
        <button onClick={onClose} className='text-muted-foreground mt-2 flex w-full items-center justify-center gap-1 py-2 text-note'>
          <X className='size-4' /> كمّل الطلب
        </button>
      </SheetContent>
    </Sheet>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
