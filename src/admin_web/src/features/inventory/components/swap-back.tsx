import { useQuery } from '@tanstack/react-query'
import { Undo2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { getStockItemReplacementOptions } from '../api/queries'
import { useInventoryActions } from '../use-inventory-actions'

/**
 * A retired item that "use another item instead" swapped out of recipes
 * goes back into them from its own page, long after the toast: every
 * recipe the swap changed and nobody edited since. Nothing shows otherwise.
 */
export function SwapBack({ stockItemId }: { stockItemId: number }) {
  const t = useT()
  const { undoReplace, isUndoingReplace } = useInventoryActions()
  const swapped = useQuery(getStockItemReplacementOptions({ path: { id: stockItemId } }))
  const count = toNumber(swapped.data?.recipes)
  if (count === 0) return null
  return (
    <Button
      variant='outline'
      disabled={isUndoingReplace}
      onClick={() => undoReplace(stockItemId).catch(() => undefined)}
      title={t('swapBackHint')}
    >
      {isUndoingReplace ? <Spinner /> : <Undo2 />}
      {t('swapBack', { count })}
    </Button>
  )
}
