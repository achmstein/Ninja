import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Monitor, Printer, Trash2 } from 'lucide-react'
import { createPortal } from 'react-dom'
import { type KitchenStationView, type PrintConnectorView } from '@ninja/api/ordering'
import { Checkbox } from '@ninja/ui/checkbox'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@ninja/ui/select'
import { useLocalized, useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { SheetActions } from '@/components/entity-sheet'
import { Field, SwitchGroup, SwitchRow } from '@/components/field'
import {
  fromLocalizedValue,
  isBlank,
  LocalizedFields,
  LocalizedInput,
  toLocalizedValue,
  type LocalizedValue,
} from '@/components/localized-input'
import { FormFillButton, localizedFields, mergeLocalized } from '@/features/assistant/public'
import {
  createKitchenStationMutation,
  deleteKitchenStationMutation,
  testPrintKitchenStationMutation,
  updateKitchenStationMutation,
} from '../api/mutations'
import { getKitchenStationsQueryKey } from '../api/queries'
import { refusal } from './kitchen-dialog'

export function StationForm({
  branchId,
  station,
  stations,
  connectors,
  categoryName,
  onDone,
  fillSlot,
}: {
  branchId: number
  station: KitchenStationView | null
  stations: KitchenStationView[]
  connectors: PrintConnectorView[]
  categoryName: Map<number, string>
  onDone: () => void
  /** Where the sheet's header takes the form's "Fill in with AI" */
  fillSlot: HTMLElement | null
}) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const scope = { headers: { 'X-Branch-Id': String(branchId) } }

  const [name, setName] = useState<LocalizedValue>(() => toLocalizedValue(station?.name))
  const [categoryIds, setCategoryIds] = useState<number[]>(() => (station?.categoryIds ?? []).map(Number))
  const [showsOnScreen, setShowsOnScreen] = useState(station?.showsOnScreen ?? true)
  const [printsTickets, setPrintsTickets] = useState(station?.printsTickets ?? false)
  const [printerHost, setPrinterHost] = useState(station?.printerHost ?? '')
  const [printerPort, setPrinterPort] = useState(String(station?.printerPort ?? 9100))
  // Where the paper comes out: 'network' (an address any device in the shop
  // reaches) or `${connectorId}|${printerName}`, a printer Windows knows on
  // a paired connector
  const [target, setTarget] = useState(
    station?.connectorId != null && station.printerName ? `${station.connectorId}|${station.printerName}` : 'network'
  )
  const onConnector = target !== 'network'
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Which other station makes a category, so it is shown taken, not offered
  const takenBy = useMemo(() => {
    const map = new Map<number, string>()
    for (const other of stations) {
      if (station && Number(other.id) === Number(station.id)) continue
      for (const id of other.categoryIds ?? []) {
        map.set(Number(id), localized(other.name))
      }
    }
    return map
  }, [stations, station, localized])

  const refresh = () => queryClient.invalidateQueries({ queryKey: getKitchenStationsQueryKey() })

  const onError = (e: unknown) => {
    const reason = refusal(e)
    if (reason) setError(reason)
    else toast.error(t('failedToSaveStation'))
  }

  const saved = () => {
    refresh()
    toast.success(t('stationSaved'))
    onDone()
  }

  const create = useMutation({
    ...createKitchenStationMutation(),
    onSuccess: saved,
    onError,
  })
  const update = useMutation({
    ...updateKitchenStationMutation(),
    onSuccess: saved,
    onError,
  })
  const remove = useMutation({
    ...deleteKitchenStationMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('stationDeleted'))
      onDone()
    },
    onError: (e) => {
      setConfirmDelete(false)
      onError(e)
    },
  })
  const testPrint = useMutation({
    ...testPrintKitchenStationMutation(),
    onSuccess: () => toast.success(t('testTicketQueued')),
    onError,
  })

  const busy = create.isPending || update.isPending

  const toggleCategory = (id: number, on: boolean) =>
    setCategoryIds((ids) => (on ? [...ids, id] : ids.filter((c) => c !== id)))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isBlank(name)) {
      setError(t('nameIsRequired'))
      return
    }
    if (!showsOnScreen && !printsTickets) {
      setError(t('stationNeedsOutput'))
      return
    }
    if (printsTickets && !onConnector && !printerHost.trim()) {
      setError(t('printerAddressRequired'))
      return
    }
    setError('')

    const body = {
      name: fromLocalizedValue(name),
      categoryIds,
      showsOnScreen,
      printsTickets,
      printerHost: onConnector ? null : printerHost.trim() || null,
      printerPort: Number(printerPort) || 9100,
      connectorId: printsTickets && onConnector ? Number(target.split('|')[0]) : null,
      printerName: printsTickets && onConnector ? target.slice(target.indexOf('|') + 1) : null,
      displayOrder: station?.displayOrder ?? stations.length,
    }
    if (station) {
      update.mutate({
        ...scope,
        path: { stationId: Number(station.id) },
        body,
      })
    } else {
      create.mutate({ ...scope, body })
    }
  }

  const categories = [...categoryName.entries()]
  const makes = categoryIds
    .map((id) => categoryName.get(id))
    .filter(Boolean)
    .join(', ')

  return (
    <LocalizedFields>
      <form id='station-form' onSubmit={handleSubmit} className='space-y-4'>
        {/* Its name, in the other language or told from what it makes */}
        {fillSlot &&
          createPortal(
            <FormFillButton
              form='a kitchen station (where part of an order is made)'
              fields={[
                ...localizedFields('name', 'Name', name),
                // What it makes is only a hint, never filled
                ...(makes
                  ? [
                      {
                        key: 'makes',
                        label: 'Menu categories it makes',
                        type: 'text' as const,
                        value: makes,
                      },
                    ]
                  : []),
              ]}
              onFilled={(filled) => setName((prev) => mergeLocalized('name', prev, filled))}
            />,
            fillSlot
          )}
        <LocalizedInput id='station-name' label={t('name')} value={name} onChange={setName} autoFocus={!station} />

        <SwitchGroup>
          <SwitchRow
            title={
              <span className='flex items-center gap-2'>
                <Monitor className='h-4 w-4' />
                {t('stationShowsOnScreen')}
              </span>
            }
            checked={showsOnScreen}
            onCheckedChange={setShowsOnScreen}
          />
          <SwitchRow
            title={
              <span className='flex items-center gap-2'>
                <Printer className='h-4 w-4' />
                {t('stationPrintsTickets')}
              </span>
            }
            checked={printsTickets}
            onCheckedChange={setPrintsTickets}
          />
        </SwitchGroup>

        {printsTickets && (
          <Field label={t('printerTarget')} htmlFor='printer-target'>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger id='printer-target' className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='network'>{t('networkPrinter')}</SelectItem>
                {connectors.map((connector) => (
                  <SelectGroup key={String(connector.id)}>
                    <SelectLabel>{connector.name ?? ''}</SelectLabel>
                    {(connector.printers ?? []).map((printer) => (
                      <SelectItem key={printer} value={`${connector.id}|${printer}`}>
                        {printer}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
            {connectors.length === 0 && (
              <p className='text-muted-foreground text-xs'>{t('pairConnectorForWindowsPrinters')}</p>
            )}
          </Field>
        )}

        {printsTickets && !onConnector && (
          <div className='grid grid-cols-[1fr_6rem] gap-3'>
            <Field label={t('printerAddress')} htmlFor='printer-host'>
              <Input
                id='printer-host'
                dir='ltr'
                inputMode='decimal'
                placeholder='192.168.1.50'
                value={printerHost}
                onChange={(e) => setPrinterHost(e.target.value)}
              />
            </Field>
            <Field label={t('printerPort')} htmlFor='printer-port'>
              <Input
                id='printer-port'
                dir='ltr'
                inputMode='numeric'
                value={printerPort}
                onChange={(e) => setPrinterPort(e.target.value.replace(/\D/g, ''))}
              />
            </Field>
          </div>
        )}

        {/* What is saved, not what is being typed: the ticket goes to the
            printer the station has now */}
        {station?.printsTickets && (
          <div>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={testPrint.isPending}
              onClick={() =>
                testPrint.mutate({
                  ...scope,
                  path: { stationId: Number(station.id) },
                })
              }
            >
              {testPrint.isPending ? <Spinner /> : <Printer />}
              {t('sendTestTicket')}
            </Button>
          </div>
        )}

        <Field label={t('stationCategories')} hint={station?.isDefault ? t('defaultStationHint') : undefined}>
          <div className='grid max-h-48 grid-cols-2 gap-2 overflow-y-auto rounded-lg border p-3'>
            {categories.map(([id, label]) => {
              const owner = takenBy.get(id)
              return (
                <Label key={id} className='flex items-center gap-2 text-sm font-normal has-disabled:opacity-60'>
                  <Checkbox
                    checked={categoryIds.includes(id)}
                    disabled={owner != null}
                    onCheckedChange={(v) => toggleCategory(id, v === true)}
                  />
                  <span className='truncate'>{label}</span>
                  {owner && (
                    <span className='text-muted-foreground truncate text-xs'>
                      {t('categoryTakenBy', { station: owner })}
                    </span>
                  )}
                </Label>
              )
            })}
          </div>
        </Field>

        {error && <p className='text-destructive text-sm'>{error}</p>}

        {station && !station.isDefault && (
          <SheetActions side='start'>
            <Button
              type='button'
              variant='ghost'
              className='text-destructive hover:text-destructive'
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 />
              {t('deleteStation')}
            </Button>
          </SheetActions>
        )}
        <SheetActions>
          <Button type='button' variant='outline' onClick={onDone}>
            {t('cancel')}
          </Button>
          <Button type='submit' form='station-form' disabled={busy}>
            {busy && <Spinner />}
            {t('save')}
          </Button>
        </SheetActions>
      </form>

      {station && (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={t('deleteStation')}
          desc={`${t('deleteItemConfirmation', { name: localized(station.name) })} ${t('cannotBeUndone')}`}
          destructive
          confirmText={t('delete')}
          isLoading={remove.isPending}
          handleConfirm={() =>
            remove.mutate({
              ...scope,
              path: { stationId: Number(station.id) },
            })
          }
        />
      )}
    </LocalizedFields>
  )
}
