import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import type { CatalogItemDto } from '@ninja/api/catalog'
import type { Orderitem, OrderSummary } from '@ninja/api/ordering'
import { useBranchScope } from '@/lib/branch'
import { effectiveBasePrice, itemPictureUrl } from '@/features/menu/public'
import { getOrdersByUserOptions, listItemsOptions } from './api/queries'
import { useCart, type CartLine } from './cart'

/** How many of the customer's last orders are looked through for the usual one */
const LOOK_BACK = 20

/** What an order was: its items, their options and how many of each */
function signatureOf(order: OrderSummary): string {
  return (order.items ?? [])
    .map((i) => `${i.productId}|${[...(i.optionIds ?? [])].map(Number).sort().join(',')}|${i.units}`)
    .sort()
    .join('§')
}

/**
 * The customer's usual order: the one they have sent most often among their last orders (the same
 * items, options and counts), else the latest; one turned down does not count. Null for none.
 */
export function usualOrderOf(orders: readonly OrderSummary[]): OrderSummary | null {
  const kept = orders.filter((o) => o.status?.toLowerCase() !== 'cancelled' && (o.items?.length ?? 0) > 0)
  const counts = new Map<string, { n: number; order: OrderSummary }>()
  for (const order of kept) {
    const key = signatureOf(order)
    const seen = counts.get(key)
    // The newest of the same order stands for it
    if (!seen) counts.set(key, { n: 1, order })
    else {
      seen.n += 1
      if (Date.parse(order.date ?? '') > Date.parse(seen.order.date ?? '')) seen.order = order
    }
  }
  let best: { n: number; order: OrderSummary } | null = null
  for (const entry of counts.values()) {
    if (
      !best ||
      entry.n > best.n ||
      (entry.n === best.n && Date.parse(entry.order.date ?? '') > Date.parse(best.order.date ?? ''))
    )
      best = entry
  }
  return best?.order ?? null
}

/**
 * A past order's items as tray lines, at today's menu and prices. An item, or one of its options, no
 * longer on the menu or sold out is left out, and counted.
 */
export function linesFromOrder(
  items: readonly Orderitem[],
  menu: readonly CatalogItemDto[]
): { lines: CartLine[]; dropped: number } {
  const byId = new Map(menu.map((item) => [Number(item.id), item]))
  const lines: CartLine[] = []
  let dropped = 0
  for (const sold of items) {
    const item = byId.get(Number(sold.productId))
    if (!item || item.isAvailable === false || item.isOutOfStock) {
      dropped++
      continue
    }
    const wanted = (sold.optionIds ?? []).map(Number)
    const customizations = (item.customizations ?? []).flatMap((c) =>
      (c.options ?? [])
        .filter((o) => wanted.includes(Number(o.id)))
        .map((o) => ({
          customizationId: Number(c.id),
          customizationNameEn: c.name?.en ?? '',
          customizationNameAr: c.name?.ar ?? undefined,
          optionId: Number(o.id),
          optionNameEn: o.name?.en ?? '',
          optionNameAr: o.name?.ar ?? undefined,
          priceAdjustment: Number(o.priceAdjustment ?? 0),
          outOfStock: o.isOutOfStock === true,
        }))
    )
    if (customizations.length !== wanted.length || customizations.some((c) => c.outOfStock)) {
      dropped++
      continue
    }
    const price = effectiveBasePrice(item) + customizations.reduce((sum, c) => sum + c.priceAdjustment, 0)
    lines.push({
      productId: Number(item.id),
      nameEn: item.name?.en ?? '',
      nameAr: item.name?.ar ?? '',
      price: Math.round(price * 100) / 100,
      pictureUrl: item.pictureUri ? itemPictureUrl(item, 320) : undefined,
      quantity: Math.max(1, Number(sold.units ?? 1)),
      specialInstructions: sold.specialInstructions || undefined,
      customizations: customizations.map(({ outOfStock: _, ...c }) => c),
    })
  }
  return { lines, dropped }
}

/**
 * The usual order, for the dock's shortcut: whether there is one (a signed-in customer with orders), and
 * putting it in the tray. Says how many lines went in and how many could not.
 */
export function useUsualOrder() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const scope = useBranchScope()
  const { data } = useQuery({
    ...getOrdersByUserOptions({ query: { pageIndex: 0, pageSize: LOOK_BACK } }),
    enabled: auth.isAuthenticated,
    staleTime: 5 * 60_000,
  })
  const usual = usualOrderOf(data?.items ?? [])
  const add = async (): Promise<{ added: number; dropped: number }> => {
    if (!usual) return { added: 0, dropped: 0 }
    const menu = await queryClient.fetchQuery(listItemsOptions(scope.options))
    const { lines, dropped } = linesFromOrder(usual.items ?? [], menu)
    for (const line of lines) useCart.getState().add(line)
    return { added: lines.length, dropped }
  }
  return { available: usual != null, add }
}
