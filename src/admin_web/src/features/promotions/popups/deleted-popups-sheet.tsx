import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { purgeEach } from '@/lib/empty-deleted'
import { useLocalized, useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { DeletedListSheet } from '@/components/deleted-list-sheet'
import { purgePromotion, purgePromotionMutation, restorePromotionMutation } from '../api/mutations'
import { listPromotionsOptions, listPromotionsQueryKey } from '../api/queries'

/** Popups that were deleted: each comes back as it was, picture and all, or is removed for good */
export function DeletedPopupsSheet({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const deleted = useQuery(listPromotionsOptions({ query: { deleted: true } }))
  const refresh = () => queryClient.invalidateQueries({ queryKey: listPromotionsQueryKey() })
  const restore = useMutation({
    ...restorePromotionMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('restored'))
    },
    onError: () => toast.error(t('failedToRestore')),
  })
  const purge = useMutation({
    ...purgePromotionMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('deletedForGood'))
    },
    onError: () => toast.error(t('failedToSavePromotion')),
  })

  return (
    <DeletedListSheet
      open
      onOpenChange={onOpenChange}
      title={t('deletedPromotions')}
      isLoading={deleted.isLoading}
      isActing={restore.isPending || purge.isPending}
      rows={(deleted.data ?? []).map((promotion) => ({
        id: toNumber(promotion.id),
        name: localized(promotion.headline),
        picture: promotion.pictureUri,
        deletedAt: promotion.deletedAt,
        deletedBy: promotion.deletedBy,
      }))}
      onRestore={(row) => restore.mutate({ path: { id: row.id } })}
      onPurge={(row) => purge.mutate({ path: { id: row.id } })}
      onEmpty={async (rows) => {
        const done = await purgeEach(
          rows.map((row) => row.id),
          (id) => purgePromotion({ path: { id }, throwOnError: true })
        )
        refresh()
        if (done === rows.length) toast.success(t('deletedListEmptied', { count: done }))
        else toast.warning(t('deletedListPartlyEmptied', { count: done, total: rows.length }))
      }}
    />
  )
}
