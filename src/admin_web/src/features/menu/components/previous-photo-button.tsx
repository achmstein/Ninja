import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Undo2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { restorePreviousItemPictureMutation } from '../api/mutations'
import { listItemsQueryKey } from '../api/queries'

/**
 * Replacing or removing a menu photo keeps the one before it. This puts it
 * back there and then; the two change places, so pressing again undoes it.
 */
export function PreviousPhotoButton({ itemId, disabled }: { itemId: number; disabled?: boolean }) {
  const t = useT()
  const queryClient = useQueryClient()
  const restore = useMutation({
    ...restorePreviousItemPictureMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listItemsQueryKey() })
      toast.success(t('previousPhotoBack'))
    },
    onError: () => toast.error(t('failedToRestore')),
  })

  return (
    <Button
      type='button'
      variant='ghost'
      size='sm'
      disabled={disabled || restore.isPending}
      onClick={() => restore.mutate({ path: { id: itemId } })}
    >
      <Undo2 />
      {t('bringBackPreviousPhoto')}
    </Button>
  )
}
