import { useState, type KeyboardEvent } from 'react'
import { Bike, ChevronRight, ShoppingBag, Store } from 'lucide-react'
import { motion } from 'motion/react'
import { useBranches, useSelectedBranch } from '@/lib/branch'
import { useDistance } from '@/lib/geo'
import { useLocalized, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useAtBranch, BranchSheet, useBranchesByDistance } from '@/features/places/public'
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
export function DeliveryChoice({ delivery, cloudKitchen }: { delivery: DeliveryState; cloudKitchen: boolean }) {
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
    <div className='flex flex-col gap-2'>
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

      {!delivery.active && <PickupFrom />}
    </div>
  )
}

/**
 * Collected: from which branch, said before the order goes, with how far it
 * is when the customer's position is known (never asked for here) and the
 * branch a tap away to change, unless the customer is at this one. In the
 * delivery choice, and on its own in the order of a business that does not
 * deliver ([onlyWithChoice]: there only when there is more than one branch).
 */
export function PickupFrom({ onlyWithChoice = false }: { onlyWithChoice?: boolean } = {}) {
  const t = useT()
  const localized = useLocalized()
  const distance = useDistance()
  const branch = useSelectedBranch()
  const { data: branches = [] } = useBranches()
  const atBranch = useAtBranch()
  const { sorted } = useBranchesByDistance(false)
  const [open, setOpen] = useState(false)
  if (!branch || (onlyWithChoice && branches.length < 2)) return null
  const meters = sorted.find((s) => s.item.id === branch.id)?.meters ?? null
  const canChange = branches.length > 1 && !atBranch
  const body = (
    <>
      <Store className='size-5 shrink-0' />
      <span className='min-w-0 flex-1'>
        <span className='text-note block truncate font-semibold'>
          {t('pickupFrom', { name: localized(branch.name) })}
        </span>
        {(meters != null || localized(branch.address)) && (
          <span className='text-caption block truncate opacity-70'>
            {[meters != null ? distance(meters) : null, localized(branch.address)].filter(Boolean).join(' · ')}
          </span>
        )}
      </span>
      {canChange && <ChevronRight className='size-4 shrink-0 opacity-60 rtl:rotate-180' />}
    </>
  )
  const box = 'bg-background/10 flex min-h-14 items-center gap-3 rounded-2xl px-3 py-2.5 text-start'
  if (!canChange) return <div className={box}>{body}</div>
  return (
    <>
      <button type='button' onClick={() => setOpen(true)} className={box}>
        {body}
      </button>
      <BranchSheet open={open} onOpenChange={setOpen} />
    </>
  )
}
