import { useRef } from 'react'
import type { RefObject } from 'react'
import type { CatalogItemDto } from '@ninja/api/catalog'
import { useLocalized, useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { useHandler } from '@/lib/use-handler'
import { useCart, type CartLine } from '@/features/order/public'
import { useItemPreferences } from './data/use-item-preferences'
import { canQuickAdd, quickAddChoice, TONE_CLASS } from './deck/deck-model'
import { type Flight } from './flights'
import { itemPictureUrl } from './item-picture'
import { type Tuning } from './menu-screen-store'
import type { MenuScreenStore } from './menu-screen-store'
import { cornerOf } from './photo-corner'
import { type TuneResult } from './tune'

/**
 * Putting items in the order from the menu: a photo lifting off where it is and flying into the tray,
 * a quick add with the customer's saved way of an item (or the item opened when something must be
 * chosen first), an item the open one goes well with, and the open item's own Add.
 */
export function useMenuAdding({
  store,
  target,
  reduced,
  canOrder,
}: {
  store: MenuScreenStore
  target: RefObject<HTMLDivElement | null>
  reduced: boolean | null
  canOrder: boolean
}) {
  const t = useT()
  const localized = useLocalized()
  const add = useCart((s) => s.add)
  const flightId = useRef(0)
  // The customer's saved way of each item: what a quick add puts in, and whether it may
  const preferences = useItemPreferences()
  const quickFor = (item: CatalogItemDto) => canQuickAdd(item, preferences.get(Number(item.id)))

  /** A photo lifts off where it is and flies into the tray; `land` runs as it gets there */
  const fly = useHandler((item: CatalogItemDto, from: HTMLElement | null, land: () => void) => {
    store.setState({ announce: t('ninjaAdded', { name: localized(item.name) }) })
    const to = target.current?.getBoundingClientRect()
    const box = from?.getBoundingClientRect()
    if (reduced || !to || !box || box.width === 0) {
      land()
      store.setState((s) => ({ bump: s.bump + 1 }))
      return
    }
    const flight: Flight = {
      id: ++flightId.current,
      from: { x: box.x, y: box.y, width: box.width, height: box.height },
      // The first thumbnail's slot
      to: { x: to.x, y: to.y, width: 44, height: 44 },
      src: item.pictureUri ? itemPictureUrl(item, 640) : null,
      toneClass: TONE_CLASS.primary,
      radius: cornerOf(from),
      land,
    }
    store.setState((s) => ({ flights: [...s.flights, flight] }))
  })

  const addLine = useHandler((item: CatalogItemDto, result: TuneResult, suggestion?: CartLine['suggestion']) =>
    add({
      productId: Number(item.id),
      nameEn: item.name?.en ?? '',
      nameAr: item.name?.ar ?? '',
      price: result.unitPrice,
      pictureUrl: item.pictureUri ? itemPictureUrl(item, 320) : undefined,
      quantity: result.quantity,
      specialInstructions: result.instructions || undefined,
      customizations: result.customizations,
      suggestion,
    })
  )

  // An item the open one goes well with: in with its defaults when nothing needs choosing, else open it in its place
  const onSuggest = useHandler((item: CatalogItemDto, photo: HTMLElement | null) => {
    if (!quickFor(item)) {
      store.setState({ tuning: { item, from: photo, suggestion: 'Pairing' } })
      return
    }
    navigator.vibrate?.(8)
    const { customizations, unitPrice } = quickAddChoice(item, preferences.get(Number(item.id)))
    fly(item, photo, () => addLine(item, { customizations, unitPrice, quantity: 1, instructions: '' }, 'Pairing'))
  })

  const openItem = useHandler((item: CatalogItemDto, from: HTMLElement | null) =>
    store.setState({ tuning: { item, from } })
  )

  const onQuickAdd = useHandler((item: CatalogItemDto, photo: HTMLElement | null) => {
    if (!canOrder) {
      toast.warning(t('orderingUnavailable'))
      return
    }
    if (item.isAvailable === false) {
      toast.warning(t('ninjaSoldOut', { name: localized(item.name) }))
      return
    }
    // Something to choose first: open it instead
    if (!quickFor(item)) {
      store.setState({ tuning: { item, from: photo } })
      return
    }
    navigator.vibrate?.(8)
    const { customizations, unitPrice } = quickAddChoice(item, preferences.get(Number(item.id)))
    fly(item, photo, () => addLine(item, { customizations, unitPrice, quantity: 1, instructions: '' }))
  })

  const addFromTune = useHandler((tuning: Tuning, result: TuneResult, photo: HTMLElement | null) => {
    // The photo itself goes to the tray: the open card lets go of it and fades,
    // rather than folding back into its card while a copy flies
    const item = tuning.item
    fly(item, photo, () => addLine(item, result, tuning.suggestion))
    store.setState({ tuning: { ...tuning, leaving: true } })
    requestAnimationFrame(() => afterThisFrame(() => store.setState({ tuning: null })))
  })

  return { quickFor, fly, onSuggest, openItem, onQuickAdd, addFromTune }
}

/**
 * Runs `fn` once the frame in progress has been painted. The store's updates render at once, so one
 * made in a frame callback would render before that frame's paint, where React state set there
 * rendered just after it; the one place that waits a frame on purpose (an added item's sheet letting go)
 * hands its update on to this, which keeps the frame between its two renders
 */
function afterThisFrame(fn: () => void) {
  window.setTimeout(fn, 0)
}
