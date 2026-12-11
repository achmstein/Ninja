import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2, Undo2 } from 'lucide-react'
import { allOf } from '@ninja/web-core/query-keys'
import { useLocalized, useT } from '@/lib/i18n'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { purgeKitchenStationMutation, restoreKitchenStationMutation } from '../api/mutations'
import {
  getKitchenStationsQueryKey,
  getRemovedKitchenStationsOptions,
  getRemovedKitchenStationsQueryKey,
} from '../api/queries'

/**
 * The stations removed from this branch's kitchen. Each is kept with its
 * printer and its categories, so one removed by mistake is put back; nothing
 * shows while there are none.
 */
export function RemovedStations({ branchId }: { branchId: number }) {
  const t = useT()
  // Deleting for good cannot be taken back, so it asks first
  const [purging, setPurging] = useState<{ id: number; name: string } | null>(null)
  const localized = useLocalized()
  const queryClient = useQueryClient()
  // Speaks for the branch the dialog was opened on, not the sidebar's
  const scope = { headers: { 'X-Branch-Id': String(branchId) } }
  const removed = useQuery(getRemovedKitchenStationsOptions({ ...scope }))
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: allOf(getRemovedKitchenStationsQueryKey) })
    queryClient.invalidateQueries({ queryKey: allOf(getKitchenStationsQueryKey) })
  }
  const restore = useMutation({
    ...restoreKitchenStationMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('restored'))
    },
    onError: (error) => toast.error(refusalOf(error) ?? t('failedToRestore')),
  })
  const purge = useMutation({
    ...purgeKitchenStationMutation(),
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
    <div className='mt-4 space-y-2 border-t pt-3'>
      <h4 className='text-muted-foreground text-sm font-medium'>{t('removedStations')}</h4>
      <ul className='space-y-1'>
        {rows.map((station) => (
          <li key={String(station.id)} className='flex items-center gap-2 text-sm'>
            <span className='min-w-0 flex-1 truncate'>{localized(station.name)}</span>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={busy}
              onClick={() => restore.mutate({ ...scope, path: { stationId: Number(station.id) } })}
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
              onClick={() => setPurging({ id: Number(station.id), name: localized(station.name) })}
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
          if (purging) purge.mutate({ ...scope, path: { stationId: purging.id } })
          setPurging(null)
        }}
      />
    </div>
  )
}
