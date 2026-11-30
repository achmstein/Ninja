import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useBranchScope, useSelectedBranch } from '@/lib/branch'
import { useCart } from '@/features/order/public'
import { getItemOptions } from './api/queries'
import { itemPictureUrl } from './components/item-picture'
import type { TuneResult } from './components/tune'

/**
 * An item by its link, as any theme draws it: the item as this branch has it (its price, cached per
 * branch like the menu), whether the branch takes orders now, and what adding it and closing do.
 * Added, or closed, it goes back to the menu, where the tray has it.
 */
export function useItemPage(itemId: number) {
  const navigate = useNavigate()
  const addToCart = useCart((s) => s.add)
  // As the menu: a branch that has paused ordering shows the item but will not add it
  const canOrder = useSelectedBranch()?.isOrderingEnabled ?? true
  const scope = useBranchScope()
  const { data: item, isLoading } = useQuery({
    ...getItemOptions({ path: { id: itemId }, ...scope.options }),
    enabled: scope.ready,
  })
  const close = () => navigate({ to: '/' })
  const add = (result: TuneResult) => {
    if (!item) return
    addToCart({
      productId: Number(item.id),
      nameEn: item.name?.en ?? '',
      nameAr: item.name?.ar ?? '',
      price: result.unitPrice,
      pictureUrl: item.pictureUri ? itemPictureUrl(item, 320) : undefined,
      quantity: result.quantity,
      specialInstructions: result.instructions || undefined,
      customizations: result.customizations,
    })
    close()
  }
  return { item, isLoading: isLoading || !scope.ready, canOrder, add, close }
}

export type ItemPage = ReturnType<typeof useItemPage>
