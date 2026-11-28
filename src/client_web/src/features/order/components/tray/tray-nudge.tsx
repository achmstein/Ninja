import { useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { create } from 'zustand'
import { useBranchScope } from '@/lib/branch'
import { useLocalized, usePrice, useT } from '@/lib/i18n'
import { useCart } from '@/features/order/cart'
import { useItemPreferences } from '../../../menu/components/data/use-item-preferences'
import { quickAddChoice } from '../../../menu/components/deck/deck-model'
import { effectiveBasePrice } from '../../../menu/components/item-form'
import { ItemPhoto } from '../../../menu/components/item-photo'
import { itemPictureUrl } from '../../../menu/components/item-picture'
import { cartNudge, menuById } from '../../../menu/components/paired-items'
import { listItemsOptions } from '../../api/queries'

/** The customer said "not now": nothing more is suggested until the order is sent or emptied; kept while the tray opens and shuts */
const useNotNow = create<{ said: boolean; say: () => void; reset: () => void }>((set) => ({
  said: false,
  say: () => set({ said: true }),
  reset: () => set({ said: false }),
}))

/**
 * The one thing the order suggests, under its items: what goes well with
 * the item added last ("Add a waffle?"), one tap to add with its defaults,
 * or "not now". Asked once an order: either answer ends it, and nothing
 * takes its place. Only items with nothing to choose are offered here.
 */
export function TrayNudge() {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const lines = useCart((s) => s.lines)
  const add = useCart((s) => s.add)
  const scope = useBranchScope()
  const { data: items = [] } = useQuery({ ...listItemsOptions(scope.options), enabled: scope.ready })
  const menu = useMemo(() => menuById(items), [items])
  const { said: notNow, say, reset } = useNotNow()

  // A new order may be offered one again
  const empty = lines.length === 0
  useEffect(() => {
    if (empty) reset()
  }, [empty, reset])

  const preferences = useItemPreferences()
  const offer = notNow ? null : cartNudge(lines, menu, preferences)

  return (
    <AnimatePresence initial={false}>
      {offer && (
        <motion.div
          key={String(offer.id)}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className='overflow-hidden'
        >
          <div className='border-background/15 mt-2 flex items-center gap-3 rounded-2xl border border-dashed px-2 py-2'>
            <span className='bg-background/10 grid size-10 shrink-0 place-items-center overflow-hidden rounded-full'>
              <ItemPhoto src={offer.pictureUri ? itemPictureUrl(offer, 320) : null} />
            </span>
            <span className='min-w-0 flex-1'>
              <span className='text-note block truncate font-semibold'>
                {t('addSuggestion', { name: localized(offer.name) })}
              </span>
              <span className='text-caption block tabular-nums opacity-60'>{price(effectiveBasePrice(offer))}</span>
            </span>
            <button
              type='button'
              aria-label={t('notNow')}
              onClick={say}
              className='bg-background/10 grid size-8 place-items-center rounded-full'
            >
              <X className='size-3.5' />
            </button>
            <button
              type='button'
              aria-label={t('addSuggestion', { name: localized(offer.name) })}
              onClick={() => {
                const { customizations, unitPrice } = quickAddChoice(offer, preferences.get(Number(offer.id)))
                add({
                  productId: Number(offer.id),
                  nameEn: offer.name?.en ?? '',
                  nameAr: offer.name?.ar ?? '',
                  price: unitPrice,
                  pictureUrl: offer.pictureUri ? itemPictureUrl(offer, 320) : undefined,
                  quantity: 1,
                  customizations,
                  suggestion: 'CartNudge',
                })
              }}
              className='bg-primary text-primary-foreground grid size-8 place-items-center rounded-full'
            >
              <Plus className='size-4' />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
