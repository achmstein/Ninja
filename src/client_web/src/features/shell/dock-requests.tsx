import { Bell, Gamepad2, Receipt } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useT } from '@/lib/i18n'
import { spring } from '@/lib/motion'
import { SERVICE_REQUEST } from '@/lib/services/notifications'
import { cn } from '@/lib/utils'
import { type useServiceRequests } from '@/features/places/public'

type Requests = ReturnType<typeof useServiceRequests>
type Ask =
  typeof SERVICE_REQUEST.controllerChange | typeof SERVICE_REQUEST.callWaiter | typeof SERVICE_REQUEST.receiptToPay

const ICONS = {
  [SERVICE_REQUEST.controllerChange]: Gamepad2,
  [SERVICE_REQUEST.callWaiter]: Bell,
  [SERVICE_REQUEST.receiptToPay]: Receipt,
} as const

const PHASE = {
  idle: 'bg-background/12',
  sent: 'bg-amber-400 text-black',
  onTheWay: 'bg-emerald-500 text-white',
} as const

/**
 * A room's asks at the end of the dock's row, round buttons the way the row's own button is: the
 * controller (where the room takes it), the waiter and the bill. The one asked grows into a pill saying
 * where it stands (sent, then who is on the way) and the others fold away beside it until it is done; a
 * tap on it while only sent takes it back. All of them stay mounted, so nothing is left behind as the
 * clock ticks the row every second.
 */
export function DockRequests({ requests, controller }: { requests: Requests; controller: boolean }) {
  const t = useT()
  const reduced = useReducedMotion()
  const asks: Ask[] = [
    ...(controller ? [SERVICE_REQUEST.controllerChange] : []),
    SERVICE_REQUEST.callWaiter,
    SERVICE_REQUEST.receiptToPay,
  ]
  const labels: Record<Ask, string> = {
    [SERVICE_REQUEST.controllerChange]: t('controller'),
    [SERVICE_REQUEST.callWaiter]: t('callWaiter'),
    [SERVICE_REQUEST.receiptToPay]: t('getBill'),
  }
  const out = asks.find((type) => requests.stateOf(type).phase !== 'idle')

  return (
    <div className='relative z-10 flex shrink-0 items-center'>
      {asks.map((type, i) => {
        const state = requests.stateOf(type)
        const phase = state.phase === 'sending' ? 'sent' : state.phase
        const Icon = ICONS[type]
        const open = phase !== 'idle'
        const hidden = out != null && type !== out
        const line =
          state.phase === 'onTheWay'
            ? state.by
              ? t('onTheWayBy', { name: state.by })
              : t('dockNewsComing')
            : open
              ? t('sent')
              : labels[type]
        return (
          <motion.button
            key={type}
            type='button'
            aria-label={labels[type]}
            aria-hidden={hidden || undefined}
            tabIndex={hidden ? -1 : undefined}
            disabled={state.phase === 'sending' || state.phase === 'onTheWay'}
            onClick={(event) => {
              event.stopPropagation()
              navigator.vibrate?.(10)
              void requests.tap(type)
            }}
            whileTap={{ scale: 0.9 }}
            initial={false}
            animate={{
              width: hidden ? 0 : open ? 'auto' : 40,
              opacity: hidden ? 0 : 1,
              marginInlineStart: hidden || i === 0 ? 0 : 4,
            }}
            transition={spring}
            style={{ borderRadius: 24 }}
            className={cn(
              'text-caption flex h-10 items-center justify-center gap-1.5 overflow-hidden font-bold transition-colors',
              open && 'px-3.5',
              hidden && 'pointer-events-none',
              PHASE[phase]
            )}
          >
            <motion.span
              className='grid shrink-0 place-items-center'
              animate={
                reduced
                  ? {}
                  : phase === 'sent'
                    ? { rotate: [0, -16, 14, -8, 0] }
                    : phase === 'onTheWay'
                      ? { scale: [1, 1.3, 1] }
                      : { rotate: 0, scale: 1 }
              }
              transition={{ duration: 0.6 }}
            >
              <Icon className='size-[18px]' />
            </motion.span>
            {open && <span className='whitespace-nowrap'>{line}</span>}
          </motion.button>
        )
      })}
    </div>
  )
}
