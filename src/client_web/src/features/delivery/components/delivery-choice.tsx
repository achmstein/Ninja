import { type KeyboardEvent } from 'react'
import { Bike, ShoppingBag, Store } from 'lucide-react'
import { motion } from 'motion/react'
import { useBranches, useSelectedBranch } from '@/lib/branch'
import { useDistance } from '@/lib/geo'
import { useLocalized, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useAtBranch, useBranchesByDistance } from '@/features/places/public'
import { type DeliveryState } from '../delivery'

const SPRING = { type: 'spring', stiffness: 420, damping: 40 } as const

/**
 * Brings what stands in the way of the delivery into sight: the lines under
 * the address (short of the minimum, out of range, no address yet), scrolled
 * to the middle of the order and nudged once so the eye finds them. Called
 * when the order button is pressed while the order cannot be sent.
 */
export function showDeliveryNote() {
  const note = document.querySelector<HTMLElement>('[data-delivery-note]')
  if (!note) return
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  note.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
  if (!calm)
    note.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], {
      duration: 450,
      delay: 250,
      easing: 'ease-out',
    })
}

/**
 * In the open order, where the branch delivers and the customer is not at a
 * table: collect it or have it brought. Collected, from which branch; brought,
 * the door is the order's next page (DeliveryAddressPage).
 */
export function DeliveryChoice({
  delivery,
  cloudKitchen,
  onChangeBranch,
}: {
  delivery: DeliveryState
  cloudKitchen: boolean
  onChangeBranch: () => void
}) {
  const t = useT()
  const modes = ['pickup', 'delivery'] as const
  // A radio group: one stop for Tab, the arrows move between the two (and choose), as a native one does
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const next = !delivery.active
    delivery.setWanted(next)
    e.currentTarget.querySelector<HTMLButtonElement>(`[data-mode='${next ? 'delivery' : 'pickup'}']`)?.focus()
  }

  return (
    <div className='flex flex-col gap-0.5'>
      <div
        role='radiogroup'
        aria-label={t('deliveryModeLabel')}
        onKeyDown={onKeyDown}
        className='bg-background/10 relative grid grid-cols-2 rounded-full p-1'
      >
        {modes.map((mode) => {
          const on = (mode === 'delivery') === delivery.active
          const Icon = mode === 'delivery' ? Bike : cloudKitchen ? ShoppingBag : Store
          return (
            <button
              key={mode}
              type='button'
              role='radio'
              data-mode={mode}
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => delivery.setWanted(mode === 'delivery')}
              className='text-note relative flex h-10 items-center justify-center gap-2 rounded-full font-semibold'
            >
              {on && (
                <motion.span
                  layoutId='delivery-mode'
                  transition={SPRING}
                  aria-hidden
                  className='bg-background text-foreground absolute inset-0 rounded-full'
                />
              )}
              <span className={cn('relative flex items-center gap-2', on && 'text-foreground')}>
                <Icon className='size-4' />
                {t(mode === 'delivery' ? 'deliveryDeliver' : 'deliveryPickup')}
              </span>
            </button>
          )
        })}
      </div>

      {!delivery.active && <PickupFrom onChange={onChangeBranch} />}
    </div>
  )
}

/** Further than this and a branch is not somewhere to drop by: the line says so, in the warning colour */
const FAR_METERS = 30_000

/**
 * Collected: from which branch, as one line under the switch, the way the large ordering apps do it. The
 * order is already at a branch (the nearest, where the customer's position is known; it is never asked
 * for here): the line names it, with how far it is and its address, and where there are others a
 * "Change" button turns the order's sheet to its branches page, which has the room to list them. A branch a long way off says
 * so, since the nearest one was probably not the one picked. In the delivery choice, and on its own in
 * the order of a business that does not deliver ([onlyWithChoice]: there only when there is more than
 * one branch).
 */
export function PickupFrom({
  onlyWithChoice = false,
  onChange,
}: {
  onlyWithChoice?: boolean
  /** Change pressed: the order's sheet turns to its branches page */
  onChange: () => void
}) {
  const t = useT()
  const localized = useLocalized()
  const distance = useDistance()
  const branch = useSelectedBranch()
  const { data: branches = [] } = useBranches()
  const atBranch = useAtBranch()
  const { sorted } = useBranchesByDistance(false)
  if (!branch || (onlyWithChoice && branches.length < 2)) return null
  const meters = sorted.find((s) => s.item.id === branch.id)?.meters ?? null
  const canChange = branches.length > 1 && !atBranch
  const far = meters != null && meters > FAR_METERS
  const where = [meters != null ? distance(meters) : null, localized(branch.address)].filter(Boolean).join(' · ')
  // The only branch, with no address and no distance to give: its name alone tells the customer nothing
  if (!canChange && !where) return null
  return (
    <div data-where-row className='bg-background/10 flex min-h-16 items-center gap-3 rounded-2xl px-3 py-2.5'>
      <Store className='size-5 shrink-0' />
      <span className='min-w-0 flex-1'>
        <span className='text-body block truncate font-bold'>{localized(branch.name)}</span>
        {(where || far) && (
          <span className={cn('text-caption block truncate', far ? 'font-semibold text-amber-300' : 'opacity-70')}>
            {[far ? t('branchFar') : null, where].filter(Boolean).join(' · ')}
          </span>
        )}
      </span>
      {canChange && (
        <button
          type='button'
          onClick={onChange}
          className='bg-background/15 text-note h-9 shrink-0 rounded-full px-4 font-semibold transition-transform active:scale-95 motion-reduce:transform-none'
        >
          {t('deliveryChange')}
        </button>
      )}
    </div>
  )
}
