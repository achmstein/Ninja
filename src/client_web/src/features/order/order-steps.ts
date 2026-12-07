import { useState } from 'react'

/**
 * The pages of the open order, one after the other in the one card: the order itself, signing in where
 * the customer has to, and where it is brought for a delivery. The last page's button sends it.
 */
export type OrderPage = 'order' | 'signIn' | 'address'

/** The pages this order goes through, in order: signing in (needed now, or already passed through), then the door */
export function pagesOf(needs: { signIn: boolean; address: boolean }, seen: ReadonlySet<OrderPage>): OrderPage[] {
  return [
    'order',
    ...(needs.signIn || seen.has('signIn') ? (['signIn'] as const) : []),
    ...(needs.address ? (['address'] as const) : []),
  ]
}

/** The page after this one, or null where this one sends the order */
export function nextPage(pages: readonly OrderPage[], page: OrderPage): Exclude<OrderPage, 'order'> | null {
  const at = pages.indexOf(page)
  const next = at < 0 ? undefined : pages[at + 1]
  // The order is always the first page: never the one after another
  return next && next !== 'order' ? next : null
}

/**
 * The open order's pages: which one shows, the track and how far along it is (1-based), what comes next,
 * and going forward or back (`dir`, for which way the pages slide). Opened again, it starts on the order;
 * `onward` (back from signing in, the order already looked over) opens it on the page after the order.
 */
export function useOrderPages(open: boolean, needs: { signIn: boolean; address: boolean }, onward = false) {
  const [path, setPath] = useState<OrderPage[]>(['order'])
  const [dir, setDir] = useState(1)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      const next = onward ? nextPage(pagesOf(needs, new Set()), 'order') : null
      setPath(next ? ['order', next] : ['order'])
      setDir(1)
    }
  }
  const pages = pagesOf(needs, new Set(path))
  // A page the order no longer goes through (switched to collecting) gives way to the order
  const page = pages.includes(path[path.length - 1]) ? path[path.length - 1] : 'order'
  const at = pages.indexOf(page) + 1
  return {
    page,
    pages,
    at,
    of: pages.length,
    next: nextPage(pages, page),
    dir,
    go: (to: OrderPage) => {
      setDir(1)
      setPath((p) => [...p, to])
    },
    back: () => {
      setDir(-1)
      setPath((p) => (p.length > 1 ? p.slice(0, -1) : p))
    },
  }
}

export type OrderPages = ReturnType<typeof useOrderPages>
