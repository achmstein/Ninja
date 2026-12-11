import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { purgeEach } from '@/lib/empty-deleted'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { DeletedListSheet } from '@/components/deleted-list-sheet'
import { purgeItem, purgeItemMutation, restoreItemMutation } from '../api/mutations'
import { getDeletedItemsOptions, getDeletedItemsQueryKey, listItemsQueryKey } from '../api/queries'

/**
 * Menu items that were deleted: each comes back as it was, with its
 * options, pairings and recipe, or is removed for good.
 */
export function DeletedItemsSheet({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const deleted = useQuery(getDeletedItemsOptions())
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: getDeletedItemsQueryKey() })
    queryClient.invalidateQueries({ queryKey: listItemsQueryKey() })
  }
  const restore = useMutation({
    ...restoreItemMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('restored'))
    },
    onError: () => toast.error(t('failedToRestore')),
  })
  const purge = useMutation({
    ...purgeItemMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('deletedForGood'))
    },
    onError: () => toast.error(t('failedToDeleteItem')),
  })

  return (
    <DeletedListSheet
      open
      onOpenChange={onOpenChange}
      title={t('deletedItems')}
      isLoading={deleted.isLoading}
      isActing={restore.isPending || purge.isPending}
      rows={(deleted.data ?? []).map((item) => ({
        id: toNumber(item.id),
        name: localized(item.name),
        detail: localized(item.catalogTypeName),
        picture: item.pictureUri,
        deletedAt: item.deletedAt,
        deletedBy: item.deletedBy,
      }))}
      onRestore={(row) => restore.mutate({ path: { id: row.id } })}
      onPurge={(row) => purge.mutate({ path: { id: row.id } })}
      onEmpty={async (rows) => {
        const done = await purgeEach(
          rows.map((row) => row.id),
          (id) => purgeItem({ path: { id }, throwOnError: true })
        )
        refresh()
        if (done === rows.length) toast.success(t('deletedListEmptied', { count: done }))
        else toast.warning(t('deletedListPartlyEmptied', { count: done, total: rows.length }))
      }}
    />
  )
}
