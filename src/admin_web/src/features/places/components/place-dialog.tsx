import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { Label } from '@ninja/ui/label'
import { useFeatures } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group'
import { Spinner } from '@/components/ui/spinner'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { EntitySheet } from '@/components/entity-sheet'
import { Field, SwitchRow } from '@/components/field'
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
  createPlaceMutation,
  reclassifyPlaceMutation,
  setPlaceReservableMutation,
  setPlaceTariffMutation,
  updatePlaceMutation,
} from '../api/mutations'
import { listPlacesQueryKey } from '../api/queries'
import { PLACE_ROOM, placeKindKey, placeKinds, tariffOptions } from '../status'
import { problemDetail } from '../use-places'
import { PlaceBranchField } from './place-branch-field'
import {
  DEFAULT_ROUNDING,
  type OptionDraft,
  type PlaceDialogProps,
  ROUNDING_CHOICES,
  defaultOptions,
  draft,
  tariffKey,
  toTariff,
} from './place-dialog-parts'
import { PlaceKindIcon } from './place-kind-icon'

/**
 * One form for every kind of place, top to bottom in the order the admin
 * thinks: what it is, what it is called, and whether time is charged —
 * with the rates as a plain list of name and price, the code derived from
 * the name, and the rounding as a choice rather than a number. Mounted only
 * while open, so the fields always start from the current place without
 * syncing state in an effect. The kind and the branch can be put right
 * only while the place has never been used.
 */
export function PlaceDialog({ place, places, open, onOpenChange }: PlaceDialogProps) {
  const t = useT()
  const queryClient = useQueryClient()
  const features = useFeatures()
  const isEditing = place !== null

  const [kind, setKind] = useState<number>(() => Number(place?.kind ?? PLACE_ROOM))
  const [branchId, setBranchId] = useState<number>(() => Number(place?.branchId ?? 0))
  const [name, setName] = useState<LocalizedValue>(() => toLocalizedValue(place?.name))
  const [description, setDescription] = useState<LocalizedValue>(() => toLocalizedValue(place?.description))
  // With the clock or the bookings off (not in the plan, or switched off on
  // the brand page) their switches are not shown: a new place starts without
  // them, an existing one keeps what it has, since nothing about the rate or
  // the bookings is sent unless the owner changed it here
  const [timed, setTimed] = useState(() =>
    place ? Boolean(place.isTimed) : kind === PLACE_ROOM && features.timeBilling
  )
  // Whether customers can book it: on by default with a clock, the
  // owner's call without one (a restaurant books tables, a café does not)
  const [reservable, setReservable] = useState(() =>
    place ? Boolean(place.reservable) : kind === PLACE_ROOM && features.reservations
  )
  const [reservableTouched, setReservableTouched] = useState(false)
  const [options, setOptions] = useState<OptionDraft[]>(() =>
    place?.tariff
      ? tariffOptions(place.tariff).map((o) => draft(o.code ?? '', toLocalizedValue(o.name), o.hourlyRate))
      : defaultOptions(kind, places)
  )
  const [rounding, setRounding] = useState(() => Number(place?.tariff?.roundingMinutes ?? DEFAULT_ROUNDING))

  const create = useMutation(createPlaceMutation())
  const update = useMutation(updatePlaceMutation())
  const reclassify = useMutation(reclassifyPlaceMutation())
  const setTariff = useMutation(setPlaceTariffMutation())
  const setReservableFlag = useMutation(setPlaceReservableMutation())
  const isSaving = create.isPending || update.isPending || setTariff.isPending || setReservableFlag.isPending

  const tariff = timed ? toTariff(options, rounding) : null
  const canSave = !isBlank(name) && (!timed || tariff !== null)

  const originalTariff = tariffKey(
    place?.tariff
      ? {
          options: tariffOptions(place.tariff).map((o) => ({
            code: o.code ?? '',
            name: fromLocalizedValue(toLocalizedValue(o.name)),
            hourlyRate: Number(o.hourlyRate ?? 0),
          })),
          roundingMinutes: Number(place.tariff.roundingMinutes ?? DEFAULT_ROUNDING),
        }
      : null
  )
  const tariffChanged = tariffKey(tariff) !== originalTariff
  const reservableChanged = Boolean(place?.reservable) !== reservable

  const changeKind = (next: number) => {
    setKind(next)
    // A fresh kind gets its own starting rates unless the rates were touched
    if (options.every((o) => o.rate === '')) {
      setOptions(defaultOptions(next, places))
    }
    if (!timed && next === PLACE_ROOM && features.timeBilling) changeTimed(true)
  }

  // A clock brings bookings with it unless the owner already decided
  const changeTimed = (next: boolean) => {
    setTimed(next)
    if (next && !reservableTouched && features.reservations) setReservable(true)
  }

  const updateOption = (key: number, patch: Partial<OptionDraft>) =>
    setOptions((list) => list.map((o) => (o.key === key ? { ...o, ...patch } : o)))

  // A rounding the place already has that is not one of the usual choices
  // stays offered, so editing never silently changes it
  const roundingChoices = ROUNDING_CHOICES.includes(rounding)
    ? ROUNDING_CHOICES
    : [...ROUNDING_CHOICES, rounding].sort((a, b) => a - b)

  const handleSave = async () => {
    const hasDescription = !isBlank(description)
    const details = {
      name: fromLocalizedValue(name),
      description: hasDescription ? fromLocalizedValue(description) : null,
    }

    try {
      if (isEditing) {
        const id = Number(place.id)
        // First, so a place that has been used refuses before anything else is saved
        if (kind !== Number(place.kind) || branchId !== Number(place.branchId)) {
          await reclassify.mutateAsync({ path: { id }, body: { kind, branchId } })
        }
        await update.mutateAsync({ path: { id }, body: details })
        // Only the tariff route knows about a running stay, so it is sent
        // apart and only when something about the rates changed; likewise
        // the reservable switch, which refuses while a reservation is open
        if (tariffChanged) {
          await setTariff.mutateAsync({ path: { id }, body: { tariff } })
        }
        if (reservableChanged) {
          await setReservableFlag.mutateAsync({
            path: { id },
            body: { reservable },
          })
        }
      } else {
        await create.mutateAsync({
          body: { kind, ...details, tariff, reservable },
        })
      }
      queryClient.invalidateQueries({ queryKey: listPlacesQueryKey() })
      toast.success(t('placeSaved'))
      onOpenChange(false)
    } catch (error) {
      toast.error(problemDetail(error, t('failedToSavePlace')))
    }
  }

  return (
    <EntitySheet
      open={open}
      onOpenChange={onOpenChange}
      title={
        <span className='flex items-center gap-2'>
          {isEditing && <PlaceKindIcon kind={kind} className='text-muted-foreground size-5' />}
          {t(isEditing ? 'editPlace' : 'newPlace')}
        </span>
      }
      headerAction={
        // Its name in the other language and a line about it, told from
        // the kind and what is typed; never a rate
        <FormFillButton
          form='a place in a caf� or restaurant (a room, a table or a station)'
          fields={[
            {
              key: 'kind',
              label: 'Kind',
              type: 'choice',
              value: String(kind),
              options: placeKinds.map(({ kind: value }) => ({
                value: String(value),
                label: t(placeKindKey[value]),
              })),
            },
            ...localizedFields('name', 'Name', name),
            ...localizedFields('description', 'Description', description, true),
          ]}
          onFilled={(filled) => {
            setName((prev) => mergeLocalized('name', prev, filled))
            setDescription((prev) => mergeLocalized('description', prev, filled))
          }}
        />
      }
      actions={
        <>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button onClick={handleSave} disabled={isSaving || !canSave}>
            {isSaving && <Spinner />}
            {t('save')}
          </Button>
        </>
      }
    >
      <LocalizedFields>
        <div className='space-y-5'>
          {/* The kind first: it decides what the rest of the form is */}
          <div className='space-y-4'>
            <Field label={t('kind')} hint={isEditing ? t('placeKindBranchHint') : undefined}>
              {/* The same segmented strip the dashboard and the stock
                      panel use, three equal segments wide */}
              <ToggleGroup
                type='single'
                variant='outline'
                value={String(kind)}
                onValueChange={(value) => value && changeKind(Number(value))}
                className='w-full'
                aria-label={t('kind')}
              >
                {placeKinds.map(({ kind: value }) => (
                  <ToggleGroupItem key={value} value={String(value)} className='flex-1 px-3'>
                    <PlaceKindIcon kind={value} className='size-4' />
                    {t(placeKindKey[value])}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Field>
            {isEditing && <PlaceBranchField value={branchId} onChange={setBranchId} />}

            <LocalizedInput id='place-name' label={t('name')} value={name} onChange={setName} autoFocus={!isEditing} />

            <LocalizedInput
              id='place-description'
              label={t('description')}
              value={description}
              onChange={setDescription}
              multiline
              rows={2}
            />
          </div>

          {/* Time: off means the place only takes orders */}
          {features.timeBilling && (
            <div className='rounded-lg border'>
              <SwitchRow
                className='px-3 py-2.5'
                title={t('chargedByTheHour')}
                checked={timed}
                onCheckedChange={changeTimed}
              />

              {timed && (
                <div className='space-y-4 border-t px-3 py-3'>
                  <div className='space-y-2'>
                    {/* Column heads once, not a label per cell */}
                    <div className='text-muted-foreground grid grid-cols-[1fr_8rem_2rem] gap-2 px-0.5 text-xs'>
                      <span>{t('rateOptions')}</span>
                      <span>{t('hourlyRate')}</span>
                      <span />
                    </div>

                    {options.map((option) => (
                      <div key={option.key} className='grid grid-cols-[1fr_8rem_2rem] items-center gap-2'>
                        <LocalizedInput
                          id={`option-name-${option.key}`}
                          ariaLabel={t('rateOptions')}
                          value={option.name}
                          onChange={(value) => updateOption(option.key, { name: value })}
                          compact
                        />
                        <InputGroup className='h-8'>
                          <InputGroupInput
                            id={`option-rate-${option.key}`}
                            type='number'
                            inputMode='decimal'
                            min={0}
                            step='0.01'
                            value={option.rate}
                            aria-label={t('hourlyRate')}
                            onChange={(e) =>
                              updateOption(option.key, {
                                rate: e.target.value,
                              })
                            }
                            dir='ltr'
                          />
                          <InputGroupAddon align='inline-end'>
                            <InputGroupText>{t('perHour')}</InputGroupText>
                          </InputGroupAddon>
                        </InputGroup>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          className='size-8'
                          aria-label={t('remove')}
                          disabled={options.length <= 1}
                          onClick={() => setOptions((list) => list.filter((o) => o.key !== option.key))}
                        >
                          <X className='h-4 w-4' />
                        </Button>
                      </div>
                    ))}

                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='-ms-2'
                      onClick={() => setOptions((list) => [...list, draft('', { en: '', ar: '' }, undefined)])}
                    >
                      <Plus />
                      {t('addRateOption')}
                    </Button>
                  </div>

                  <div className='flex items-center justify-between gap-4'>
                    <Label>{t('roundTimeTo')}</Label>
                    <ToggleGroup
                      type='single'
                      variant='outline'
                      size='sm'
                      value={String(rounding)}
                      onValueChange={(value) => value && setRounding(Number(value))}
                    >
                      {roundingChoices.map((minutes) => (
                        <ToggleGroupItem key={minutes} value={String(minutes)} className='px-2.5 tabular-nums'>
                          {t('minutesShort', { count: minutes })}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bookings: with a clock or without one */}
          {features.reservations && (
            <SwitchRow
              className='rounded-lg border px-3 py-2.5'
              title={t('takesReservations')}
              description={t('takesReservationsHint')}
              checked={reservable}
              onCheckedChange={(next) => {
                setReservableTouched(true)
                setReservable(next)
              }}
            />
          )}
        </div>
      </LocalizedFields>
    </EntitySheet>
  )
}
