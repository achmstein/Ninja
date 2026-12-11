import { useMemo, useState } from 'react'
import { AxiosError } from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, ChefHat, Monitor, Pencil, Plus, Printer } from 'lucide-react'
import { type KitchenStationView } from '@ninja/api/ordering'
import { type BranchResponse } from '@ninja/api/tenant'
import { useLocalized, useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EntitySheet, SheetActions } from '@/components/entity-sheet'
import { updateKitchenStation } from '../api/mutations'
import {
  getKitchenStationsOptions,
  getKitchenStationsQueryKey,
  getPrintConnectorsOptions,
  listCategoriesOptions,
} from '../api/queries'
import { PrintConnectors } from './print-connectors'
import { RemovedStations } from './removed-stations'
import { StationForm } from './station-form'

interface KitchenDialogProps {
  branch: BranchResponse | null
  onOpenChange: (open: boolean) => void
}

/** Ordering answers a refused station with the reason as a bare string. */
export const refusal = (error: unknown) =>
  error instanceof AxiosError && typeof error.response?.data === 'string' ? error.response.data : null

/**
 * A branch's kitchen: its stations, the menu categories each one makes, and
 * how each hears about its part — a kitchen screen, a printer, or both. The
 * default station makes whatever no other station claims.
 */
export function KitchenDialog({ branch, onOpenChange }: KitchenDialogProps) {
  const t = useT()
  const localized = useLocalized()
  const branchId = Number(branch?.id ?? 0)
  // This dialog speaks for the branch it was opened on, not the sidebar's
  const scope = { headers: { 'X-Branch-Id': String(branchId) } }
  const [editing, setEditing] = useState<KitchenStationView | 'new' | null>(null)
  // The station form owns its fields; its "Fill in with AI" is drawn into the header
  const [fillSlot, setFillSlot] = useState<HTMLElement | null>(null)

  const stationsQuery = useQuery({
    ...getKitchenStationsOptions({
      ...scope,
    }),
    enabled: branch != null,
  })
  const stations = stationsQuery.data ?? []

  const connectorsQuery = useQuery({
    ...getPrintConnectorsOptions({
      ...scope,
    }),
    enabled: branch != null,
    // Online/offline is worth keeping current while the dialog is open
    refetchInterval: 15_000,
  })
  const connectors = connectorsQuery.data ?? []

  const categoriesQuery = useQuery(listCategoriesOptions())
  const categoryName = useMemo(() => {
    const names = new Map<number, string>()
    for (const c of categoriesQuery.data ?? []) {
      names.set(Number(c.id), localized(c.name))
    }
    return names
  }, [categoriesQuery.data, localized])

  const close = (open: boolean) => {
    if (!open) setEditing(null)
    onOpenChange(open)
  }

  // Moving a station renumbers the list as it now reads, so the kitchen
  // screens' picker and the tills show it in the same order
  const queryClient = useQueryClient()
  const reorder = useMutation({
    mutationFn: async ({ from, to }: { from: number; to: number }) => {
      const next = [...stations]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      for (const [index, station] of next.entries()) {
        if (Number(station.displayOrder) === index) continue
        await updateKitchenStation({
          ...scope,
          path: { stationId: Number(station.id) },
          body: {
            name: station.name ?? { en: '' },
            categoryIds: station.categoryIds ?? [],
            showsOnScreen: station.showsOnScreen ?? false,
            printsTickets: station.printsTickets ?? false,
            printerHost: station.printerHost ?? null,
            printerPort: Number(station.printerPort ?? 9100),
            connectorId: station.connectorId == null ? null : Number(station.connectorId),
            printerName: station.printerName ?? null,
            displayOrder: index,
          },
          throwOnError: true,
        })
      }
    },
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: getKitchenStationsQueryKey(),
      }),
    onError: (e) => toast.error(refusal(e) ?? t('failedToSaveStation')),
  })

  return (
    <EntitySheet
      open={branch != null}
      onOpenChange={close}
      title={
        <span className='flex items-center gap-2'>
          <ChefHat className='h-5 w-5' />
          {editing === 'new' ? t('addStation') : editing ? t('editStation') : t('kitchenStations')}
        </span>
      }
      subtitle={editing == null ? t('kitchenStationsHint') : undefined}
      headerAction={<div ref={setFillSlot} className='contents' />}
    >
      {editing != null ? (
        <StationForm
          key={editing === 'new' ? 'new' : String(editing.id)}
          branchId={branchId}
          station={editing === 'new' ? null : editing}
          stations={stations}
          connectors={connectors}
          categoryName={categoryName}
          onDone={() => setEditing(null)}
          fillSlot={fillSlot}
        />
      ) : stationsQuery.isLoading ? (
        <div className='space-y-2'>
          <Skeleton className='h-16' />
          <Skeleton className='h-16' />
        </div>
      ) : (
        <>
          <ul className='divide-y rounded-lg border'>
            {stations.map((station, index) => (
              <li key={String(station.id)} className='flex items-start justify-between gap-3 p-3'>
                <div className='min-w-0 space-y-1'>
                  <div className='flex items-center gap-2'>
                    <span className='text-sm font-medium'>{localized(station.name)}</span>
                    {station.isDefault && <Badge variant='secondary'>{t('defaultStation')}</Badge>}
                  </div>
                  <div className='text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs'>
                    {station.showsOnScreen && (
                      <span className='flex items-center gap-1'>
                        <Monitor className='h-3.5 w-3.5' />
                        {t('stationShowsOnScreen')}
                      </span>
                    )}
                    {station.printsTickets && (
                      <span className='flex items-center gap-1' dir='ltr'>
                        <Printer className='h-3.5 w-3.5' />
                        {station.printerName
                          ? `${station.printerName} · ${
                              connectors.find((c) => Number(c.id) === Number(station.connectorId))?.name ?? ''
                            }`
                          : `${station.printerHost}:${String(station.printerPort)}`}
                      </span>
                    )}
                  </div>
                  <div className='text-muted-foreground text-xs'>
                    {station.isDefault && (station.categoryIds ?? []).length === 0
                      ? t('defaultStationHint')
                      : (station.categoryIds ?? []).map((id) => categoryName.get(Number(id)) ?? `#${id}`).join(' · ')}
                  </div>
                </div>
                <div className='flex shrink-0 items-center'>
                  <Button
                    variant='ghost'
                    size='icon'
                    aria-label={t('moveUp')}
                    disabled={index === 0 || reorder.isPending}
                    onClick={() => reorder.mutate({ from: index, to: index - 1 })}
                  >
                    <ArrowUp className='h-4 w-4' />
                  </Button>
                  <Button
                    variant='ghost'
                    size='icon'
                    aria-label={t('moveDown')}
                    disabled={index === stations.length - 1 || reorder.isPending}
                    onClick={() => reorder.mutate({ from: index, to: index + 1 })}
                  >
                    <ArrowDown className='h-4 w-4' />
                  </Button>
                  <Button variant='ghost' size='icon' aria-label={t('editStation')} onClick={() => setEditing(station)}>
                    <Pencil className='h-4 w-4' />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <SheetActions>
            <Button onClick={() => setEditing('new')}>
              <Plus />
              {t('addStation')}
            </Button>
          </SheetActions>
          <RemovedStations branchId={branchId} />
          <PrintConnectors branchId={branchId} connectors={connectors} />
        </>
      )}
    </EntitySheet>
  )
}
