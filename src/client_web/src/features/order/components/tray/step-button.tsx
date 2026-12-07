import { useEffect } from 'react'
import { CreditCard, Loader2, LogIn, MapPin, Send } from 'lucide-react'
import { AnimatePresence, motion, useAnimate, useReducedMotion } from 'motion/react'
import { useT } from '@/lib/i18n'
import { blurSwap, useOrderNudge } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { Odometer } from '../../../../components/ninja/odometer'

/** What the order's button does on this page: goes on to a page still to come, sends the order, or is sending it */
export type StepAction = 'signIn' | 'address' | 'send' | 'pay' | 'busy'

/**
 * The open order's one button, at the foot of its card. It names what a press does: the page still to
 * come (signing in, where it is brought), plain; or, on the last page, sending the order for what it
 * comes to, in the brand's colour, with a line under it saying that a press sends it. Only the press
 * that sends looks like the last one, so the order never goes by surprise.
 */
export function StepButton({
  action,
  total,
  onPress,
  disabled = false,
  held = false,
}: {
  action: StepAction
  /** What the order comes to, said on the button that sends it */
  total: string
  onPress: () => void
  /** The order cannot go yet (the table is still to be confirmed) */
  disabled?: boolean
  /**
   * The order cannot go yet for a reason written on a page (a delivery short of its minimum, out of range,
   * with no address). The button looks held but takes a press, and the press brings that reason into
   * sight: a dead button left the customer hunting for why
   */
  held?: boolean
}) {
  const t = useT()
  const reduced = useReducedMotion()
  const swap = blurSwap(reduced)
  const sends = action === 'send' || action === 'pay'
  // An address just chosen is not the end of it: once its sheet has gone the button shakes, so the eye finds
  // the one step left (a buzz with it; under reduce motion it only grows a little)
  const nudge = useOrderNudge()
  const [scope, shake] = useAnimate<HTMLButtonElement>()
  useEffect(() => {
    if (nudge === 0 || !scope.current) return
    navigator.vibrate?.(20)
    void shake(
      scope.current,
      reduced
        ? { scale: [1, 1.04, 1] }
        : { x: [0, -9, 9, -7, 7, -4, 4, 0], scale: [1, 1.03, 1.03, 1.02, 1.02, 1.01, 1, 1] },
      { duration: reduced ? 0.4 : 0.6, delay: 0.45, ease: 'easeInOut' }
    )
  }, [nudge, reduced, shake, scope])

  return (
    <div className='flex flex-col gap-2'>
      <button
        ref={scope}
        type='button'
        disabled={disabled || action === 'busy'}
        aria-disabled={held ? true : undefined}
        aria-busy={action === 'busy'}
        onClick={onPress}
        className={cn(
          'text-body flex h-14 w-full items-center justify-center overflow-hidden rounded-full px-5 font-bold whitespace-nowrap transition-[background-color,color,opacity,scale] active:scale-[0.98] disabled:opacity-60 motion-reduce:transform-none',
          sends || action === 'busy'
            ? 'bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_rgb(0_0_0/0.45)]'
            : 'bg-background text-foreground',
          held && 'opacity-60'
        )}
      >
        <AnimatePresence mode='popLayout' initial={false}>
          <motion.span key={action} className='flex min-w-0 items-center gap-2' {...swap}>
            {action === 'busy' ? (
              <>
                <Loader2 className='size-4 animate-spin' />
                {t('ninjaSending')}
              </>
            ) : action === 'address' ? (
              <>
                <MapPin className='size-4' />
                {t('orderStepAddress')}
              </>
            ) : action === 'signIn' ? (
              <>
                <LogIn className='size-4' />
                {t('orderStepSignIn')}
              </>
            ) : (
              <>
                {action === 'pay' ? <CreditCard className='size-4' /> : <Send className='size-4' />}
                {t(action === 'pay' ? 'payAheadPlace' : 'orderStepSend')}
                <span className='opacity-60'>·</span>
                <Odometer value={total} />
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </button>
      {/* Said only where the press sends it */}
      {action === 'send' && <p className='text-caption text-center opacity-60'>{t('orderSendNote')}</p>}
    </div>
  )
}
