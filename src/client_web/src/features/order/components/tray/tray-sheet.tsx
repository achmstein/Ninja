import { useRef, useState } from 'react'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useArabicStyle, useLanguage, usePrice, useT } from '@/lib/i18n'
import { ease } from '@/lib/motion'
import { toast } from '@/lib/toast'
import { ItemPhoto } from '../../../menu/components/item-photo'
import { lineKey, useCart, type CartLine } from '../../cart'
import { useDockOrder } from '../../live-order'
import { STAGE_LABEL, words } from '../../order-pill'
import { FOLD_MS, SPRING, swipeRemoves } from './tray-model'

/**
 * One line of the order: swipe it either way to take it off, or step it up
 * and down.
 */
export function SwipeLine({ line }: { line: CartLine }) {
  const t = useT()
  const price = usePrice()
  const language = useLanguage((s) => s.language)
  const setQuantity = useCart((s) => s.setQuantity)
  const add = useCart((s) => s.add)
  const x = useMotionValue(0)
  // The red under a line only shows once it moves, so no edge of it leaks round the corners
  const warn = useTransform(x, (v) => Math.min(1, Math.abs(v) / 48))
  // The bin shows on the side the line uncovers: the left as it moves right, the right as it moves left
  const binLeft = useTransform(x, (v) => (v > 0 ? 1 : 0))
  const binRight = useTransform(x, (v) => (v < 0 ? 1 : 0))
  const row = useRef<HTMLDivElement>(null)
  const [leaving, setLeaving] = useState(false)
  // Slid out: the red it leaves behind folds shut, and only then is the item taken off
  const [folding, setFolding] = useState(false)
  const key = lineKey(line)
  // A business may write its menu in one language only: each name falls back to the other
  const name = (language === 'ar' ? line.nameAr : line.nameEn) || line.nameEn || line.nameAr
  const options = line.customizations
    .map((c) => (language === 'ar' ? c.optionNameAr : c.optionNameEn) || c.optionNameEn || c.optionNameAr || '')
    .join('، ')

  const remove = (direction: number) => {
    setLeaving(true)
    const width = row.current?.offsetWidth ?? 320
    // On timers, not the animations' promises: a drag let go snaps back to its origin at the same
    // moment and cuts the slide short, and a cut animation never says it finished
    animate(x, direction * width, { duration: 0.18, ease: 'easeIn' })
    window.setTimeout(() => setFolding(true), 180)
    window.setTimeout(removed, 180 + FOLD_MS)
  }

  const removed = () => {
    setQuantity(key, 0)
    // Gone with a flick is easy to regret: the toast puts it back
    toast.info(t('ninjaRemoved', { name }), {
      action: { label: t('ninjaUndo'), onClick: () => add(line) },
      duration: 5000,
    })
  }

  return (
    <motion.div
      layout='position'
      transition={SPRING}
      initial={false}
      animate={
        folding ? { height: 0, opacity: 0, transition: { duration: FOLD_MS / 1000, ease: ease.exit } } : undefined
      }
      className='relative overflow-hidden rounded-2xl'
    >
      <motion.div
        aria-hidden
        style={{ opacity: warn }}
        className='bg-destructive absolute inset-0 flex items-center justify-between px-5 text-white'
        dir='ltr'
      >
        <motion.span style={{ opacity: binLeft }}>
          <Trash2 className='size-5' />
        </motion.span>
        <motion.span style={{ opacity: binRight }}>
          <Trash2 className='size-5' />
        </motion.span>
      </motion.div>
      <motion.div
        ref={row}
        style={{ x }}
        drag={leaving ? false : 'x'}
        // Snapping back is for a swipe that did not go far enough; one that did is left to slide out
        dragSnapToOrigin={!leaving}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.9}
        onDragEnd={(_, info) => {
          const width = row.current?.offsetWidth ?? 0
          if (swipeRemoves(info.offset.x, width, info.velocity.x))
            remove(Math.sign(info.offset.x || info.velocity.x) || 1)
        }}
        className='bg-foreground relative flex touch-pan-y items-center gap-3 px-2 py-2.5'
      >
        <span className='bg-background/10 text-name grid size-12 shrink-0 place-items-center overflow-hidden rounded-full font-bold'>
          <ItemPhoto src={line.pictureUrl} />
        </span>
        <span className='min-w-0 flex-1'>
          <span className='text-note block truncate font-semibold'>{name}</span>
          {options && <span className='text-caption block truncate opacity-60'>{options}</span>}
          {line.specialInstructions && (
            <span className='text-caption block truncate italic opacity-60'>"{line.specialInstructions}"</span>
          )}
          <span className='text-note block font-bold tabular-nums'>{price(line.price * line.quantity)}</span>
        </span>
        <span className='flex items-center gap-1'>
          <button
            type='button'
            aria-label={line.quantity === 1 ? t('ninjaRemove') : t('ninjaLess')}
            onClick={() => (line.quantity === 1 ? remove(-1) : setQuantity(key, line.quantity - 1))}
            className='bg-background/10 grid size-8 place-items-center rounded-full'
          >
            {line.quantity === 1 ? <Trash2 className='size-3.5' /> : <Minus className='size-3.5' />}
          </button>
          <span className='text-note w-6 text-center font-bold tabular-nums'>{line.quantity}</span>
          <button
            type='button'
            aria-label={t('ninjaMore')}
            onClick={() => setQuantity(key, line.quantity + 1)}
            className='bg-background/10 grid size-8 place-items-center rounded-full'
          >
            <Plus className='size-3.5' />
          </button>
        </span>
      </motion.div>
    </motion.div>
  )
}

/**
 * The order already sent, said on the tray's own row while the tray holds
 * another not yet sent: the row covers the dock's, so an order on its way
 * went out of sight the moment something new went into the tray. Quiet, in
 * the row's caption beside the count: a pill over the dock for it read as
 * an alert.
 */
export function OrderOnItsWay() {
  const { stage, orderNumber } = useDockOrder()
  const language = useLanguage((s) => s.language)
  const standard = useArabicStyle((s) => s.standard)
  // Waiting for its payment is the dock's own business, with the way to pay
  if (!stage || stage === 'awaitingPayment') return null
  return (
    <>
      {' · '}
      {words(STAGE_LABEL[stage], language, standard)}
      {orderNumber != null && (
        <span className='tabular-nums'>
          {' #\u200f'}
          {orderNumber}
        </span>
      )}
    </>
  )
}
