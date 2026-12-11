import { useQuery } from '@tanstack/react-query'
import { Undo2 } from 'lucide-react'
import { useLocale, useT } from '@/lib/i18n'
import { formatWhen } from '@/lib/when'
import { Button } from '@/components/ui/button'
import { getPreviousRecipeOptions } from '../api/queries'
import { useInventoryActions } from '../use-inventory-actions'

/**
 * The way back from a recipe changed or removed by mistake: who changed it
 * last and when, and one button for the recipe as it was before. Nothing
 * shows while no earlier version is kept. Bringing back keeps the current
 * one in its turn, so the same button undoes it.
 */
export function PreviousRecipe({ catalogItemId }: { catalogItemId: number }) {
  const t = useT()
  const locale = useLocale()
  const { bringBackRecipe, isBringingBack } = useInventoryActions()
  const { data: previous } = useQuery(getPreviousRecipeOptions({ path: { catalogItemId } }))

  if (!previous?.savedAt) return null

  return (
    <div className='text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs'>
      <span>
        {t('previousRecipeKept', { when: formatWhen(previous.savedAt, 'dateTime', locale, t), by: previous.savedBy })}
      </span>
      <Button
        type='button'
        variant='ghost'
        size='sm'
        className='h-7 gap-1.5 px-1.5'
        disabled={isBringingBack}
        onClick={() =>
          bringBackRecipe(catalogItemId).catch(() => {
            // toasted by useInventoryActions
          })
        }
      >
        <Undo2 className='h-3 w-3' />
        {t('bringBackRecipe')}
      </Button>
    </div>
  )
}
