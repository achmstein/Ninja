// Theme ideas for the customer website, as Cove: five themes that differ in how the customer orders,
// not only in how the menu is laid out. Drawn with the app's own sheet, stylesheet, brand colour and
// motion over Cove's real menu; each is a whole flow up to the order being sent. Not part of the app;
// built to one HTML file by build.mjs. The theme comes in the frame's hash: #theme=reels|swipe|chat|dial|ticket
import { useEffect, useMemo, useRef, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type PanInfo } from 'motion/react'
import { Check, Minus, Plus, RotateCcw, Send, ShoppingBag, X } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { pillAction } from '@/components/ui/ninja-sheet'
import { applyBrandTheme } from '@/lib/brand-theme'
import { cn } from '@/lib/utils'
import menu from './cove-menu.json'
import './mock.css'

document.documentElement.dir = 'rtl'
document.documentElement.lang = 'ar'

type Theme = 'reels' | 'swipe' | 'chat' | 'dial' | 'ticket'
const theme = (new URLSearchParams(location.hash.slice(1)).get('theme') ?? 'reels') as Theme

applyBrandTheme({
  primaryColor: '#50000d',
  theme: { accent: null, surface: null, radius: null, fontLatin: null, fontArabic: null, dark: null, headerSize: 'sm', mode: 'light', style: 'ninja', slab: null },
} as never)
const LOGO = 'https://cove.ninjapp.net/api/tenant/images/logo?v=639265794642166399'
const WORDMARK = 'https://cove.ninjapp.net/api/tenant/images/wordmark-en?v=639265985370458857'
const WORDMARK_DARK = 'https://cove.ninjapp.net/api/tenant/images/wordmark-en-dark?v=639265794645478808'

type Option = { name: string; add: number; default: boolean }
type Group = { name: string; required: boolean; multi: boolean; options: Option[] }
type Item = { id: number; name: string; type: number; typeName: string; price: number; photo: string | null; order: number; groups: Group[] }
type Line = { key: string; item: Item; picks: string[]; unit: number; qty: number }

const items = (menu as Item[]).filter((i) => i.photo)
const sections = [...new Set(items.map((i) => i.type))]
  .sort((a, b) => a - b)
  .map((type) => ({ type, name: items.find((i) => i.type === type)!.typeName, items: items.filter((i) => i.type === type).sort((a, b) => a.order - b.order) }))
const egp = (n: number) => `${n} ج.م`
const FEE = 30
/** What an item costs with these choices */
const priceWith = (item: Item, picks: string[]) =>
  item.price + item.groups.flatMap((g) => g.options).filter((o) => picks.includes(o.name)).reduce((s, o) => s + o.add, 0)
const defaults = (item: Item) => item.groups.flatMap((g) => g.options.filter((o) => o.default).map((o) => o.name))

/** The basket, shared by every theme */
function useBasket() {
  const [lines, setLines] = useState<Line[]>([])
  const add = (item: Item, picks: string[] = defaults(item), qty = 1) =>
    setLines((ls) => {
      const key = `${item.id}:${picks.join('|')}`
      const found = ls.find((l) => l.key === key)
      return found ? ls.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l)) : [...ls, { key, item, picks, unit: priceWith(item, picks), qty }]
    })
  const change = (key: string, by: number) => setLines((ls) => ls.flatMap((l) => (l.key !== key ? [l] : l.qty + by > 0 ? [{ ...l, qty: l.qty + by }] : [])))
  const count = lines.reduce((s, l) => s + l.qty, 0)
  const total = lines.reduce((s, l) => s + l.unit * l.qty, 0)
  const countOf = (id: number) => lines.filter((l) => l.item.id === id).reduce((s, l) => s + l.qty, 0)
  return { lines, add, change, count, total, countOf, clear: () => setLines([]) }
}
type Basket = ReturnType<typeof useBasket>
type ThemeProps = { basket: Basket; showBasket: () => void; done: () => void }

function App() {
  const basket = useBasket()
  const [basketOpen, setBasketOpen] = useState(false)
  const [sent, setSent] = useState(false)
  const done = () => (setBasketOpen(false), basket.clear(), setSent(true), setTimeout(() => setSent(false), 2600))
  const props: ThemeProps = { basket, showBasket: () => setBasketOpen(true), done }
  const Screen = { reels: Reels, swipe: Swipe, chat: Chat, dial: Dial, ticket: Ticket }[theme] ?? Reels
  return (
    <>
      <Screen {...props} />
      <BasketSheet open={basketOpen} basket={basket} onClose={() => setBasketOpen(false)} onOrder={done} />
      <AnimatePresence>
        {sent && (
          <motion.div
            initial={{ y: -80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -80, opacity: 0 }}
            className='bg-foreground text-background fixed inset-x-4 top-4 z-[60] flex items-center gap-3 rounded-2xl p-4 shadow-xl'
          >
            <Check className='size-5' /> <span className='text-body font-semibold'>طلبك اتبعت</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

/* ═════════════ 1. Reels: the menu as a full-screen feed, swiped up, double-tap to add ═════════════ */

function Reels({ basket, showBasket }: ThemeProps) {
  const feed = sections.flatMap((s) => s.items)
  const [at, setAt] = useState(0)
  const [burst, setBurst] = useState<number | null>(null)
  const [picks, setPicks] = useState<Record<number, string[]>>({})
  const scroller = useRef<HTMLDivElement>(null)
  const current = feed[at]

  useEffect(() => {
    const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAt(Number((e.target as HTMLElement).dataset.i))), { threshold: 0.6 })
    scroller.current?.querySelectorAll('[data-i]').forEach((el) => seen.observe(el))
    return () => seen.disconnect()
  }, [])
  const go = (type: number) => {
    const i = feed.findIndex((f) => f.type === type)
    scroller.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ behavior: 'smooth' })
  }
  const add = (item: Item) => {
    basket.add(item, picks[item.id] ?? defaults(item))
    setBurst(item.id)
    setTimeout(() => setBurst(null), 700)
  }
  const lastTap = useRef(0)

  return (
    <div className='relative h-svh bg-black text-white'>
      <div ref={scroller} className='no-bar h-svh snap-y snap-mandatory overflow-y-scroll'>
        {feed.map((item, i) => {
          const chosen = picks[item.id] ?? defaults(item)
          return (
            <section
              key={item.id}
              data-i={i}
              className='relative h-svh snap-start overflow-hidden'
              onClick={() => {
                const now = Date.now()
                if (now - lastTap.current < 300) add(item)
                lastTap.current = now
              }}
            >
              <motion.img
                src={item.photo!}
                className='absolute inset-0 size-full object-cover'
                initial={{ scale: 1.15 }}
                whileInView={{ scale: 1 }}
                transition={{ duration: 1.2, ease: 'easeOut' }}
              />
              <div className='absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40' />
              <AnimatePresence>
                {burst === item.id && (
                  <motion.div
                    initial={{ scale: 0.3, opacity: 0 }}
                    animate={{ scale: 1.2, opacity: 1 }}
                    exit={{ scale: 1.8, opacity: 0 }}
                    className='bg-primary absolute inset-0 m-auto grid size-28 place-items-center rounded-full shadow-2xl'
                  >
                    <Plus className='size-14' strokeWidth={3} />
                  </motion.div>
                )}
              </AnimatePresence>
              <div className='absolute inset-x-5 bottom-10 flex items-end gap-4'>
                <div className='min-w-0 flex-1'>
                  <p className='text-note font-semibold opacity-80'>{item.typeName}</p>
                  <h2 className='heading text-display leading-tight font-bold'>{item.name}</h2>
                  <p className='text-headline mt-1 font-bold'>{egp(priceWith(item, chosen))}</p>
                  {item.groups.slice(0, 1).map((g) => (
                    <div key={g.name} className='mt-3 flex flex-wrap gap-2'>
                      {g.options.map((o) => (
                        <button
                          key={o.name}
                          onClick={(e) => (e.stopPropagation(), setPicks((p) => ({ ...p, [item.id]: [o.name] })))}
                          className={cn('rounded-full border px-3.5 py-1.5 text-note font-semibold backdrop-blur', chosen.includes(o.name) ? 'border-white bg-white text-black' : 'border-white/40 bg-white/10')}
                        >
                          {o.name}
                        </button>
                      ))}
                    </div>
                  ))}
                  <p className='text-caption mt-3 opacity-60'>اضغط مرتين على الصورة للإضافة</p>
                </div>
                <div className='flex flex-col items-center gap-1'>
                  <button onClick={(e) => (e.stopPropagation(), add(item))} className='bg-primary grid size-16 place-items-center rounded-full shadow-xl active:scale-90'>
                    <Plus className='size-7' strokeWidth={3} />
                  </button>
                  <span className='text-caption font-semibold'>{basket.countOf(item.id) || 'أضف'}</span>
                </div>
              </div>
            </section>
          )
        })}
      </div>
      {/* The sections as rings over the feed, the one being watched lit */}
      <div className='pointer-events-none absolute inset-x-0 top-0 pt-4'>
        <div className='flex items-center justify-between px-4'>
          <img src={WORDMARK_DARK} className='h-5' />
          <button onClick={showBasket} className='pointer-events-auto flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur'>
            <ShoppingBag className='size-4' />
            <span className='text-note font-bold'>{basket.count ? `${basket.count} · ${egp(basket.total)}` : 'السلة'}</span>
          </button>
        </div>
        <div className='no-bar pointer-events-auto mt-3 flex gap-3 overflow-x-auto px-4'>
          {sections.map((s) => (
            <button key={s.type} onClick={() => go(s.type)} className='flex w-16 shrink-0 flex-col items-center gap-1'>
              <span className={cn('rounded-full p-[2px]', current?.type === s.type ? 'bg-gradient-to-tr from-amber-400 to-rose-500' : 'bg-white/30')}>
                <img src={s.items[0].photo!} className='size-14 rounded-full border-2 border-black object-cover' />
              </span>
              <span className='w-full truncate text-center text-caption font-semibold'>{s.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ═════════════ 2. Swipe: one item at a time, right to add, left to pass ═════════════ */

function Swipe({ basket, showBasket }: ThemeProps) {
  const [type, setType] = useState(sections[0].type)
  const [pos, setPos] = useState<Record<number, number>>({})
  const [gone, setGone] = useState<{ item: Item; dir: number }[]>([])
  const deck = sections.find((s) => s.type === type)!.items
  const i = pos[type] ?? 0
  const left = deck.slice(i, i + 3)
  const next = sections[(sections.findIndex((s) => s.type === type) + 1) % sections.length]

  const decide = (dir: number) => {
    const item = deck[i]
    if (!item) return
    if (dir > 0) basket.add(item)
    setGone((g) => [...g, { item, dir }])
    setPos((p) => ({ ...p, [type]: i + 1 }))
  }
  const undo = () => {
    const last = gone.at(-1)
    if (!last || last.item.type !== type) return
    if (last.dir > 0) basket.change(`${last.item.id}:${defaults(last.item).join('|')}`, -1)
    setGone((g) => g.slice(0, -1))
    setPos((p) => ({ ...p, [type]: i - 1 }))
  }

  return (
    <div className='bg-muted/50 flex h-svh flex-col'>
      <header className='flex items-center justify-between px-5 pt-5'>
        <img src={WORDMARK} className='h-6' />
        <button onClick={showBasket} className='bg-primary text-primary-foreground relative grid size-11 place-items-center rounded-full'>
          <ShoppingBag className='size-5' />
          {basket.count > 0 && <span className='bg-background text-primary absolute -top-1 -start-1 grid size-5 place-items-center rounded-full text-caption font-bold shadow'>{basket.count}</span>}
        </button>
      </header>
      <div className='no-bar mt-4 flex gap-2 overflow-x-auto px-5'>
        {sections.map((s) => (
          <button key={s.type} onClick={() => setType(s.type)} className={cn('shrink-0 rounded-full px-4 py-2 text-note font-semibold whitespace-nowrap', type === s.type ? 'bg-foreground text-background' : 'bg-background')}>
            {s.name}
          </button>
        ))}
      </div>
      <div className='relative mx-5 mt-5 flex-1'>
        <AnimatePresence>
          {left.length === 0 && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className='absolute inset-0 grid place-items-center text-center'>
              <div>
                <p className='heading text-title font-bold'>خلصت {sections.find((s) => s.type === type)!.name}</p>
                <button onClick={() => setType(next.type)} className={cn(pillAction, 'mt-4 px-6')}>
                  جرّب {next.name}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence custom={gone.at(-1)?.dir ?? 0}>
          {left
            .map((item, n) => <Card key={`${type}-${item.id}`} item={item} depth={n} onDecide={decide} />)
            .reverse()}
        </AnimatePresence>
      </div>
      <div className='flex items-center justify-center gap-5 py-6'>
        <button onClick={() => decide(-1)} className='bg-background grid size-16 place-items-center rounded-full text-rose-600 shadow-lg active:scale-90'>
          <X className='size-7' strokeWidth={3} />
        </button>
        <button onClick={undo} className='bg-background text-muted-foreground grid size-12 place-items-center rounded-full shadow active:scale-90'>
          <RotateCcw className='size-5' />
        </button>
        <button onClick={() => decide(1)} className='bg-primary text-primary-foreground grid size-16 place-items-center rounded-full shadow-lg active:scale-90'>
          <Plus className='size-7' strokeWidth={3} />
        </button>
      </div>
    </div>
  )
}

/** One card of the deck; the top one is dragged, and leaves the way it was thrown */
function Card({ item, depth, onDecide }: { item: Item; depth: number; onDecide: (dir: number) => void }) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-14, 14])
  const yes = useTransform(x, [20, 120], [0, 1])
  const no = useTransform(x, [-120, -20], [1, 0])
  const top = depth === 0
  const end = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 110 || Math.abs(info.velocity.x) > 600) onDecide(info.offset.x > 0 ? 1 : -1)
  }
  return (
    <motion.div
      className='absolute inset-0 overflow-hidden rounded-[2rem] bg-black shadow-2xl'
      style={{ x: top ? x : 0, rotate: top ? rotate : 0, zIndex: 10 - depth }}
      initial={{ scale: 0.9, y: 30, opacity: 0 }}
      animate={{ scale: 1 - depth * 0.05, y: depth * 16, opacity: 1 }}
      exit={{ x: x.get() >= 0 ? 500 : -500, rotate: x.get() >= 0 ? 25 : -25, opacity: 0, transition: { duration: 0.35 } }}
      drag={top ? 'x' : false}
      dragSnapToOrigin
      onDragEnd={end}
    >
      <img src={item.photo!} draggable={false} className='size-full object-cover' />
      <div className='absolute inset-0 bg-gradient-to-t from-black/80 to-transparent' />
      <motion.span style={{ opacity: yes }} className='absolute top-8 start-6 -rotate-12 rounded-xl border-4 border-emerald-400 px-3 py-1 text-title font-black text-emerald-400'>
        أضف
      </motion.span>
      <motion.span style={{ opacity: no }} className='absolute top-8 end-6 rotate-12 rounded-xl border-4 border-rose-400 px-3 py-1 text-title font-black text-rose-400'>
        بعدين
      </motion.span>
      <div className='absolute inset-x-6 bottom-6 text-white'>
        <h2 className='heading text-display font-bold'>{item.name}</h2>
        <p className='text-headline font-bold opacity-90'>{egp(item.price)}</p>
        {item.groups.length > 0 && <p className='text-note mt-1 opacity-70'>{item.groups[0].options.map((o) => o.name).join(' · ')}</p>}
      </div>
    </motion.div>
  )
}

/* ═════════════ 3. Chat: ordering as a conversation with the café ═════════════ */

type Msg =
  | { id: number; from: 'bot' | 'me'; text: string }
  | { id: number; from: 'bot'; items: Item[] }
  | { id: number; from: 'bot'; summary: true }
type Choice = { label: string; run: () => void }

function Chat({ basket, done }: ThemeProps) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [choices, setChoices] = useState<Choice[]>([])
  const [typing, setTyping] = useState(false)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const n = useRef(0)
  const basketRef = useRef(basket)
  basketRef.current = basket

  useEffect(() => end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), [msgs, typing, choices])
  const me = (t: string) => setMsgs((m) => [...m, { id: n.current++, from: 'me', text: t }])
  /** The café answers after a beat, as someone typing would */
  const bot = (parts: Omit<Msg, 'id' | 'from'>[], then: Choice[] = []) => {
    setChoices([])
    setTyping(true)
    setTimeout(() => {
      setTyping(false)
      setMsgs((m) => [...m, ...parts.map((p) => ({ ...p, id: n.current++, from: 'bot' }) as Msg)])
      setChoices(then)
    }, 750)
  }
  const sectionsChoices = (): Choice[] => sections.map((s) => ({ label: s.name, run: () => (me(s.name), bot([{ text: `ده ${s.name} عندنا، اختار:` }, { items: s.items }])) }))
  const more = () => [...sectionsChoices().slice(0, 4), { label: 'كده تمام', run: finish }]
  const finish = () => {
    me('كده تمام')
    if (!basketRef.current.count) return bot([{ text: 'لسه ما اخترتش حاجة. تحب تبدأ بإيه؟' }], sectionsChoices())
    bot([{ text: 'ده طلبك:' }, { summary: true }])
  }
  const pick = (item: Item) => {
    me(item.name)
    const g = item.groups[0]
    if (g)
      return bot(
        [{ text: `${g.name} إيه؟` }],
        g.options.map((o) => ({
          label: o.add ? `${o.name} (+${o.add})` : o.name,
          run: () => (me(o.name), basket.add(item, [o.name]), bot([{ text: `تمام، ضفت ${item.name} ${o.name}. حاجة تانية؟` }], more())),
        }))
      )
    basket.add(item)
    bot([{ text: `تمام، ضفت ${item.name}. حاجة تانية؟` }], more())
  }
  const say = () => {
    const t = text.trim()
    if (!t) return
    setText('')
    me(t)
    const found = items.filter((i) => i.name.includes(t) || i.typeName.includes(t)).slice(0, 8)
    bot(found.length ? [{ text: 'لقيت دول:' }, { items: found }] : [{ text: 'مش لاقي ده في المنيو. اختار من هنا:' }], found.length ? [] : sectionsChoices())
  }
  useEffect(() => bot([{ text: 'أهلاً بيك في كوف! تحب تشرب ولا تاكل إيه النهارده؟' }], sectionsChoices()), []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className='bg-muted/40 flex h-svh flex-col'>
      <header className='bg-background flex items-center gap-3 border-b px-4 py-3'>
        <img src={LOGO} className='size-11 rounded-full border object-contain p-1' />
        <div className='flex-1'>
          <p className='text-body font-bold'>كوف</p>
          <p className='text-caption text-emerald-600'>{typing ? 'بيكتب…' : 'متاح الآن'}</p>
        </div>
        {basket.count > 0 && <span className='bg-primary text-primary-foreground rounded-full px-3 py-1 text-note font-bold'>{egp(basket.total)}</span>}
      </header>
      <div className='no-bar flex-1 space-y-2 overflow-y-auto px-3 py-4'>
        {msgs.map((m) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn('flex', m.from === 'me' ? 'justify-start' : 'justify-end')}>
            {'items' in m ? (
              <div className='no-bar -mx-3 flex w-[calc(100%+1.5rem)] gap-2 overflow-x-auto px-3'>
                {m.items.map((i) => (
                  <button key={i.id} onClick={() => pick(i)} className='bg-background w-36 shrink-0 overflow-hidden rounded-2xl text-start shadow-sm'>
                    <img src={i.photo!} className='aspect-square w-full object-cover' />
                    <div className='p-2.5'>
                      <p className='truncate text-note font-semibold'>{i.name}</p>
                      <p className='text-primary text-caption font-bold'>{egp(i.price)}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : 'summary' in m ? (
              <div className='bg-background w-[85%] rounded-3xl rounded-se-md p-4 shadow-sm'>
                {basket.lines.map((l) => (
                  <div key={l.key} className='flex justify-between py-1 text-note'>
                    <span>
                      {l.qty}× {l.item.name} {l.picks.join(' ')}
                    </span>
                    <span className='font-semibold'>{egp(l.unit * l.qty)}</span>
                  </div>
                ))}
                <div className='text-muted-foreground mt-2 flex justify-between border-t pt-2 text-note'>
                  <span>التوصيل</span>
                  <span>{egp(FEE)}</span>
                </div>
                <div className='flex justify-between text-body font-bold'>
                  <span>الإجمالي</span>
                  <span>{egp(basket.total + FEE)}</span>
                </div>
                <button onClick={() => (me('أكّد الطلب'), done(), bot([{ text: 'وصلنا طلبك! هيكون جاهز خلال ربع ساعة. شكراً ليك.' }], [{ label: 'طلب جديد', run: () => (me('طلب جديد'), bot([{ text: 'أكيد! تحب إيه؟' }], sectionsChoices())) }]))} className={cn(pillAction, 'mt-3')}>
                  أكّد الطلب
                </button>
              </div>
            ) : (
              <p className={cn('max-w-[80%] rounded-3xl px-4 py-2.5 text-body', m.from === 'me' ? 'bg-primary text-primary-foreground rounded-ss-md' : 'bg-background rounded-se-md shadow-sm')}>{m.text}</p>
            )}
          </motion.div>
        ))}
        {typing && (
          <div className='flex justify-end'>
            <span className='bg-background flex gap-1 rounded-3xl px-4 py-3.5 shadow-sm'>
              {[0, 1, 2].map((d) => (
                <motion.span key={d} className='bg-muted-foreground size-2 rounded-full' animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: d * 0.15 }} />
              ))}
            </span>
          </div>
        )}
        <AnimatePresence>
          {choices.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className='flex flex-wrap gap-2 pt-2'>
              {choices.map((c) => (
                <button key={c.label} onClick={c.run} className='border-primary text-primary bg-background rounded-full border px-3.5 py-1.5 text-note font-semibold'>
                  {c.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={end} />
      </div>
      <form onSubmit={(e) => (e.preventDefault(), say())} className='bg-background flex items-center gap-2 border-t p-3'>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder='اكتب اللي نفسك فيه… مثلاً لاتيه' className='bg-muted h-12 flex-1 rounded-full px-4 text-body outline-none' />
        <button className='bg-primary text-primary-foreground grid size-12 place-items-center rounded-full'>
          <Send className='size-5 rotate-180' />
        </button>
      </form>
    </div>
  )
}

/* ═════════════ 4. Dial: turn a wheel of photos, the one at the top is chosen ═════════════ */

function Dial({ basket, showBasket }: ThemeProps) {
  const [type, setType] = useState(sections[0].type)
  const ring = sections.find((s) => s.type === type)!.items
  const step = 360 / Math.max(ring.length, 8)
  const [rot, setRot] = useState(0)
  const start = useRef(0)
  const chosen = ring[((Math.round(-rot / step) % ring.length) + ring.length) % ring.length]
  const [size, setSize] = useState<string[]>([])
  useEffect(() => setSize(defaults(chosen)), [chosen])
  useEffect(() => setRot(0), [type])
  const settle = (to: number) => animate(rot, to, { type: 'spring', stiffness: 220, damping: 26, onUpdate: setRot })
  const R = 230

  return (
    <div className='relative flex h-svh flex-col overflow-hidden bg-[radial-gradient(circle_at_50%_30%,var(--muted),var(--background))]'>
      <header className='flex items-center justify-between px-5 pt-5'>
        <img src={WORDMARK} className='h-6' />
        <button onClick={showBasket} className='bg-background flex items-center gap-2 rounded-full px-3 py-2 shadow'>
          <ShoppingBag className='size-4' />
          <span className='text-note font-bold'>{basket.count}</span>
        </button>
      </header>
      <div className='no-bar mt-3 flex gap-4 overflow-x-auto px-5'>
        {sections.map((s) => (
          <button key={s.type} onClick={() => setType(s.type)} className={cn('shrink-0 pb-1 text-body font-semibold whitespace-nowrap', type === s.type ? 'border-primary border-b-2' : 'text-muted-foreground')}>
            {s.name}
          </button>
        ))}
      </div>
      {/* The chosen one, big */}
      <div className='flex flex-col items-center px-6 pt-6 text-center'>
        <AnimatePresence mode='popLayout'>
          <motion.img
            key={chosen.id}
            src={chosen.photo!}
            initial={{ scale: 0.6, opacity: 0, rotate: -30 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.6, opacity: 0, rotate: 30 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className='size-56 rounded-full object-cover shadow-[0_30px_60px_-20px_rgb(0_0_0/0.5)]'
          />
        </AnimatePresence>
        <h2 className='heading text-title mt-5 font-bold'>{chosen.name}</h2>
        <p className='text-primary text-headline font-bold'>{egp(priceWith(chosen, size))}</p>
        {chosen.groups.slice(0, 1).map((g) => (
          <div key={g.name} className='bg-muted mt-3 flex rounded-full p-1'>
            {g.options.map((o) => (
              <button key={o.name} onClick={() => setSize([o.name])} className={cn('rounded-full px-4 py-1.5 text-note font-semibold', size.includes(o.name) ? 'bg-background shadow' : 'text-muted-foreground')}>
                {o.name}
              </button>
            ))}
          </div>
        ))}
        <button onClick={() => basket.add(chosen, size)} className={cn(pillAction, 'mt-4 w-auto px-8')}>
          <Plus className='size-5' /> أضف {basket.countOf(chosen.id) ? `(${basket.countOf(chosen.id)})` : ''}
        </button>
      </div>
      {/* The wheel: drag sideways to turn it */}
      <motion.div
        className='absolute start-1/2 -bottom-[300px] size-[600px] -translate-x-1/2 touch-none rtl:translate-x-1/2'
        onPanStart={() => (start.current = rot)}
        onPan={(_, info) => setRot(start.current + info.offset.x * 0.35)}
        onPanEnd={() => settle(Math.round(rot / step) * step)}
      >
        <div className='border-border/60 absolute inset-[70px] rounded-full border-2 border-dashed' />
        {ring.map((item, i) => {
          const a = ((i * step + rot) * Math.PI) / 180
          const on = item.id === chosen.id
          return (
            <button
              key={item.id}
              onClick={() => settle(-i * step + Math.round((rot + i * step) / 360) * 360)}
              className='absolute top-1/2 left-1/2'
              style={{ transform: `translate(-50%, -50%) translate(${R * Math.sin(a)}px, ${-R * Math.cos(a)}px)` }}
            >
              <img src={item.photo!} draggable={false} className={cn('rounded-full object-cover shadow-lg transition-all', on ? 'ring-primary size-20 ring-4' : 'size-14 opacity-70')} />
            </button>
          )
        })}
      </motion.div>
      <p className='text-muted-foreground pointer-events-none absolute inset-x-0 bottom-3 text-center text-caption'>لف العجلة يمين وشمال</p>
    </div>
  )
}

/* ═════════════ 5. Ticket: the menu as a paper bill, the order printed as you go ═════════════ */

function Ticket({ basket, done }: ThemeProps) {
  const [tearing, setTearing] = useState(false)
  const order = () => {
    setTearing(true)
    setTimeout(() => (setTearing(false), done()), 700)
  }
  const now = useMemo(() => new Date().toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }), [])
  return (
    <div className='min-h-svh bg-[#2b2522] pb-64 font-mono'>
      <div className='relative mx-3 bg-[#fbf8f1] px-5 pt-6 pb-8 text-[#2b2522] shadow-2xl [mask:radial-gradient(circle_6px_at_50%_100%,#0000_98%,#000)_50%_100%/16px_100%_repeat-x]'>
        <img src={LOGO} className='mx-auto size-16 object-contain' />
        <p className='mt-2 text-center text-headline font-bold tracking-widest'>كوف</p>
        <p className='text-center text-caption opacity-60'>{now}</p>
        <p className='my-3 overflow-hidden text-caption whitespace-nowrap opacity-40'>{'- '.repeat(80)}</p>
        {sections.map((s) => (
          <div key={s.type} className='mb-5'>
            <p className='mb-1 text-center text-note font-bold tracking-widest'>** {s.name} **</p>
            {s.items.map((i) => {
              const n = basket.countOf(i.id)
              return (
                <button key={i.id} onClick={() => basket.add(i)} className='flex w-full items-baseline gap-2 py-1.5 text-start text-note active:bg-black/5'>
                  <span className={cn('w-6 shrink-0 font-bold', n ? 'text-primary' : 'opacity-0')}>{n || 0}×</span>
                  <span className='shrink-0'>{i.name}</span>
                  <span className='min-w-4 flex-1 overflow-hidden whitespace-nowrap opacity-30'>{'.'.repeat(80)}</span>
                  <span className='shrink-0 tabular-nums'>{i.price}</span>
                </button>
              )
            })}
          </div>
        ))}
        <p className='text-center text-caption opacity-50'>اضغط على أي سطر عشان تضيفه</p>
      </div>
      {/* The printer: what is ordered comes out of it, line by line */}
      <div className='fixed inset-x-0 bottom-0 z-30'>
        <AnimatePresence>
          {basket.count > 0 && (
            <motion.div
              initial={{ y: '100%' }}
              animate={tearing ? { y: -900, rotate: -8, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 200, damping: 24 }}
              className='mx-8 max-h-56 overflow-y-auto bg-[#fbf8f1] px-4 pt-3 pb-4 text-[#2b2522] shadow-[0_-10px_30px_rgb(0_0_0/0.3)] [mask:radial-gradient(circle_5px_at_50%_0,#0000_98%,#000)_50%_0/14px_100%_repeat-x]'
            >
              <p className='mb-1 text-center text-caption font-bold tracking-widest'>طلبك</p>
              <AnimatePresence initial={false}>
                {basket.lines.map((l) => (
                  <motion.div key={l.key} layout initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className='flex items-center gap-2 py-0.5 text-note'>
                    <button onClick={() => basket.change(l.key, -1)} className='grid size-5 place-items-center rounded border border-current opacity-50'>
                      <Minus className='size-3' />
                    </button>
                    <span className='flex-1'>
                      {l.qty}× {l.item.name}
                    </span>
                    <span className='tabular-nums'>{l.unit * l.qty}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
              <div className='mt-2 flex justify-between border-t border-dashed border-current pt-2 text-body font-bold'>
                <span>الإجمالي + توصيل</span>
                <span className='tabular-nums'>{egp(basket.total + FEE)}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className='flex items-center gap-3 bg-[#1a1614] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]'>
          <div className='h-2 flex-1 rounded-full bg-black shadow-[inset_0_2px_4px_rgb(0_0_0/0.8)]' />
          <button disabled={!basket.count} onClick={order} className={cn(pillAction, 'w-auto px-6')}>
            اطبع الطلب
          </button>
        </div>
      </div>
    </div>
  )
}

/* ═════════════ Shared: the basket ═════════════ */

function Stepper({ qty, onChange }: { qty: number; onChange: (by: number) => void }) {
  return (
    <div className='bg-muted flex h-9 items-center rounded-full'>
      <button onClick={() => onChange(-1)} className='grid size-9 place-items-center'>
        <Minus className='size-4' />
      </button>
      <span className='w-6 text-center text-body font-bold'>{qty}</span>
      <button onClick={() => onChange(1)} className='grid size-9 place-items-center'>
        <Plus className='size-4' />
      </button>
    </div>
  )
}

function BasketSheet({ open, basket, onClose, onOrder }: { open: boolean; basket: Basket; onClose: () => void; onOrder: () => void }) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent>
        <SheetTitle className='heading text-headline mb-2 font-bold'>سلتك</SheetTitle>
        {basket.count === 0 ? (
          <p className='text-muted-foreground py-6 text-center text-body'>السلة فاضية</p>
        ) : (
          <>
            <div className='max-h-[50svh] overflow-y-auto'>
              {basket.lines.map((l) => (
                <div key={l.key} className='flex items-center gap-3 border-b py-3 last:border-0'>
                  <img src={l.item.photo!} className='size-14 rounded-xl object-cover' />
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-body font-semibold'>{l.item.name}</p>
                    {l.picks.length > 0 && <p className='text-muted-foreground text-caption'>{l.picks.join('، ')}</p>}
                    <p className='text-note font-bold'>{egp(l.unit * l.qty)}</p>
                  </div>
                  <Stepper qty={l.qty} onChange={(by) => basket.change(l.key, by)} />
                </div>
              ))}
            </div>
            <div className='mt-3 flex justify-between border-t pt-3 text-body font-bold'>
              <span>الإجمالي مع التوصيل</span>
              <span>{egp(basket.total + FEE)}</span>
            </div>
            <button onClick={onOrder} className={cn(pillAction, 'mt-4')}>
              اطلب الآن
            </button>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
