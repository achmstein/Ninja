import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Undo2 } from 'lucide-react'
import { allOf } from '@ninja/web-core/query-keys'
import { useLocalized, useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { restoreCustomizationMutation } from '../api/mutations'
import {
  getDeletedCustomizationsOptions,
  getDeletedCustomizationsQueryKey,
  getItemCustomizationsQueryKey,
  listItemsQueryKey,
} from '../api/queries'

/**
 * The choices removed from this item, kept with their options: one removed
 * by mistake is put back here after its toast has gone. Nothing shows when
 * none was removed.
 */
export function RemovedChoices({ itemId }: { itemId: number }) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const removed = useQuery(getDeletedCustomizationsOptions({ path: { id: itemId } }))
  const putBack = useMutation({
    ...restoreCustomizationMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: allOf(getItemCustomizationsQueryKey) })
      queryClient.invalidateQueries({ queryKey: allOf(getDeletedCustomizationsQueryKey) })
      queryClient.invalidateQueries({ queryKey: listItemsQueryKey() })
      toast.success(t('restored'))
    },
    onError: () => toast.error(t('failedToRestore')),
  })

  const groups = removed.data ?? []
  if (groups.length === 0) return null
  return (
    <div className='mt-4 border-t pt-3'>
      <div className='text-muted-foreground mb-1 text-xs font-medium'>{t('removedChoices')}</div>
      <ul>
        {groups.map((group) => (
          <li key={String(group.id)} className='flex items-center gap-3 py-1.5 text-sm'>
            <div className='min-w-0 flex-1'>
              <div className='truncate'>{localized(group.name)}</div>
              <div className='text-muted-foreground truncate text-xs'>
                {(group.options ?? []).map((o) => localized(o.name)).join(', ')}
              </div>
            </div>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              disabled={putBack.isPending}
              onClick={() => putBack.mutate({ path: { id: itemId, customizationId: Number(group.id) } })}
            >
              <Undo2 />
              {t('putChoiceBack')}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
