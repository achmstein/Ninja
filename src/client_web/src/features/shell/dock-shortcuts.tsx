import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { BellRing, CreditCard, RotateCcw, type LucideIcon } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useActivePlace } from '@/stores/place-store'
import { useDockSheet } from '@/lib/dock-sheet'
import { useLocalized, useT } from '@/lib/i18n'
import { springSoft } from '@/lib/motion'
import { SERVICE_REQUEST } from '@/lib/services/notifications'
import { toast } from '@/lib/toast'
import { useLiveBills } from '@/features/bills/public'
import { useUsualOrder } from '@/features/order/public'
import { useDockPay } from '@/features/pay/public'
import { useActiveStay, useServiceRequests } from '@/features/places/public'

/** How long a press on the dock is held before the shortcuts come up */
const HOLD_MS = 450
/** A finger that moves this far is scrolling or dragging, not holding */
const SLOP_PX = 10

type Shortcut = { key: string; icon: LucideIcon; label: string; note: string; run: () => void }

/**
 * A regular's shortcuts, from a press held on the dock: their usual order into the tray, the waiter
 * called to where they sit, the bill to pay. Each only when it can be done (a signed-in customer with
 * orders, a table or a room, a bill the business takes payment for online); with none, holding does nothing. Wraps the dock's slab:
 * the cards rise over it, the page dims behind them, and the press that opened them is not also a tap.
 */
export function DockShortcuts({ children }: { children: ReactNode }) {
  const t = useT()
  const localized = useLocalized()
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const pay = useDockSheet((s) => s.pay)
  const usual = useUsualOrder()
  const stay = useActiveStay()
  const table = useActivePlace()
  const bills = useLiveBills()
  // The bill that can be paid from the phone now, as the dock's row offers it
  const toPay = bills.open.find((entry) => !entry.door)?.bill
  const payTicket = toPay?.id != null ? Number(toPay.id) : null
  const { canPay } = useDockPay(payTicket)
  const requests = useServiceRequests(
    stay
      ? {
          placeId: Number(stay.placeId),
          placeKind: Number(stay.placeKind),
          placeName: stay.placeName ?? {},
          sessionId: Number(stay.id),
        }
      : { placeId: table?.id ?? 0, placeKind: table?.kind ?? 0, placeName: table?.name ?? {} }
  )
  const [open, setOpen] = useState(false)
  const timer = useRef<number | null>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  // The press that opened the cards ends in a click; it must not also open the row
  const swallow = useRef(false)

  const place = stay ? localized(stay.placeName) : table ? localized(table.name) : null
  const shortcuts: Shortcut[] = [
    ...(usual.available
      ? [
          {
            key: 'usual',
            icon: RotateCcw,
            label: t('shortcutUsual'),
            note: t('shortcutUsualNote'),
            run: () => {
              void usual.add().then(({ added, dropped }) => {
                if (added === 0) toast.info(t('usualNoneToday'))
                else {
                  toast.success(t('usualAdded'))
                  if (dropped > 0) toast.info(t('usualSomeGone', { n: dropped }))
                  void navigate({ to: '/' })
                }
              })
            },
          },
        ]
      : []),
    ...(place != null && requests.stateOf(SERVICE_REQUEST.callWaiter).phase === 'idle'
      ? [
          {
            key: 'waiter',
            icon: BellRing,
            label: t('shortcutWaiter'),
            note: place,
            run: () => void requests.send(SERVICE_REQUEST.callWaiter),
          },
        ]
      : []),
    ...(canPay && payTicket != null
      ? [
          {
            key: 'pay',
            icon: CreditCard,
            label: t('shortcutPay'),
            note: t('shortcutPayNote'),
            run: () => pay(payTicket),
          },
        ]
      : []),
  ]

  const cancel = () => {
    if (timer.current != null) window.clearTimeout(timer.current)
    timer.current = null
    start.current = null
  }
  const down = (event: PointerEvent) => {
    if (shortcuts.length === 0 || event.button !== 0) return
    // A sheet opened from the dock (the order, the bill) is drawn elsewhere on the page but its presses
    // still come up through here: a finger resting in one is not a hold on the dock
    if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return
    start.current = { x: event.clientX, y: event.clientY }
    timer.current = window.setTimeout(() => {
      timer.current = null
      swallow.current = true
      try {
        navigator.vibrate?.(12)
      } catch {
        // Not every browser lets a page buzz the phone
      }
      setOpen(true)
    }, HOLD_MS)
  }
  const move = (event: PointerEvent) => {
    if (!start.current) return
    if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > SLOP_PX) cancel()
  }

  return (
    <div
      className='relative'
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      // A held finger opens no menu of the browser's own
      onContextMenu={(event) => shortcuts.length > 0 && event.preventDefault()}
      onClickCapture={(event) => {
        if (!swallow.current) return
        swallow.current = false
        event.stopPropagation()
        event.preventDefault()
      }}
    >
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key='scrim'
              aria-hidden
              className='pointer-events-auto fixed inset-0 z-40 bg-black/40'
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <div
              key='cards'
              role='menu'
              className='pointer-events-auto absolute inset-x-2 bottom-full z-50 mb-3 flex flex-col gap-2'
            >
              {shortcuts.map((s, i) => (
                <motion.button
                  key={s.key}
                  type='button'
                  role='menuitem'
                  onClick={() => {
                    setOpen(false)
                    s.run()
                  }}
                  className='slab flex items-center gap-3 rounded-[1.25rem] p-3 text-start shadow-(--slab-shadow)'
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.9 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    transition: { ...springSoft, delay: (shortcuts.length - 1 - i) * 0.05 },
                  }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.95 }}
                >
                  <span className='bg-primary text-primary-foreground grid size-10 shrink-0 place-items-center rounded-full'>
                    <s.icon className='size-5' />
                  </span>
                  <span className='flex min-w-0 flex-col'>
                    <span className='text-note truncate font-bold'>{s.label}</span>
                    <span className='text-caption truncate opacity-70'>{s.note}</span>
                  </span>
                </motion.button>
              ))}
            </div>
          </>
        )}
      </AnimatePresence>
      {children}
    </div>
  )
}
