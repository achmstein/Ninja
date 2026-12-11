import { lazy, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MapPinned, Plus } from 'lucide-react'
import { type BranchResponse, type DeliveryZoneResponse } from '@ninja/api/tenant'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { allOf } from '@ninja/web-core/query-keys'
import { useLocalized, useT } from '@/lib/i18n'
import { areaOf, type LatLng } from '@/lib/maps'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ErrorState } from '@/components/error-state'
import { isBlank, LocalizedFields, toLocalizedValue } from '@/components/localized-input'
import { setDeliveryZonesMutation } from '../api/mutations'
import { getDeliveryZonesOptions, getDeliveryZonesQueryKey } from '../api/queries'
import {
  MAX_ZONES,
  parseDeliveryZones,
  type ZoneErrors,
  type ZoneInput,
  type ZoneShapeProblem,
} from '../delivery-zones'
import { ZoneRow } from './delivery-zone-row'
import { RemovedZones } from './removed-zones'

/** The map an area is drawn on, with terra-draw and the map library, in a chunk of its own */
export const DeliveryAreaMap = lazy(() => import('./delivery-area-map'))

export const NAME_PROBLEM_TEXT = {
  required: 'nameIsRequired',
  tooLong: 'deliveryZoneNameTooLong',
  duplicate: 'deliveryZoneNameDuplicate',
} as const

export const SHAPE_PROBLEM_TEXT = {
  tooFew: 'deliveryAreaTooFew',
  tooMany: 'deliveryAreaTooMany',
  crosses: 'deliveryAreaCrosses',
  tooFar: 'deliveryAreaTooFar',
  needsLocation: 'deliveryAreaNeedsLocation',
} as const satisfies Record<ZoneShapeProblem, string>

/** A row of the list: the area as typed, and a key that follows it as it moves */
export type Row = ZoneInput & { key: string }

interface DeliveryZonesDialogProps {
  branch: BranchResponse | null
  onOpenChange: (open: boolean) => void
}

const asText = (value: number | string | null | undefined) => (value == null ? '' : String(Number(value)))

const rowOf = (zone: DeliveryZoneResponse): Row => ({
  key: `saved-${zone.id}`,
  id: Number(zone.id),
  name: toLocalizedValue(zone.name),
  // A fee of nothing reads as the empty field its placeholder fills
  fee: Number(zone.fee) === 0 ? '' : asText(zone.fee),
  minimum: asText(zone.minimumOrder),
  minutes: asText(zone.etaMinutes),
  isOn: zone.isOn,
  shape: areaOf(zone.shape),
})

/**
 * A branch's named delivery areas, the way people here say where they live:
 * each with its own fee, and when the owner wants them a minimum order, about
 * how many minutes it takes, a switch to stop delivering there for a while and
 * its shape on the map. The list is saved whole, in its order: where two drawn
 * shapes overlap, the earlier one decides. Everywhere else the branch's own
 * reach and fee hold.
 */
export function DeliveryZonesDialog({ branch, onOpenChange }: DeliveryZonesDialogProps) {
  const t = useT()
  const branchId = Number(branch?.id ?? 0)
  const zonesQuery = useQuery({
    ...getDeliveryZonesOptions({ path: { branchId } }),
    enabled: branch != null,
  })

  return (
    <Dialog open={branch != null} onOpenChange={onOpenChange}>
      <DialogContent className='flex max-h-[92dvh] flex-col sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <MapPinned className='h-5 w-5' />
            {t('deliveryZonesTitle')}
          </DialogTitle>
          <DialogDescription>{t('deliveryZonesHint')}</DialogDescription>
        </DialogHeader>
        {branch &&
          (zonesQuery.isError ? (
            <ErrorState size='section' error={zonesQuery.error} onRetry={zonesQuery.refetch} />
          ) : zonesQuery.data ? (
            <ZonesForm
              key={String(branch.id)}
              branch={branch}
              saved={zonesQuery.data}
              onClose={() => onOpenChange(false)}
            />
          ) : (
            <div className='space-y-2 py-2'>
              <Skeleton className='h-14' />
              <Skeleton className='h-14' />
            </div>
          ))}
      </DialogContent>
    </Dialog>
  )
}

function ZonesForm({
  branch,
  saved,
  onClose,
}: {
  branch: BranchResponse
  /** The list as it was when the dialog opened; what is typed after is the form's own */
  saved: DeliveryZoneResponse[]
  onClose: () => void
}) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const [rows, setRows] = useState<Row[]>(() => saved.map(rowOf))
  // One area is open at a time, so the list stays a list on a phone
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [addedKey, setAddedKey] = useState<string | null>(null)
  const [drawingKey, setDrawingKey] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Row | null>(null)
  const [tried, setTried] = useState(false)
  // Why the server would not keep the list, in its own words
  const [refusal, setRefusal] = useState('')
  const added = useRef(0)

  const centre: LatLng | null =
    branch.latitude != null && branch.longitude != null
      ? { lat: Number(branch.latitude), lng: Number(branch.longitude) }
      : null
  // The branch's own distance, faintly on the map, unless its own drawn area decides instead
  const radiusKm = (branch.deliveryArea?.length ?? 0) >= 3 ? 0 : Number(branch.deliveryRadiusKm ?? 0)

  const parsed = parseDeliveryZones(rows, centre)
  const errors: ZoneErrors[] = tried && !parsed.ok ? parsed.errors : []
  const tooMany = rows.length > MAX_ZONES

  const save = useMutation({
    ...setDeliveryZonesMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: allOf(getDeliveryZonesQueryKey) })
      toast.success(t('deliveryZonesSaved'))
      onClose()
    },
    onError: (error) => {
      const detail =
        error.response?.status === 400 ? (error.response.data as { detail?: string } | undefined)?.detail : undefined
      if (detail) setRefusal(detail)
      else toast.error(t('deliveryZonesSaveFailed'))
    },
  })

  const open = (key: string | null) => {
    setOpenKey(key)
    setDrawingKey(null)
  }

  const change = (key: string, next: Partial<ZoneInput>) => {
    setRows((list) => list.map((r) => (r.key === key ? { ...r, ...next } : r)))
    setRefusal('')
  }

  const add = () => {
    added.current += 1
    const key = `new-${added.current}`
    setRows((list) => [
      ...list,
      {
        key,
        id: null,
        name: { en: '', ar: '' },
        fee: '',
        minimum: '',
        minutes: '',
        isOn: true,
        shape: null,
      },
    ])
    setAddedKey(key)
    open(key)
  }

  const move = (index: number, by: -1 | 1) => {
    setRows((list) => {
      const next = [...list]
      const [moved] = next.splice(index, 1)
      next.splice(index + by, 0, moved)
      return next
    })
    setRefusal('')
  }

  const remove = (row: Row) => {
    setRows((list) => list.filter((r) => r.key !== row.key))
    if (openKey === row.key) open(null)
    setRemoving(null)
    setRefusal('')
  }

  // An area just added and still empty has nothing to lose: it goes without asking
  const askRemove = (row: Row) => (row.id == null && isBlank(row.name) && !row.shape ? remove(row) : setRemoving(row))

  const submit = () => {
    setTried(true)
    setRefusal('')
    if (!parsed.ok) {
      const wrong = parsed.errors.findIndex((e) => Object.keys(e).length > 0)
      if (wrong >= 0) open(rows[wrong].key)
      return
    }
    save.mutate({ path: { branchId: Number(branch.id) }, body: parsed.value })
  }

  return (
    <LocalizedFields>
      <div className='-mx-6 min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-1'>
        {rows.length === 0 ? (
          <p className='text-muted-foreground rounded-xl border border-dashed px-4 py-6 text-center text-sm'>
            {t('deliveryZonesEmpty')}
          </p>
        ) : (
          <ul className='divide-border/60 divide-y rounded-xl border'>
            {rows.map((row, index) => (
              <ZoneRow
                key={row.key}
                row={row}
                index={index}
                count={rows.length}
                open={openKey === row.key}
                drawing={drawingKey === row.key}
                focusName={addedKey === row.key}
                errors={errors[index] ?? {}}
                centre={centre}
                radiusKm={radiusKm}
                onToggle={() => open(openKey === row.key ? null : row.key)}
                onChange={(next) => change(row.key, next)}
                onDraw={() => setDrawingKey(row.key)}
                onMove={(by) => move(index, by)}
                onRemove={() => askRemove(row)}
              />
            ))}
          </ul>
        )}
        <Button type='button' variant='outline' size='sm' disabled={rows.length >= MAX_ZONES} onClick={add}>
          <Plus />
          {t('deliveryZoneAdd')}
        </Button>
        <RemovedZones
          branchId={Number(branch.id)}
          onRestored={(zone) =>
            setRows((list) => (list.some((r) => r.id === Number(zone.id)) ? list : [...list, rowOf(zone)]))
          }
        />
        {(tooMany || refusal) && (
          <p role='alert' className='text-destructive text-sm'>
            {refusal || t('deliveryZonesTooMany')}
          </p>
        )}
      </div>

      <DialogFooter>
        <Button type='button' variant='outline' onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button onClick={submit} disabled={save.isPending}>
          {save.isPending && <Spinner />}
          {t('save')}
        </Button>
      </DialogFooter>

      <ConfirmDialog
        open={removing != null}
        onOpenChange={(o) => {
          if (!o) setRemoving(null)
        }}
        title={t('deliveryZoneRemoveConfirm', {
          name: removing ? localized(removing.name) || t('deliveryZoneNew') : '',
        })}
        desc={t('deliveryZoneRemoveHint')}
        confirmText={t('remove')}
        destructive
        handleConfirm={() => removing && remove(removing)}
      />
    </LocalizedFields>
  )
}
