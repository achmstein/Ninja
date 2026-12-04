// A mock-up of a livelier dock icon, on the dock's own slab, type and odometer, as Zinger. Three
// directions side by side, stepped through an order's statuses; then the same icon elsewhere (a toast,
// a tab), since it is meant for every status the app shows. Not part of the app.
import { useEffect, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { BellRing, Bike, Check, ChefHat, ChevronUp, CreditCard, House, Send, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { applyBrandTheme } from '@/lib/brand-theme'
import { cn } from '@/lib/utils'
import { Odometer } from '@/components/ninja/odometer'
import { LiveIcon, type LiveFlavour, type LiveStatus } from './live-icon'
import './mock.css'

document.documentElement.dir = 'rtl'
document.documentElement.lang = 'ar'

applyBrandTheme({
  primaryColor: '#ded500',
  theme: { accent: null, surface: null, radius: null, fontLatin: null, fontArabic: null, dark: null, headerSize: 'sm', mode: 'light', style: 'ninja', slab: null },
} as never)

type Stage = LiveStatus & { label: string; minutes?: number; end: string; endFilled?: boolean }

const STAGES: Stage[] = [
  { key: 'sent', icon: Send, tone: 'quiet', act: 'fly', waiting: true, label: 'اتبعت', end: 'حسابك' },
  { key: 'confirmed', icon: Check, tone: 'good', act: 'draw', progress: 0.25, label: 'اتأكد', minutes: 25, end: 'حسابك' },
  { key: 'preparing', icon: ChefHat, tone: 'news', act: 'steam', progress: 0.5, label: 'بيتجهز', minutes: 15, end: 'حسابك' },
  { key: 'onTheWay', icon: Bike, tone: 'news', act: 'ride', progress: 0.78, label: 'في الطريق', minutes: 6, end: 'اتصل', endFilled: true },
  { key: 'delivered', icon: House, tone: 'good', act: 'pop', progress: 1, label: 'وصل', end: 'ادفع', endFilled: true },
  { key: 'waiter', icon: BellRing, tone: 'wait', act: 'ring', label: 'الويتر جاي', end: 'حسابك' },
  { key: 'pay', icon: CreditCard, tone: 'wait', act: 'breathe', label: 'مستني الدفع', end: 'ادفع دلوقتي', endFilled: true },
  { key: 'cancelled', icon: X, tone: 'bad', act: 'shake', label: 'اتلغى', end: 'حسابك' },
]
const JOURNEY = STAGES.slice(0, 5)

const DIRECTIONS: Array<{ flavour: LiveFlavour; name: string; says: string }> = [
  { flavour: 'calm', name: 'أ · هادي', says: 'A ring washes out when the status changes; a ring round the icon fills as the order gets closer.' },
  { flavour: 'lively', name: 'ب · حي', says: 'Each status acts: the plane flies off, the tick draws, steam rises, the bike rides, the bell rings. Good news throws sparks.' },
  { flavour: 'full', name: 'ج · الاتنين (مقترح)', says: 'Lively, plus the journey ring and the wash. My pick: it says what changed and how far along it is.' },
]

function DockRow({ stage, flavour }: { stage: Stage; flavour: LiveFlavour }) {
  const headline = `${stage.label}${stage.minutes ? ` · حوالي ${stage.minutes} د` : ''}`
  return (
    <div className='slab relative flex h-[72px] items-center gap-3 rounded-[1.75rem] ps-4 pe-3 shadow-(--slab-shadow)'>
      <span aria-hidden className='bg-background/30 absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full' />
      <LiveIcon status={stage} flavour={flavour} />
      <span className='flex min-w-0 flex-1 flex-col'>
        <AnimatePresence mode='popLayout' initial={false}>
          <motion.span
            key={headline}
            className='text-name truncate font-bold'
            initial={{ opacity: 0, filter: 'blur(4px)', scale: 0.92 }}
            animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
            exit={{ opacity: 0, filter: 'blur(4px)', scale: 0.92 }}
          >
            {headline}
          </motion.span>
        </AnimatePresence>
        <span className='text-caption flex items-center gap-1 opacity-70'>
          <span className='truncate'>{stage.key === 'onTheWay' ? 'محمد' : 'توصيل'}</span>
          <span aria-hidden>·</span>
          <Odometer value='310 ج.م' />
        </span>
      </span>
      <span
        className={cn(
          'text-note flex h-10 shrink-0 items-center gap-1 rounded-full ps-4 pe-3 font-semibold',
          stage.endFilled ? 'bg-background text-foreground pe-4' : 'bg-background/12'
        )}
      >
        {stage.end}
        {!stage.endFilled && <ChevronUp className='size-4' />}
      </span>
    </div>
  )
}

function App() {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [toast, setToast] = useState(false)
  const stage = STAGES[index]

  // Playing walks the order's journey, a status every three seconds
  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % JOURNEY.length), 3000)
    return () => window.clearInterval(id)
  }, [playing])
  // Each new status drops in as a toast for a moment, with the same icon
  useEffect(() => {
    setToast(true)
    const id = window.setTimeout(() => setToast(false), 2200)
    return () => window.clearTimeout(id)
  }, [index])

  const chip = 'rounded-full px-3 py-1.5 text-[12px] font-semibold'
  return (
    <div className='bg-background text-foreground min-h-svh px-4 pt-16 pb-10'>
      {/* A status as a toast from the top: the same icon, smaller */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={stage.key}
            className='slab fixed inset-x-3 top-3 z-50 flex items-center gap-3 rounded-[1.5rem] p-2.5 pe-4 shadow-lg'
            initial={{ y: -90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -90, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          >
            <LiveIcon status={stage} flavour='full' size={34} />
            <span className='flex flex-col'>
              <span className='text-note font-bold'>طلبك #128 {stage.label}</span>
              <span className='text-caption opacity-70'>زينجر · دلوقتي</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <h1 className='text-headline heading mb-1'>أيقونة الحالة في الدوك</h1>
      <p className='text-muted-foreground text-note mb-4'>نفس الدوك ونفس الطلب، بتلات طرق. اضغط حالة أو سيبها تمشي لوحدها.</p>

      <div className='mb-5 flex flex-wrap gap-1.5'>
        <button
          type='button'
          onClick={() => setPlaying((p) => !p)}
          className={cn(chip, playing ? 'bg-foreground text-background' : 'bg-muted')}
        >
          {playing ? '⏸ إيقاف' : '▶ شغّل الرحلة'}
        </button>
        {STAGES.map((s, i) => (
          <button
            key={s.key}
            type='button'
            onClick={() => {
              setPlaying(false)
              setIndex(i)
            }}
            className={cn(chip, i === index ? 'bg-primary text-primary-foreground' : 'bg-muted')}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className='flex flex-col gap-6'>
        {DIRECTIONS.map((d) => (
          <section key={d.flavour}>
            <h2 className='text-name mb-1 font-bold'>{d.name}</h2>
            <p dir='ltr' className='text-muted-foreground text-caption mb-2 text-start'>
              {d.says}
            </p>
            <DockRow stage={stage} flavour={d.flavour} />
          </section>
        ))}

        {/* The same icon small, where a status is only a hint: on the tab that holds the order */}
        <section>
          <h2 className='text-name mb-2 font-bold'>نفس الأيقونة في أماكن تانية</h2>
          <div className='slab flex h-[60px] items-center justify-around rounded-[1.75rem] px-2'>
            <span className='text-caption opacity-55'>المنيو</span>
            <span className='text-caption flex items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--background)_16%,var(--foreground))] px-3 py-1.5 font-semibold'>
              <LiveIcon status={stage} flavour='full' size={22} />
              طلباتك
            </span>
            <span className='text-caption opacity-55'>أنت</span>
          </div>
          <p dir='ltr' className='text-muted-foreground text-caption mt-2 text-start'>
            Also meant for: the toast at the top when a status arrives, an order card in Your orders, a room's clock, the
            waiter called, a payment waiting. Under the phone's reduce-motion setting it only changes colour and fades.
          </p>
        </section>
      </div>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
