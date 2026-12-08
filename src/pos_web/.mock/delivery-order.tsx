// A mock-up of the delivery order's pop-up on the till, redrawn: built from the
// web till's own dialog, button and field, its type roles and its stylesheet,
// with nothing behind it. Not part of the till; folded into one HTML file by
// .mock/delivery-order-build.mjs. The outer page picks the pin and the step
// through the frame's hash.
import { useEffect, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { AlertTriangle, Banknote, Bike, Check, CircleAlert, MapPin, MapPinCheck, Navigation, Phone, Undo2 } from 'lucide-react'
import { Button } from '@ninja/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@ninja/ui/input'
import { cn } from '@/lib/utils'
import './mock.css'

document.documentElement.dir = 'rtl'
document.documentElement.lang = 'ar'

type Pin = 'exact' | 'approx' | 'none'
type Step = 'waiting' | 'given' | 'out' | 'cash'
type Rider = { id: number; name: string; status: string; ready: boolean }

const RIDERS: Rider[] = [
  { id: 1, name: 'محمود السيد', status: 'متاح', ready: true },
  { id: 2, name: 'كريم عادل', status: 'معه طلبان الآن', ready: true },
  { id: 3, name: 'Amr Helim', status: 'خارج الدوام', ready: false },
  { id: 4, name: 'عمرو حلمي', status: 'لم يفتح تطبيق المندوب بعد', ready: false },
]
const ITEMS = [
  { qty: 1, name: 'عرض كريب ديناميت', price: 150 },
  { qty: 1, name: 'عرض برجر إكسترا مايل', price: 150 },
]
const FEE = 30
const TOTAL = ITEMS.reduce((sum, i) => sum + i.qty * i.price, FEE)
const egp = (n: number) => `${n.toFixed(2)} ج.م`

const PIN: Record<Pin, { icon: typeof MapPin; words: string; tone: string; far?: string }> = {
  exact: { icon: MapPinCheck, words: 'الموقع من العميل نفسه', tone: 'text-emerald-600 dark:text-emerald-400', far: '290 م' },
  approx: { icon: MapPin, words: 'الموقع تقريبي، من البحث على الخريطة', tone: 'text-amber-600 dark:text-amber-400', far: '1.5 كم' },
  none: { icon: CircleAlert, words: 'دون موقع: اتصل بالعميل قبل الخروج', tone: 'text-destructive' },
}

function read(): { pin: Pin; step: Step } {
  const q = new URLSearchParams(location.hash.slice(1))
  return { pin: (q.get('pin') as Pin) || 'exact', step: (q.get('step') as Step) || 'waiting' }
}

function App() {
  const start = read()
  const [pin] = useState<Pin>(start.pin)
  const [step, setStep] = useState<Step>(start.step)
  const [rider, setRider] = useState<Rider>(RIDERS[0])
  const [open, setOpen] = useState(true)
  const [cash, setCash] = useState(String(TOTAL))
  useEffect(() => setOpen(true), [])

  return (
    <div className='bg-muted/40 flex h-svh flex-col gap-4 p-6'>
      <h1 className='type-title'>التوصيل</h1>
      <div className='grid flex-1 grid-cols-4 gap-4'>
        {['بانتظار مندوب', 'مع المندوبين', 'في طريق العودة', 'كاش لم يُستلم بعد'].map((lane, i) => (
          <div key={lane} className='bg-muted/60 flex flex-col gap-3 rounded-xl p-3'>
            <span className='type-heading'>{lane}</span>
            {i === 0 && (
              <button type='button' onClick={() => setOpen(true)} className='bg-background rounded-lg border p-3 text-start'>
                <span className='type-body block font-medium'>أحمد سعيد</span>
                <span className='text-muted-foreground type-detail block'>فاقوس · {egp(TOTAL)}</span>
              </button>
            )}
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size='xl' className='gap-0 p-0'>
          {/* Who it is for, first; the order's number is the small print */}
          <DialogHeader className='border-b px-6 py-4 text-start'>
            <DialogTitle className='type-title'>أحمد سعيد</DialogTitle>
            <DialogDescription className='type-detail tabular-nums'>طلب #52 · توصيل · منذ 4 دقائق</DialogDescription>
          </DialogHeader>

          <div className='grid sm:grid-cols-[1.15fr_1fr]'>
            {/* The order: where it goes, what is in it, what the rider collects */}
            <div className='flex flex-col gap-5 px-6 py-5'>
              <Where pin={pin} />
              <ul className='type-body flex flex-col gap-1.5'>
                {ITEMS.map((item) => (
                  <li key={item.name} className='flex items-baseline gap-2'>
                    <span className='text-muted-foreground w-6 shrink-0 tabular-nums'>{item.qty}×</span>
                    <span className='min-w-0 flex-1'>{item.name}</span>
                    <span className='text-muted-foreground type-detail tabular-nums'>{egp(item.qty * item.price)}</span>
                  </li>
                ))}
                <li className='text-muted-foreground type-detail flex justify-between ps-8'>
                  <span>رسوم التوصيل</span>
                  <span className='tabular-nums'>{egp(FEE)}</span>
                </li>
              </ul>
              <div className='flex items-baseline justify-between border-t pt-3'>
                <span className='type-detail text-muted-foreground'>يحصّله المندوب</span>
                <span className='type-title tabular-nums'>{egp(TOTAL)}</span>
              </div>
            </div>

            {/* What the till does next, on a side of its own */}
            <div className='bg-muted/40 flex flex-col gap-3 px-6 py-5 max-sm:border-t sm:border-s'>
              {step === 'waiting' && (
                <>
                  <span className='type-heading'>سلّمه إلى</span>
                  <ul className='bg-background divide-y overflow-hidden rounded-lg border'>
                    {RIDERS.map((r) => (
                      <li key={r.id}>
                        <button
                          type='button'
                          onClick={() => {
                            setRider(r)
                            setStep('given')
                          }}
                          className='hover:bg-accent flex min-h-14 w-full items-center gap-3 px-3 py-2 text-start'
                        >
                          <span className='min-w-0 flex-1'>
                            <span className={cn('type-body block truncate font-medium', !r.ready && 'text-muted-foreground')}>
                              {r.name}
                            </span>
                            <span
                              className={cn(
                                'type-caption block',
                                r.ready ? 'text-muted-foreground' : 'text-amber-700 dark:text-amber-400',
                              )}
                            >
                              {r.status}
                            </span>
                          </span>
                          <span
                            className={cn(
                              'type-detail shrink-0 rounded-md px-3 py-1.5 font-semibold',
                              r.ready ? 'bg-primary text-primary-foreground' : 'border',
                            )}
                          >
                            سلّمه
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {(step === 'given' || step === 'out') && (
                <>
                  <span className='type-heading flex items-center gap-2'>
                    <Bike className='size-5' aria-hidden />
                    مع {rider.name}
                  </span>
                  <p className='text-muted-foreground type-detail'>
                    {step === 'given' ? 'لم يخرج بعد. هاتف المندوب يُبلغ بالخروج والتسليم؛ هذه الأزرار إن لم يستطع.' : 'في الطريق إلى العميل.'}
                  </p>
                  {step === 'given' ? (
                    <>
                      <Button className='h-12' onClick={() => setStep('out')}>
                        <Bike className='size-4' />
                        خرج مع المندوب
                      </Button>
                      <Button variant='outline' className='h-11' onClick={() => setStep('waiting')}>
                        <Undo2 className='size-4' />
                        استرجعه من المندوب
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button className='h-12' onClick={() => setStep('cash')}>
                        <Check className='size-4' />
                        سُلِّم إلى العميل
                      </Button>
                      <Button variant='outline' className='h-11'>
                        <AlertTriangle className='size-4' />
                        تعذّر التسليم
                      </Button>
                    </>
                  )}
                </>
              )}

              {step === 'cash' && (
                <>
                  <span className='type-heading'>الكاش مع {rider.name}</span>
                  <p className='text-muted-foreground type-detail'>سُلِّم الطلب. عُدّ ما سلّمه المندوب ثم استلمه.</p>
                  <Input
                    value={cash}
                    onChange={(e) => setCash(e.target.value)}
                    inputMode='decimal'
                    dir='ltr'
                    aria-label='الكاش المُسلَّم'
                    className='bg-background h-14 text-center text-xl tabular-nums'
                  />
                  <Button className='h-12' onClick={() => setOpen(false)}>
                    <Banknote className='size-5' />
                    استلم {egp(Number(cash) || 0)}
                  </Button>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Where it goes: the place, then one quiet line saying how good the pin is and how far, then call and map */
function Where({ pin }: { pin: Pin }) {
  const p = PIN[pin]
  const Icon = p.icon
  return (
    <div className='flex flex-col gap-3'>
      <div>
        <div className='type-heading'>فاقوس، شارع الدروس</div>
        <div className='text-muted-foreground type-detail'>عمارة 12 · طابق 3 · شقة 5</div>
        <div className='text-muted-foreground type-detail'>«بجوار صيدلية العزبي»</div>
        {/* In place of the green badge: words in the line, the colour only on the mark, and the distance with it */}
        <div className={cn('type-detail mt-2 flex items-center gap-1.5', pin === 'none' ? 'text-destructive font-medium' : 'text-muted-foreground')}>
          <Icon className={cn('size-4 shrink-0', p.tone)} aria-hidden />
          <span>{p.words}</span>
          {p.far && <span className='tabular-nums'>· {p.far}</span>}
        </div>
      </div>
      <div className='flex flex-wrap gap-2'>
        {/* No pin: the call is the first thing to do */}
        <Button variant={pin === 'none' ? 'default' : 'outline'} className='h-11 gap-2 px-4'>
          <Phone className='size-4 shrink-0' />
          <span dir='ltr' className='tabular-nums'>
            011 10970097
          </span>
        </Button>
        {pin !== 'none' && (
          <Button variant='outline' className='h-11 gap-2 px-4'>
            <Navigation className='size-4 shrink-0' />
            الخريطة
          </Button>
        )}
      </div>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
