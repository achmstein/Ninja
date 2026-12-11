import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { DeletedListSheet } from '@/components/deleted-list-sheet'
import { purgePromoMutation, restorePromoMutation } from '../api/mutations'
import { listPromosOptions, listPromosQueryKey } from '../api/queries'

/** Promo codes that were deleted: each comes back with its use count, or is removed for good */
export function DeletedCodesSheet({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const t = useT()
  const queryClient = useQueryClient()
  const deleted = useQuery(listPromosOptions({ query: { deleted: true } }))
  const refresh = () => queryClient.invalidateQueries({ queryKey: listPromosQueryKey() })
  const restore = useMutation({
    ...restorePromoMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('restored'))
    },
    onError: () => toast.error(t('failedToRestore')),
  })
  const purge = useMutation({
    ...purgePromoMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('deletedForGood'))
    },
    onError: () => toast.error(t('failedToSavePromo')),
  })

  return (
    <DeletedListSheet
      open
      onOpenChange={onOpenChange}
      title={t('deletedPromoCodes')}
      isLoading={deleted.isLoading}
      isActing={restore.isPending || purge.isPending}
      rows={(deleted.data ?? []).map((promo) => ({
        id: toNumber(promo.id),
        name: promo.code ?? '',
        detail: t('promoUsedTimes', { count: toNumber(promo.uses) }),
        deletedAt: promo.deletedAt,
        deletedBy: promo.deletedBy,
      }))}
      onRestore={(row) => restore.mutate({ path: { id: row.id } })}
      onPurge={(row) => purge.mutate({ path: { id: row.id } })}
    />
  )
}
