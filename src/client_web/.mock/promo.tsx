// A mock-up of the promotions redone, as Zinger with its four real promotions: big, whole pictures in a
// deck the customer swipes (or that moves on by itself), and a header button that says there are offers
// instead of a picture cropped into a dot. Built on the app's own sheet, button and stylesheet. Not part
// of the app.
import { useEffect, useRef, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { Gift, Search, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { LiveIcon } from '@/components/ninja/live-icon'
import { pillAction } from '@/components/ui/ninja-sheet'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { applyBrandTheme } from '@/lib/brand-theme'
import { cn } from '@/lib/utils'
import './mock.css'

document.documentElement.dir = 'rtl'
document.documentElement.lang = 'ar'
applyBrandTheme({
  primaryColor: '#ded500',
  theme: { accent: null, surface: null, radius: null, fontLatin: null, fontArabic: null, dark: null, headerSize: 'sm', mode: 'light', style: 'ninja', slab: null },
} as never)

const header = new URLSearchParams(location.hash.slice(1)).get('header') ?? 'live'
const pic = (id: number) =>
  `https://api.zinger.ninjapp.net/api/catalog/promotions/${id}/pic?v=promo_${id}_63932060013307100${id}.webp&api-version=1.0&w=1280`
const PROMOS = [
  { id: 2, title: 'عرض كريب ديناميت', line: 'كريب ديناميت + بطاطس + كانز بيبسي', price: '150', was: '220' },
  { id: 1, title: 'عرض برجر إكسترا مايل', line: 'برجر إكسترا مايل + بطاطس', price: '150', was: '230' },
  { id: 4, title: 'عرض بيتزا سوبر سوبريم', line: 'سوبر سوبريم فراخ أو لحوم + بطاطس + بيبسي', price: '160', was: '215' },
  { id: 3, title: 'عرض نجرسكو', line: 'طاجن مكرونة بالوايت صوص وموتزاريلا', price: '100', was: null },
]
const STEP = 5000

/** The offers as a deck: each picture whole and big over its own blur, a bar per offer filling as it shows */
function PromoDeck({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const promo = PROMOS[index]
  const go = (next: number) => setIndex((next + PROMOS.length) % PROMOS.length)
  useEffect(() => {
    if (paused) return
    const id = window.setTimeout(() => go(index + 1), STEP)
    return () => window.clearTimeout(id)
  }, [index, paused]) // eslint-disable-line react-hooks/exhaustive-deps
  const start = useRef(0)

  return (
    <div className='flex flex-col gap-3'>
      {/* One bar per offer: the past ones full, this one filling */}
      <div className='flex gap-1 px-1' dir='ltr'>
        {PROMOS.map((p, i) => (
          <span key={p.id} className='bg-foreground/15 h-1 flex-1 overflow-hidden rounded-full'>
            {i < index ? (
              <span className='bg-foreground block h-full w-full' />
            ) : i === index ? (
              <motion.span
                key={`${index}-${paused}`}
                className='bg-foreground block h-full'
                initial={{ width: '0%' }}
                animate={{ width: paused ? undefined : '100%' }}
                transition={{ duration: STEP / 1000, ease: 'linear' }}
              />
            ) : null}
          </span>
        ))}
      </div>

      <div
        className='relative aspect-[4/5] max-h-[64svh] w-full overflow-hidden rounded-[1.4rem] bg-black'
        onPointerDown={(e) => {
          start.current = e.clientX
          setPaused(true)
        }}
        onPointerUp={(e) => {
          setPaused(false)
          const dx = e.clientX - start.current
          // A swipe moves along; a tap on either half too (the start of the line is the way back)
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? -1 : 1))
          else {
            const box = e.currentTarget.getBoundingClientRect()
            const onStart = e.clientX > box.left + box.width / 2
            go(index + (onStart ? -1 : 1))
          }
        }}
      >
        <AnimatePresence initial={false} mode='popLayout'>
          <motion.div
            key={promo.id}
            className='absolute inset-0'
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            {/* The picture's own colours, blurred, fill the frame; the picture sits whole on them */}
            <img src={pic(promo.id)} alt='' className='absolute inset-0 size-full scale-125 object-cover opacity-80 blur-2xl' />
            <div className='absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/70' />
            <img src={pic(promo.id)} alt='' className='absolute inset-x-0 top-[14%] w-full object-contain drop-shadow-2xl' />
            {/* What it is and what it costs, in words, under the picture */}
            <div className='absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4 text-white'>
              <span className='text-title font-bold'>{promo.title}</span>
              <span className='text-note opacity-85'>{promo.line}</span>
              <span className='mt-1 flex items-baseline gap-2'>
                <span className='bg-primary text-primary-foreground rounded-full px-3 py-1 text-[17px] font-extrabold'>
                  {promo.price} ج.م
                </span>
                {promo.was && <span className='text-note line-through opacity-70'>{promo.was} ج.م</span>}
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <button type='button' className={pillAction} onClick={onClose}>
        اطلب العرض ده
      </button>
    </div>
  )
}

/** The header's way back to the offers: a gift with how many there are, or a pill that says it */
function OffersButton({ onOpen, fresh }: { onOpen: () => void; fresh: boolean }) {
  // The live icon, as the dock's: unseen offers make the gift ring and a ring turn round it; seen, it rests
  if (header === 'live')
    return (
      <button type='button' onClick={onOpen} className='relative -m-[5px] grid place-items-center' aria-label='العروض'>
        <LiveIcon
          size={40}
          status={{
            key: fresh ? 'fresh' : 'seen',
            glyph: <Gift />,
            tone: 'news',
            act: fresh ? 'ring' : 'pop',
            waiting: fresh,
          }}
        />
        <span className='bg-foreground text-background ring-background absolute end-0.5 top-0.5 grid size-5 place-items-center rounded-full text-[11px] font-bold ring-2'>
          {PROMOS.length}
        </span>
      </button>
    )
  if (header === 'pill')
    return (
      <motion.button
        type='button'
        onClick={onOpen}
        className='bg-primary text-primary-foreground flex h-9 items-center gap-1.5 rounded-full ps-2.5 pe-3 text-[13px] font-bold'
        animate={fresh ? { scale: [1, 1.06, 1] } : undefined}
        transition={{ duration: 1.4, repeat: Infinity }}
      >
        <Gift className='size-4' />
        عروض · {PROMOS.length}
      </motion.button>
    )
  return (
    <button type='button' onClick={onOpen} className='relative grid size-10 place-items-center rounded-full'>
      <motion.span
        className='bg-primary text-primary-foreground grid size-10 place-items-center rounded-full'
        animate={fresh ? { rotate: [0, -12, 10, -6, 0] } : undefined}
        transition={{ duration: 0.8, repeat: Infinity, repeatDelay: 1.6 }}
      >
        <Gift className='size-5' />
      </motion.span>
      <span className='bg-foreground text-background ring-background absolute -end-0.5 -top-0.5 grid size-5 place-items-center rounded-full text-[11px] font-bold ring-2'>
        {PROMOS.length}
      </span>
    </button>
  )
}

function App() {
  const [open, setOpen] = useState(true)
  const [fresh, setFresh] = useState(true)
  return (
    <div className='bg-background text-foreground min-h-svh'>
      {/* The top bar as the menu has it: the brand, then its end buttons */}
      <div className='flex h-16 items-center gap-2 px-4'>
        <img src='https://zinger.ninjapp.net/api/tenant/images/wordmark-en' alt='Zinger' className='h-7 w-auto' />
        <span className='flex-1' />
        <OffersButton
          fresh={fresh}
          onOpen={() => {
            setFresh(false)
            setOpen(true)
          }}
        />
        <span className='bg-muted grid size-10 place-items-center rounded-full'>
          <Search className='size-5' />
        </span>
      </div>
      <div className='px-4'>
        <h1 className='text-headline heading mb-3'>المنيو</h1>
        {['عروض زينجر 🔥', 'بيتزا', 'كريب'].map((c) => (
          <div key={c} className='mb-6'>
            <div className='text-title mb-2 font-bold'>{c}</div>
            {[0, 1, 2].map((i) => (
              <div key={i} className='bg-muted/60 mb-2 h-16 rounded-2xl' />
            ))}
          </div>
        ))}
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className={cn('gap-0 px-3 pb-3')}>
          <SheetTitle className='sr-only'>العروض</SheetTitle>
          <button
            type='button'
            onClick={() => setOpen(false)}
            className='bg-foreground/10 absolute end-3 top-3 z-10 grid size-9 place-items-center rounded-full'
            aria-label='إغلاق'
          >
            <X className='size-4' />
          </button>
          <div className='pt-1'>
            <PromoDeck onClose={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
