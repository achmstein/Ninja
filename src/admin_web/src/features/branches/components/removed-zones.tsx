import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2, Undo2 } from 'lucide-react'
import { type DeliveryZoneResponse } from '@ninja/api/tenant'
import { allOf } from '@ninja/web-core/query-keys'
import { useLocalized, useT } from '@/lib/i18n'
import { formatEgp } from '@/lib/money'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { purgeDeliveryZoneMutation, restoreDeliveryZoneMutation } from '../api/mutations'
import {
  getDeliveryZonesQueryKey,
  getRemovedDeliveryZonesOptions,
  getRemovedDeliveryZonesQueryKey,
} from '../api/queries'

/**
 * The areas taken off this branch's list. Each is kept with its fee and its
 * shape, so one removed by mistake is put back; nothing shows while there
 * are none.
 */
export function RemovedZones({
  branchId,
  onRestored,
}: {
  branchId: number
  /** The area is back on the server's list: the form adds it to what is being edited */
  onRestored: (zone: DeliveryZoneResponse) => void
}) {
  const t = useT()
  // Deleting for good cannot be taken back, so it asks first
  const [purging, setPurging] = useState<{ id: number; name: string } | null>(null)
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const removed = useQuery(getRemovedDeliveryZonesOptions({ path: { branchId } }))
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: allOf(getRemovedDeliveryZonesQueryKey) })
    queryClient.invalidateQueries({ queryKey: allOf(getDeliveryZonesQueryKey) })
  }
  const restore = useMutation({
    ...restoreDeliveryZoneMutation(),
    onSuccess: (list, variables) => {
      const zone = list.find((z) => Number(z.id) === variables.path.zoneId)
      if (zone) onRestored(zone)
      refresh()
      toast.success(t('restored'))
    },
    onError: (error) => toast.error(refusalOf(error) ?? t('failedToRestore')),
  })
  const purge = useMutation({
    ...purgeDeliveryZoneMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('deletedForGood'))
    },
    onError: () => toast.error(t('somethingWentWrong')),
  })

  const rows = removed.data ?? []
  if (rows.length === 0) return null
  const busy = restore.isPending || purge.isPending

  return (
    <div className='space-y-2 border-t pt-3'>
      <h4 className='text-muted-foreground text-sm font-medium'>{t('removedAreas')}</h4>
      <ul className='space-y-1'>
        {rows.map((zone) => (
          <li key={String(zone.id)} className='flex items-center gap-2 text-sm'>
            <span className='min-w-0 flex-1 truncate'>
              {localized(zone.name)}
              <span className='text-muted-foreground tabular-nums'> · {formatEgp(zone.fee)}</span>
            </span>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={busy}
              onClick={() => restore.mutate({ path: { branchId, zoneId: Number(zone.id) } })}
            >
              <Undo2 />
              {t('restore')}
            </Button>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className='text-destructive hover:text-destructive'
              aria-label={t('deleteForGood')}
              title={t('deleteForGood')}
              disabled={busy}
              onClick={() => setPurging({ id: Number(zone.id), name: localized(zone.name) })}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={purging != null}
        onOpenChange={(open) => !open && setPurging(null)}
        destructive
        title={t('deleteForGoodQuestion', { name: purging?.name ?? '' })}
        desc={t('cannotBeUndone')}
        confirmText={t('deleteForGood')}
        isLoading={purge.isPending}
        handleConfirm={() => {
          if (purging) purge.mutate({ path: { branchId, zoneId: purging.id } })
          setPurging(null)
        }}
      />
    </div>
  )
}
