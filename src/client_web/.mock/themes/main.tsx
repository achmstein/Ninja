// Theme ideas for the customer website, as Cove: one ordering experience (the menu with its sections,
// an item with its choices, the basket, the tabs at the bottom) dressed in five different styles. The
// flow and its rules are shared, as the real themes share their page hooks; each style only draws.
// Built with the app's own sheet, stylesheet and motion over Cove's real menu. Not part of the app;
// built to one HTML file by build.mjs. The style comes in the frame's hash: #theme=classic|noir|pop|soft|editorial
import { useEffect, useMemo, useState, type FC, type ReactNode } from 'react'
import ReactDOM from 'react-dom/client'
import { AnimatePresence, motion } from 'motion/react'
import { Bike, CalendarDays, Check, Minus, Plus, Receipt, Search, ShoppingBag, Store, User, UtensilsCrossed } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { applyBrandTheme } from '@/lib/brand-theme'
import { cn } from '@/lib/utils'
import menu from './cove-menu.json'
import './mock.css'

document.documentElement.dir = 'rtl'
document.documentElement.lang = 'ar'

applyBrandTheme({
  primaryColor: '#50000d',
  theme: { accent: null, surface: null, radius: null, fontLatin: null, fontArabic: null, dark: null, headerSize: 'sm', mode: 'light', style: 'ninja', slab: null },
} as never)
const LOGO = 'https://cove.ninjapp.net/api/tenant/images/logo?v=639265794642166399'
const WORDMARK = 'https://cove.ninjapp.net/api/tenant/images/wordmark-en?v=639265985370458857'
const WORDMARK_DARK = 'https://cove.ninjapp.net/api/tenant/images/wordmark-en-dark?v=639265794645478808'

/* ───────────── The menu, and the rules every style shares ───────────── */

type Option = { name: string; add: number; default: boolean }
type Group = { name: string; required: boolean; multi: boolean; options: Option[] }
type Item = { id: number; name: string; type: number; typeName: string; price: number; photo: string | null; order: number; groups: Group[] }
type Line = { key: string; item: Item; picks: string[]; unit: number; qty: number }
type Section = { type: number; name: string; items: Item[] }

const items = (menu as Item[]).filter((i) => i.photo)
const sections: Section[] = [...new Set(items.map((i) => i.type))]
  .sort((a, b) => a - b)
  .map((type) => ({ type, name: items.find((i) => i.type === type)!.typeName, items: items.filter((i) => i.type === type).sort((a, b) => a.order - b.order) }))
const egp = (n: number) => `${n} ج.م`
const FEE = 30
const priceWith = (item: Item, picks: string[]) => item.price + item.groups.flatMap((g) => g.options).filter((o) => picks.includes(o.name)).reduce((s, o) => s + o.add, 0)
const defaults = (item: Item) => item.groups.flatMap((g) => g.options.filter((o) => o.default).map((o) => o.name))

function useBasket() {
  const [lines, setLines] = useState<Line[]>([])
  const add = (item: Item, picks: string[] = defaults(item), qty = 1) =>
    setLines((ls) => {
      const key = `${item.id}:${picks.join('|')}`
      const found = ls.find((l) => l.key === key)
      return found ? ls.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l)) : [...ls, { key, item, picks, unit: priceWith(item, picks), qty }]
    })
  const change = (key: string, by: number) => setLines((ls) => ls.flatMap((l) => (l.key !== key ? [l] : l.qty + by > 0 ? [{ ...l, qty: l.qty + by }] : [])))
  return {
    lines,
    add,
    change,
    count: lines.reduce((s, l) => s + l.qty, 0),
    total: lines.reduce((s, l) => s + l.unit * l.qty, 0),
    countOf: (id: number) => lines.filter((l) => l.item.id === id).reduce((s, l) => s + l.qty, 0),
    clear: () => setLines([]),
  }
}
type Basket = ReturnType<typeof useBasket>

/** The section being read, lit in the tabs as the page scrolls */
function useActiveSection() {
  const [active, setActive] = useState(sections[0].type)
  useEffect(() => {
    const seen = new IntersectionObserver(
      (es) => {
        const hit = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (hit) setActive(Number((hit.target as HTMLElement).dataset.sec))
      },
      { rootMargin: '-110px 0px -60% 0px' }
    )
    document.querySelectorAll('[data-sec]').forEach((s) => seen.observe(s))
    return () => seen.disconnect()
  }, [])
  const jump = (type: number) => {
    const el = document.querySelector<HTMLElement>(`[data-sec="${type}"]`)
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 60, behavior: 'smooth' })
  }
  return { active, jump }
}

/* ───────────── What a style draws ───────────── */

type Mode = 'delivery' | 'pickup'
type TileProps = { item: Item; index: number; count: number; open: () => void; add: () => void }
type Style = {
  page: string
  Header: FC<{ mode: Mode; setMode: (m: Mode) => void }>
  Tabs: FC<{ active: number; jump: (t: number) => void }>
  Section: FC<{ section: Section; index: number; children: ReactNode }>
  list: string
  Tile: FC<TileProps>
  /** The bottom of every page: the tabs, and the basket a tap away */
  Dock: FC<{ count: number; total: number; open: () => void }>
  sheet: {
    content: string
    photo: string
    title: string
    price: string
    group: string
    option: (on: boolean) => string
    mark: (on: boolean, multi: boolean) => string
    foot: string
    stepper: string
    add: string
    line: string
  }
}

const NAV = [
  { label: 'المنيو', icon: UtensilsCrossed },
  { label: 'الحجز', icon: CalendarDays },
  { label: 'طلباتي', icon: Receipt },
  { label: 'حسابي', icon: User },
]
const MODES: { m: Mode; label: string; icon: typeof Bike }[] = [
  { m: 'delivery', label: 'توصيل', icon: Bike },
  { m: 'pickup', label: 'استلام', icon: Store },
]
/** Stops a tile's + from also opening the item */
const stop = (f: () => void) => (e: { stopPropagation: () => void }) => (e.stopPropagation(), f())

/* ═════════════ 1. Classic: clean and familiar, the ordering apps' look ═════════════ */

const classic: Style = {
  page: "bg-background text-foreground font-['Cairo']",
  Header: ({ mode, setMode }) => (
    <header className='px-4 pt-4'>
      <div className='flex items-center justify-between'>
        <img src={WORDMARK} className='h-6' />
        <img src={LOGO} className='size-10 rounded-full border object-contain p-1' />
      </div>
      <div className='bg-muted mt-4 grid grid-cols-2 rounded-xl p-1'>
        {MODES.map(({ m, label, icon: I }) => (
          <button key={m} onClick={() => setMode(m)} className={cn('flex items-center justify-center gap-1.5 rounded-lg py-2 text-note font-semibold', mode === m ? 'bg-background shadow-sm' : 'text-muted-foreground')}>
            <I className='size-4' /> {label}
          </button>
        ))}
      </div>
      <div className='bg-muted text-muted-foreground mt-3 flex h-11 items-center gap-2 rounded-xl px-3 text-note'>
        <Search className='size-4' /> ابحث في المنيو
      </div>
    </header>
  ),
  Tabs: ({ active, jump }) => (
    <div className='no-bar flex gap-1 overflow-x-auto border-b px-3'>
      {sections.map((s) => (
        <button key={s.type} onClick={() => jump(s.type)} className={cn('shrink-0 border-b-2 px-3 py-3 text-note font-semibold whitespace-nowrap', active === s.type ? 'border-primary text-primary' : 'text-muted-foreground border-transparent')}>
          {s.name}
        </button>
      ))}
    </div>
  ),
  Section: ({ section, children }) => (
    <section data-sec={section.type} className='pt-5'>
      <h2 className='mb-1 px-4 text-name font-bold'>{section.name}</h2>
      {children}
    </section>
  ),
  list: 'px-4',
  Tile: ({ item, count, open, add }) => (
    <button onClick={open} className='flex w-full items-center gap-3 border-b py-3.5 text-start'>
      <div className='min-w-0 flex-1'>
        <p className='text-body font-semibold'>{item.name}</p>
        {item.groups[0] && <p className='text-muted-foreground text-caption'>{item.groups[0].options.map((o) => o.name).join(' · ')}</p>}
        <p className='mt-1.5 text-note font-bold'>{egp(item.price)}</p>
      </div>
      <div className='relative shrink-0'>
        <img src={item.photo!} className='size-[88px] rounded-xl object-cover' />
        <span onClick={stop(add)} className={cn('absolute -bottom-2 start-1/2 grid h-8 min-w-8 -translate-x-1/2 place-items-center rounded-full px-2 text-note font-bold shadow-md rtl:translate-x-1/2', count ? 'bg-primary text-primary-foreground' : 'bg-background text-primary')}>
          {count || <Plus className='size-4' strokeWidth={3} />}
        </span>
      </div>
    </button>
  ),
  // The tab bar with the basket raised in its middle; the total under it
  Dock: ({ count, total, open }) => (
    <nav className='bg-background grid grid-cols-5 items-end border-t pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]'>
      {NAV.slice(0, 2).map(({ label, icon: I }, i) => (
        <span key={label} className={cn('flex flex-col items-center gap-0.5 text-caption font-semibold', i === 0 ? 'text-primary' : 'text-muted-foreground')}>
          <I className='size-5' /> {label}
        </span>
      ))}
      <div className='flex flex-col items-center'>
        <motion.button
          key={count}
          initial={{ scale: count ? 1.25 : 1 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 12 }}
          onClick={open}
          className='bg-primary text-primary-foreground border-background relative -mt-9 grid size-16 place-items-center rounded-full border-4 shadow-lg'
        >
          <ShoppingBag className='size-6' />
          {count > 0 && <span className='bg-background text-primary absolute -top-1 -end-1 grid size-6 place-items-center rounded-full text-caption font-bold shadow'>{count}</span>}
        </motion.button>
        <span className='text-primary text-caption font-bold'>{count ? egp(total) : 'السلة'}</span>
      </div>
      {NAV.slice(2).map(({ label, icon: I }) => (
        <span key={label} className='text-muted-foreground flex flex-col items-center gap-0.5 text-caption font-semibold'>
          <I className='size-5' /> {label}
        </span>
      ))}
    </nav>
  ),
  sheet: {
    content: '',
    photo: 'aspect-[4/3] w-full object-cover',
    title: 'text-title font-bold',
    price: 'text-primary text-headline font-bold',
    group: 'text-name font-bold',
    option: () => 'border-b',
    mark: (on, multi) => cn('size-5 border-2', multi ? 'rounded-md' : 'rounded-full', on ? 'border-primary bg-primary text-primary-foreground' : 'border-border'),
    foot: 'border-t',
    stepper: 'bg-muted rounded-full',
    add: 'bg-primary text-primary-foreground rounded-full',
    line: 'border-b',
  },
}

/* ═════════════ 2. Noir: dark and gold, serif names, photos in arches ═════════════ */

const noir: Style = {
  page: "bg-[#0d0c0b] text-[#eee5d6] font-['Tajawal']",
  Header: ({ mode, setMode }) => (
    <header className='px-6 pt-8 pb-5 text-center'>
      <img src={WORDMARK_DARK} className='mx-auto h-7' />
      <div className='mt-4 flex items-center gap-3'>
        <span className='h-px flex-1 bg-[#c9a96e]/40' />
        <span className='text-caption tracking-[0.4em] text-[#c9a96e]'>القائمة</span>
        <span className='h-px flex-1 bg-[#c9a96e]/40' />
      </div>
      <div className='mt-5 flex justify-center gap-8'>
        {MODES.map(({ m, label }) => (
          <button key={m} onClick={() => setMode(m)} className={cn('pb-1 text-note tracking-wider', mode === m ? 'border-b border-[#c9a96e] text-[#c9a96e]' : 'text-[#eee5d6]/50')}>
            {label}
          </button>
        ))}
      </div>
    </header>
  ),
  Tabs: ({ active, jump }) => (
    <div className='no-bar flex gap-6 overflow-x-auto border-y border-[#c9a96e]/20 px-6'>
      {sections.map((s) => (
        <button key={s.type} onClick={() => jump(s.type)} className={cn('relative shrink-0 py-3.5 text-note whitespace-nowrap', active === s.type ? 'text-[#c9a96e]' : 'text-[#eee5d6]/50')}>
          {s.name}
          {active === s.type && <motion.span layoutId='noir-tab' className='absolute start-1/2 bottom-1 size-1.5 -translate-x-1/2 rotate-45 bg-[#c9a96e] rtl:translate-x-1/2' />}
        </button>
      ))}
    </div>
  ),
  Section: ({ section, children }) => (
    <section data-sec={section.type} className='pt-10'>
      <div className='mb-6 flex items-center gap-4 px-6'>
        <span className='h-px flex-1 bg-gradient-to-l from-[#c9a96e]/60 to-transparent' />
        <h2 className="font-['Amiri'] text-[28px] text-[#c9a96e]">{section.name}</h2>
        <span className='h-px flex-1 bg-gradient-to-r from-[#c9a96e]/60 to-transparent' />
      </div>
      {children}
    </section>
  ),
  list: 'grid grid-cols-2 gap-x-4 gap-y-8 px-5',
  Tile: ({ item, count, open, add }) => (
    <button onClick={open} className='text-center'>
      <div className='relative'>
        <img src={item.photo!} className='aspect-[3/4] w-full rounded-t-full border border-[#c9a96e]/30 object-cover p-1' />
        <span onClick={stop(add)} className={cn('absolute -bottom-3 start-1/2 grid size-8 -translate-x-1/2 place-items-center rounded-full border text-note font-bold rtl:translate-x-1/2', count ? 'border-[#c9a96e] bg-[#c9a96e] text-black' : 'border-[#c9a96e] bg-[#0d0c0b] text-[#c9a96e]')}>
          {count || <Plus className='size-4' />}
        </span>
      </div>
      <p className="mt-5 font-['Amiri'] text-[19px] leading-tight">{item.name}</p>
      <p className='mt-1 text-note tracking-wider text-[#c9a96e]'>{egp(item.price)}</p>
    </button>
  ),
  // A slim black capsule with a gold edge, icons only; the basket a gold diamond that opens into the total
  Dock: ({ count, total, open }) => (
    <div className='flex justify-center pb-[calc(1.25rem+env(safe-area-inset-bottom))]'>
      <motion.div layout className='flex h-14 items-center gap-1 rounded-full border border-[#c9a96e]/40 bg-black/85 px-2 shadow-[0_20px_40px_-10px_rgb(0_0_0/0.8)] backdrop-blur'>
        {NAV.map(({ label, icon: I }, i) => (
          <span key={label} className={cn('relative grid size-11 place-items-center', i === 0 ? 'text-[#c9a96e]' : 'text-[#eee5d6]/40')}>
            <I className='size-[18px]' strokeWidth={1.5} />
            {i === 0 && <span className='absolute bottom-1 size-1 rotate-45 bg-[#c9a96e]' />}
          </span>
        ))}
        <span className='mx-1 h-6 w-px bg-[#c9a96e]/30' />
        <motion.button layout onClick={open} className='flex h-10 items-center gap-2 rounded-full px-3 text-[#c9a96e]'>
          <motion.span key={count} initial={{ rotate: 45, scale: count ? 1.6 : 1 }} animate={{ rotate: 45, scale: 1 }} className='grid size-6 place-items-center border border-[#c9a96e] bg-[#c9a96e]/10'>
            <span className='-rotate-45 text-caption font-bold'>{count}</span>
          </motion.span>
          {count > 0 && (
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className='text-note tracking-wider whitespace-nowrap'>
              {egp(total)}
            </motion.span>
          )}
        </motion.button>
      </motion.div>
    </div>
  ),
  sheet: {
    content: "bg-[#141210] text-[#eee5d6] font-['Tajawal']",
    photo: 'mx-auto mt-6 aspect-[3/4] w-56 rounded-t-full border border-[#c9a96e]/40 object-cover p-1',
    title: "text-center font-['Amiri'] text-[30px]",
    price: 'text-center text-body tracking-widest text-[#c9a96e]',
    group: 'text-note tracking-[0.3em] text-[#c9a96e]',
    option: () => 'border-b border-[#c9a96e]/15',
    mark: (on) => cn('size-4 rotate-45 border', on ? 'border-[#c9a96e] bg-[#c9a96e] text-transparent' : 'border-[#c9a96e]/50 text-transparent'),
    foot: 'border-t border-[#c9a96e]/20',
    stepper: 'border border-[#c9a96e]/40',
    add: 'bg-[#c9a96e] text-black tracking-wider',
    line: 'border-b border-[#c9a96e]/15',
  },
}

/* ═════════════ 3. Pop: bold, loud and fun; thick lines, hard shadows ═════════════ */

const ink = 'border-[2.5px] border-black'
const hard = 'shadow-[4px_4px_0_#000]'
const pop: Style = {
  page: "bg-[#fff3dc] text-black font-['Cairo']",
  Header: ({ mode, setMode }) => (
    <header className='border-b-[2.5px] border-black bg-[#ffd23f] px-4 pt-5 pb-5'>
      <div className='flex items-center justify-between'>
        <img src={WORDMARK} className='h-6' />
        <span className={cn('grid size-11 place-items-center rounded-full bg-white', ink, hard)}>
          <img src={LOGO} className='size-7 object-contain' />
        </span>
      </div>
      <h1 className="mt-4 font-['Lalezar'] text-[38px] leading-none">جعان؟ اطلب!</h1>
      <div className='mt-4 flex gap-2'>
        {MODES.map(({ m, label, icon: I }) => (
          <button key={m} onClick={() => setMode(m)} className={cn('flex items-center gap-1.5 rounded-full px-4 py-1.5 text-note font-bold', ink, mode === m ? 'bg-black text-[#ffd23f]' : 'bg-white')}>
            <I className='size-4' /> {label}
          </button>
        ))}
      </div>
      <div className={cn('mt-3 flex h-12 items-center gap-2 rounded-xl bg-white px-3 text-note font-semibold', ink, hard)}>
        <Search className='size-5' /> دوّر على أي حاجة
      </div>
    </header>
  ),
  Tabs: ({ active, jump }) => (
    <div className='no-bar flex gap-2 overflow-x-auto bg-[#fff3dc] px-4 py-3'>
      {sections.map((s) => (
        <button key={s.type} onClick={() => jump(s.type)} className={cn('shrink-0 rounded-full px-4 py-1.5 text-note font-bold whitespace-nowrap transition-transform', ink, active === s.type ? cn('-translate-y-0.5 bg-[#ff5fa2]', hard) : 'bg-white')}>
          {s.name}
        </button>
      ))}
    </div>
  ),
  Section: ({ section, index, children }) => (
    <section data-sec={section.type} className='pt-6'>
      <h2 className="relative mx-4 mb-4 inline-block font-['Lalezar'] text-[30px] leading-none">
        <span className={cn('absolute inset-x-[-6px] bottom-0 h-3 -skew-x-12', ['bg-[#7ee0c3]', 'bg-[#ff5fa2]', 'bg-[#8fb8ff]', 'bg-[#ffd23f]'][index % 4])} />
        <span className='relative'>{section.name}</span>
      </h2>
      {children}
    </section>
  ),
  list: 'grid grid-cols-2 gap-4 px-4',
  Tile: ({ item, index, count, open, add }) => (
    <button onClick={open} className={cn('overflow-hidden rounded-2xl bg-white text-start', ink, hard)}>
      <div className='relative border-b-[2.5px] border-black'>
        <img src={item.photo!} className='aspect-square w-full object-cover' />
        <span className={cn('absolute top-2 start-2 rounded-lg bg-[#ffd23f] px-2 py-0.5 text-note font-black', ink, index % 2 ? 'rotate-3' : '-rotate-3')}>{item.price}</span>
      </div>
      <div className='flex items-center gap-2 p-2.5'>
        <p className='line-clamp-2 min-w-0 flex-1 text-note leading-tight font-bold'>{item.name}</p>
        <span onClick={stop(add)} className={cn('grid size-9 shrink-0 place-items-center rounded-lg text-note font-black', ink, count ? 'bg-[#ff5fa2]' : 'bg-black text-white')}>
          {count || <Plus className='size-5' strokeWidth={3} />}
        </span>
      </div>
    </button>
  ),
  // A chunky sticker of a toolbar, and the basket a tilted pink block that wiggles when something lands in it
  Dock: ({ count, total, open }) => (
    <div className='flex items-stretch gap-3 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'>
      <nav className={cn('grid flex-1 grid-cols-4 rounded-2xl bg-white p-1.5', ink, hard)}>
        {NAV.map(({ label, icon: I }, i) => (
          <span key={label} className={cn('flex flex-col items-center rounded-xl py-1.5 text-caption font-bold', i === 0 && 'bg-[#ffd23f]')}>
            <I className='size-5' strokeWidth={2.5} /> {label}
          </span>
        ))}
      </nav>
      <motion.button
        key={count}
        onClick={open}
        initial={{ rotate: -4 }}
        animate={{ rotate: count ? [-4, 8, -10, 6, -4] : -4 }}
        transition={{ duration: 0.5 }}
        className={cn('flex w-20 flex-col items-center justify-center rounded-2xl bg-[#ff5fa2]', ink, hard)}
      >
        <span className="font-['Lalezar'] text-[30px] leading-none">{count}</span>
        <span className='text-micro font-black'>{count ? total : 'سلة'}</span>
      </motion.button>
    </div>
  ),
  sheet: {
    content: "bg-[#fff3dc] text-black font-['Cairo'] border-t-[2.5px] border-black",
    photo: 'mx-4 mt-4 aspect-[4/3] w-[calc(100%-2rem)] rounded-2xl border-[2.5px] border-black object-cover shadow-[4px_4px_0_#000]',
    title: "font-['Lalezar'] text-[34px] leading-tight",
    price: 'inline-block rounded-lg border-[2.5px] border-black bg-[#ffd23f] px-2 text-headline font-black',
    group: "font-['Lalezar'] text-[22px]",
    option: (on) => cn('mb-2 rounded-xl border-[2.5px] border-black px-3', on ? 'bg-[#7ee0c3] shadow-[3px_3px_0_#000]' : 'bg-white'),
    mark: (on) => cn('size-5 rounded-md border-[2.5px] border-black', on ? 'bg-black text-white' : 'bg-white text-transparent'),
    foot: 'border-t-[2.5px] border-black bg-white',
    stepper: 'rounded-xl border-[2.5px] border-black bg-white',
    add: 'rounded-xl border-[2.5px] border-black bg-[#ff5fa2] text-black shadow-[4px_4px_0_#000] font-black',
    line: 'border-b-2 border-dashed border-black/30',
  },
}

/* ═════════════ 4. Soft: warm pastels, round shapes, gentle depth ═════════════ */

const TINTS = ['#fde4de', '#e0eee8', '#fff0dc', '#e3e8fb', '#f1e6f5', '#e8f1d9', '#fbe6ec', '#dff0f3', '#f5ecd9']
const soft: Style = {
  page: "bg-[#faf6f2] text-[#3a302a] font-['Tajawal']",
  Header: ({ mode, setMode }) => (
    <header className='px-5 pt-6'>
      <div className='flex items-center gap-3'>
        <img src={LOGO} className='size-12 rounded-full bg-white object-contain p-1.5 shadow-[0_6px_20px_-8px_rgb(0_0_0/0.25)]' />
        <div>
          <p className='text-note text-[#3a302a]/60'>صباح الخير</p>
          <p className='text-headline font-bold'>أهلاً بيك في كوف</p>
        </div>
      </div>
      <div className='mt-5 flex items-center gap-2 rounded-full bg-white p-1.5 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.2)]'>
        <Search className='ms-2 size-5 text-[#3a302a]/40' />
        <span className='flex-1 text-note text-[#3a302a]/40'>عايز تشرب إيه؟</span>
        {MODES.map(({ m, label }) => (
          <button key={m} onClick={() => setMode(m)} className={cn('rounded-full px-3 py-1.5 text-caption font-bold', mode === m ? 'bg-[#3a302a] text-white' : 'text-[#3a302a]/50')}>
            {label}
          </button>
        ))}
      </div>
    </header>
  ),
  Tabs: ({ active, jump }) => (
    <div className='no-bar flex gap-2 overflow-x-auto px-5 py-3'>
      {sections.map((s) => (
        <button key={s.type} onClick={() => jump(s.type)} className={cn('flex shrink-0 items-center gap-2 rounded-full py-1 ps-1 pe-4 text-note font-bold whitespace-nowrap transition-all', active === s.type ? 'bg-white shadow-[0_6px_20px_-8px_rgb(0_0_0/0.3)]' : 'text-[#3a302a]/50')}>
          <img src={s.items[0].photo!} className='size-8 rounded-full object-cover' />
          {s.name}
        </button>
      ))}
    </div>
  ),
  Section: ({ section, index, children }) => (
    <section data-sec={section.type} className='mx-3 mt-4 rounded-[32px] px-3 pt-5 pb-4' style={{ background: TINTS[index % TINTS.length] }}>
      <h2 className='mb-3 px-2 text-title font-bold'>{section.name}</h2>
      {children}
    </section>
  ),
  list: 'grid grid-cols-2 gap-3 pt-6',
  Tile: ({ item, count, open, add }) => (
    <button onClick={open} className='relative mt-6 rounded-[26px] bg-white/80 px-3 pt-16 pb-3 text-center shadow-[0_10px_30px_-15px_rgb(0_0_0/0.3)] backdrop-blur'>
      <img src={item.photo!} className='absolute -top-8 start-1/2 size-24 -translate-x-1/2 rounded-full object-cover shadow-[0_12px_24px_-10px_rgb(0_0_0/0.45)] rtl:translate-x-1/2' />
      <p className='line-clamp-2 min-h-10 text-note leading-tight font-bold'>{item.name}</p>
      <div className='mt-2 flex items-center justify-between'>
        <span className='text-note font-bold'>{egp(item.price)}</span>
        <span onClick={stop(add)} className={cn('grid size-8 place-items-center rounded-full text-note font-bold', count ? 'bg-[#3a302a] text-white' : 'bg-[#3a302a]/10')}>
          {count || <Plus className='size-4' strokeWidth={2.5} />}
        </span>
      </div>
    </button>
  ),
  // A floating dark pill of tabs, and beside it a round bubble that grows into the basket's total
  Dock: ({ count, total, open }) => (
    <div className='flex items-center gap-2 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'>
      <motion.nav layout className='grid flex-1 grid-cols-4 rounded-full bg-[#3a302a] p-1.5 shadow-[0_15px_40px_-12px_rgb(0_0_0/0.5)]'>
        {NAV.map(({ label, icon: I }, i) => (
          <span key={label} className={cn('flex items-center justify-center rounded-full py-2.5', i === 0 ? 'bg-white text-[#3a302a]' : 'text-white/60')}>
            <I className='size-[18px]' />
          </span>
        ))}
      </motion.nav>
      <motion.button
        layout
        onClick={open}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className='flex h-[52px] items-center gap-2 rounded-full bg-white p-1.5 shadow-[0_15px_40px_-12px_rgb(0_0_0/0.4)]'
      >
        <motion.span layout key={count} initial={{ scale: count ? 0.6 : 1 }} animate={{ scale: 1 }} className='grid size-10 place-items-center rounded-full bg-[#fde4de] text-note font-bold'>
          {count || <ShoppingBag className='size-[18px]' />}
        </motion.span>
        {count > 0 && (
          <motion.span layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className='pe-3 text-note font-bold whitespace-nowrap'>
            {egp(total)}
          </motion.span>
        )}
      </motion.button>
    </div>
  ),
  sheet: {
    content: "bg-[#faf6f2] text-[#3a302a] font-['Tajawal'] rounded-t-[36px]",
    photo: 'mx-auto mt-6 size-52 rounded-full object-cover shadow-[0_25px_50px_-20px_rgb(0_0_0/0.5)]',
    title: 'text-center text-title font-bold',
    price: 'text-center text-headline font-bold text-[#3a302a]/70',
    group: 'text-name font-bold',
    option: (on) => cn('mb-2 rounded-2xl px-4', on ? 'bg-white shadow-[0_6px_20px_-10px_rgb(0_0_0/0.3)]' : 'bg-[#3a302a]/5'),
    mark: (on) => cn('size-5 rounded-full', on ? 'bg-[#3a302a] text-white' : 'bg-white text-transparent'),
    foot: '',
    stepper: 'rounded-full bg-white shadow-sm',
    add: 'rounded-full bg-[#3a302a] text-white',
    line: '',
  },
}

/* ═════════════ 5. Editorial: a printed menu; big serif type, numbers, rules ═════════════ */

const editorial: Style = {
  page: "bg-[#f3efe6] text-[#161412] font-['Cairo']",
  Header: ({ mode, setMode }) => (
    <header className='px-5 pt-6'>
      <div className='flex items-baseline justify-between text-caption tracking-widest uppercase'>
        <span>المعادي</span>
        <span>{new Date().toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' })}</span>
      </div>
      <div className='my-3 border-y-[3px] border-double border-[#161412] py-4'>
        <img src={WORDMARK} className='mx-auto h-9' />
      </div>
      <div className='flex items-center justify-between text-note'>
        <span className="font-['Amiri'] text-[17px] italic">قائمة اليوم</span>
        <span className='flex gap-3'>
          {MODES.map(({ m, label }) => (
            <button key={m} onClick={() => setMode(m)} className={cn('font-semibold', mode === m ? 'underline decoration-2 underline-offset-4' : 'opacity-40')}>
              {label}
            </button>
          ))}
        </span>
      </div>
    </header>
  ),
  Tabs: ({ active, jump }) => (
    <div className='no-bar mt-4 flex gap-5 overflow-x-auto border-y border-[#161412] px-5'>
      {sections.map((s, i) => (
        <button key={s.type} onClick={() => jump(s.type)} className={cn('flex shrink-0 items-baseline gap-1.5 py-3 text-note whitespace-nowrap', active === s.type ? 'font-bold' : 'opacity-40')}>
          <span className='text-caption tabular-nums'>{String(i + 1).padStart(2, '0')}</span> {s.name}
        </button>
      ))}
    </div>
  ),
  Section: ({ section, index, children }) => (
    <section data-sec={section.type} className='px-5 pt-10'>
      <div className='mb-4 flex items-end gap-3 border-b border-[#161412] pb-3'>
        <span className="font-['Playfair_Display'] text-[64px] leading-[0.8] font-black text-transparent [-webkit-text-stroke:1.5px_#161412]">{String(index + 1).padStart(2, '0')}</span>
        <h2 className="font-['Amiri'] text-[34px] leading-none font-bold">{section.name}</h2>
      </div>
      {children}
    </section>
  ),
  list: '',
  Tile: ({ item, index, count, open, add }) =>
    index === 0 ? (
      <button onClick={open} className='mb-2 block w-full text-start'>
        <img src={item.photo!} className='aspect-[16/10] w-full object-cover grayscale-[15%]' />
        <div className='flex items-baseline justify-between pt-2 pb-3'>
          <p className="font-['Amiri'] text-[24px] font-bold">{item.name}</p>
          <p className='text-body font-bold tabular-nums'>{item.price}</p>
        </div>
        <p className="border-b border-[#161412]/20 pb-3 font-['Amiri'] text-[15px] italic opacity-60">اختيار الشيف لهذا القسم {count ? `· في سلتك ${count}` : ''}</p>
      </button>
    ) : (
      <button onClick={open} className='flex w-full items-center gap-3 border-b border-[#161412]/20 py-3 text-start'>
        <img src={item.photo!} className='size-12 object-cover' />
        <p className="font-['Amiri'] text-[19px] font-bold">{item.name}</p>
        <span className='h-px min-w-3 flex-1 translate-y-1 border-b border-dotted border-[#161412]/50' />
        <p className='text-note font-bold tabular-nums'>{item.price}</p>
        <span onClick={stop(add)} className={cn('grid size-7 shrink-0 place-items-center border border-[#161412] text-caption font-bold', count && 'bg-[#161412] text-[#f3efe6]')}>
          {count || <Plus className='size-3.5' />}
        </span>
      </button>
    ),
  // The page's foot: words for tabs over a rule, and the basket a black order slip standing on it
  Dock: ({ count, total, open }) => (
    <div className='relative bg-[#f3efe6]'>
      <AnimatePresence>
        {count > 0 && (
          <motion.button
            onClick={open}
            initial={{ y: 60 }}
            animate={{ y: 0 }}
            exit={{ y: 60 }}
            className='absolute end-5 bottom-full flex flex-col items-center bg-[#161412] px-4 pt-2 pb-3 text-[#f3efe6] [clip-path:polygon(0_0,100%_0,100%_100%,50%_86%,0_100%)]'
          >
            <span className='text-micro tracking-[0.3em]'>طلبك</span>
            <motion.span key={count} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-['Amiri'] text-[26px] leading-none font-bold">
              {count}
            </motion.span>
            <span className='text-micro tabular-nums'>{total}</span>
          </motion.button>
        )}
      </AnimatePresence>
      <nav className='flex gap-6 border-t-[3px] border-double border-[#161412] px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'>
        {NAV.map(({ label }, i) => (
          <span key={label} className={cn("font-['Amiri'] text-[17px]", i === 0 ? 'font-bold underline decoration-2 underline-offset-4' : 'opacity-40')}>
            {label}
          </span>
        ))}
      </nav>
    </div>
  ),
  sheet: {
    content: "bg-[#f3efe6] text-[#161412] font-['Cairo'] rounded-none",
    photo: 'aspect-[16/10] w-full object-cover',
    title: "font-['Amiri'] text-[34px] font-bold leading-tight",
    price: 'text-headline font-bold tabular-nums',
    group: 'border-b border-[#161412] pb-1 text-caption font-bold tracking-[0.3em]',
    option: () => 'border-b border-[#161412]/15',
    mark: (on, multi) => cn('size-4 border border-[#161412]', multi ? '' : 'rounded-full', on ? 'bg-[#161412] text-[#f3efe6]' : 'text-transparent'),
    foot: 'border-t border-[#161412]',
    stepper: 'border border-[#161412]',
    add: 'bg-[#161412] text-[#f3efe6]',
    line: 'border-b border-[#161412]/15',
  },
}

const STYLES: Record<string, Style> = { classic, noir, pop, soft, editorial }
const style = STYLES[new URLSearchParams(location.hash.slice(1)).get('theme') ?? 'classic'] ?? classic

/* ───────────── The one experience, drawn by the chosen style ───────────── */

function App() {
  const S = style
  const basket = useBasket()
  const [mode, setMode] = useState<Mode>('delivery')
  const [item, setItem] = useState<Item | null>(null)
  const [cart, setCart] = useState(false)
  const [sent, setSent] = useState(false)
  const { active, jump } = useActiveSection()
  // An item with nothing to choose goes straight in from its + ; one with choices opens
  const quick = (i: Item) => (i.groups.length ? setItem(i) : basket.add(i))
  const order = () => (setCart(false), basket.clear(), setSent(true), setTimeout(() => setSent(false), 2600))

  return (
    <div className={cn('min-h-svh', S.page)}>
      <S.Header mode={mode} setMode={setMode} />
      <div className={cn('sticky top-0 z-20', S.page)}>
        <S.Tabs active={active} jump={jump} />
      </div>
      <main className='pb-44'>
        {sections.map((s, n) => (
          <S.Section key={s.type} section={s} index={n}>
            <div className={S.list}>
              {s.items.map((i, k) => (
                <S.Tile key={i.id} item={i} index={k} count={basket.countOf(i.id)} open={() => setItem(i)} add={() => quick(i)} />
              ))}
            </div>
          </S.Section>
        ))}
      </main>
      <div className='fixed inset-x-0 bottom-0 z-30'>
        <S.Dock count={basket.count} total={basket.total} open={() => setCart(true)} />
      </div>
      <ItemSheet S={S} item={item} onClose={() => setItem(null)} onAdd={(i, picks, qty) => (basket.add(i, picks, qty), setItem(null))} />
      <CartSheet S={S} open={cart} basket={basket} mode={mode} onClose={() => setCart(false)} onOrder={order} />
      <AnimatePresence>
        {sent && (
          <motion.div initial={{ y: -80 }} animate={{ y: 0 }} exit={{ y: -80 }} className='fixed inset-x-4 top-4 z-[60] flex items-center gap-3 rounded-2xl bg-black p-4 text-white shadow-xl'>
            <Check className='size-5' /> <span className='text-body font-semibold'>طلبك اتبعت</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Stepper({ S, qty, onChange }: { S: Style; qty: number; onChange: (by: number) => void }) {
  return (
    <div className={cn('flex h-11 items-center', S.sheet.stepper)}>
      <button onClick={() => onChange(-1)} className='grid size-11 place-items-center'>
        <Minus className='size-4' />
      </button>
      <span className='w-6 text-center text-body font-bold'>{qty}</span>
      <button onClick={() => onChange(1)} className='grid size-11 place-items-center'>
        <Plus className='size-4' />
      </button>
    </div>
  )
}

function ItemSheet({ S, item, onClose, onAdd }: { S: Style; item: Item | null; onClose: () => void; onAdd: (i: Item, picks: string[], qty: number) => void }) {
  const [picks, setPicks] = useState<Record<string, string[]>>({})
  const [qty, setQty] = useState(1)
  useEffect(() => {
    if (!item) return
    setQty(1)
    setPicks(Object.fromEntries(item.groups.map((g) => [g.name, g.options.filter((o) => o.default).map((o) => o.name)])))
  }, [item])
  const chosen = useMemo(() => Object.values(picks).flat(), [picks])
  const toggle = (g: Group, o: Option) =>
    setPicks((p) => {
      const now = p[g.name] ?? []
      return { ...p, [g.name]: g.multi ? (now.includes(o.name) ? now.filter((x) => x !== o.name) : [...now, o.name]) : [o.name] }
    })
  return (
    <Sheet open={!!item} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className={cn('p-0', S.sheet.content)}>
        {item && (
          <div className='flex max-h-[88svh] flex-col'>
            <div className='overflow-y-auto pb-2'>
              <img src={item.photo!} className={S.sheet.photo} />
              <div className='space-y-1 px-5 pt-4'>
                <SheetTitle className={S.sheet.title}>{item.name}</SheetTitle>
                <p className={S.sheet.price}>{egp(item.price)}</p>
              </div>
              {item.groups.map((g) => (
                <div key={g.name} className='px-5 pt-5'>
                  <p className={cn('mb-2', S.sheet.group)}>{g.name}</p>
                  {g.options.map((o) => {
                    const on = !!picks[g.name]?.includes(o.name)
                    return (
                      <button key={o.name} onClick={() => toggle(g, o)} className={cn('flex w-full items-center gap-3 py-3 text-start', S.sheet.option(on))}>
                        <span className={cn('grid place-items-center', S.sheet.mark(on, g.multi))}>{on && <Check className='size-3' strokeWidth={4} />}</span>
                        <span className='flex-1 text-body'>{o.name}</span>
                        {o.add > 0 && <span className='text-note opacity-60'>+{egp(o.add)}</span>}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
            <div className={cn('flex items-center gap-3 p-4', S.sheet.foot)}>
              <Stepper S={S} qty={qty} onChange={(by) => setQty((q) => Math.max(1, q + by))} />
              <button onClick={() => onAdd(item, chosen, qty)} className={cn('flex h-12 flex-1 items-center justify-between px-5 text-body font-bold', S.sheet.add)}>
                <span>أضف للسلة</span>
                <span>{egp(priceWith(item, chosen) * qty)}</span>
              </button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

function CartSheet({ S, open, basket, mode, onClose, onOrder }: { S: Style; open: boolean; basket: Basket; mode: Mode; onClose: () => void; onOrder: () => void }) {
  const fee = mode === 'delivery' ? FEE : 0
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className={cn('px-5', S.sheet.content)}>
        <SheetTitle className={cn('pt-2', S.sheet.title)}>سلتك</SheetTitle>
        {basket.count === 0 ? (
          <p className='py-8 text-center text-body opacity-60'>السلة فاضية</p>
        ) : (
          <>
            <div className='mt-2 max-h-[45svh] overflow-y-auto'>
              {basket.lines.map((l) => (
                <div key={l.key} className={cn('flex items-center gap-3 py-3', S.sheet.line)}>
                  <img src={l.item.photo!} className='size-14 rounded-lg object-cover' />
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-body font-semibold'>{l.item.name}</p>
                    {l.picks.length > 0 && <p className='text-caption opacity-60'>{l.picks.join('، ')}</p>}
                    <p className='text-note font-bold'>{egp(l.unit * l.qty)}</p>
                  </div>
                  <Stepper S={S} qty={l.qty} onChange={(by) => basket.change(l.key, by)} />
                </div>
              ))}
            </div>
            <div className='mt-3 space-y-1 text-note'>
              <div className='flex justify-between opacity-70'>
                <span>{mode === 'delivery' ? 'التوصيل' : 'استلام من الفرع'}</span>
                <span>{fee ? egp(fee) : 'مجاناً'}</span>
              </div>
              <div className='flex justify-between text-body font-bold'>
                <span>الإجمالي</span>
                <span>{egp(basket.total + fee)}</span>
              </div>
            </div>
            <button onClick={onOrder} className={cn('mt-4 mb-2 flex h-12 w-full items-center justify-center text-body font-bold', S.sheet.add)}>
              اطلب الآن
            </button>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
