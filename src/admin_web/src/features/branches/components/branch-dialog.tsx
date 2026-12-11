import { useState } from 'react'
import { isAxiosError } from 'axios'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { MapPin } from 'lucide-react'
import { createPortal } from 'react-dom'
import { type BranchResponse } from '@ninja/api/tenant'
import { Input } from '@ninja/ui/input'
import { useT } from '@/lib/i18n'
import { locationText, pointOfText } from '@/lib/maps'
import { editablePhone } from '@/lib/phone'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EntitySheet, SheetActions } from '@/components/entity-sheet'
import { Field, FieldGrid, SwitchGroup, SwitchRow } from '@/components/field'
import { fromLocalizedValue, isBlank, LocalizedInput, toLocalizedValue } from '@/components/localized-input'
import { FormFillButton, localizedFields, mergeLocalized } from '@/features/assistant/public'
import { createBranchMutation, updateBranchMutation } from '../api/mutations'
import { getAllBranchesQueryKey, getBranchesQueryKey } from '../api/queries'
import { BranchMap } from './branch-map'

interface BranchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  branch: BranchResponse | null
}

export function BranchDialog({ open, onOpenChange, branch }: BranchDialogProps) {
  const t = useT()
  const isEditing = !!branch
  // The form owns its fields; its "Fill in with AI" is drawn into the header
  const [fillSlot, setFillSlot] = useState<HTMLElement | null>(null)

  return (
    <EntitySheet
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? t('editBranch') : t('createBranch')}
      headerAction={<div ref={setFillSlot} className='contents' />}
    >
      {/* Keyed so form state resets per branch; closing unmounts it */}
      <BranchForm key={String(branch?.id ?? 'new')} branch={branch} onOpenChange={onOpenChange} fillSlot={fillSlot} />
    </EntitySheet>
  )
}

function BranchForm({
  branch,
  onOpenChange,
  fillSlot,
}: {
  branch: BranchResponse | null
  onOpenChange: (open: boolean) => void
  /** Where the sheet's header takes the form's "Fill in with AI" */
  fillSlot: HTMLElement | null
}) {
  const t = useT()
  const queryClient = useQueryClient()
  const isEditing = !!branch

  const [form, setForm] = useState({
    name: toLocalizedValue(branch?.name),
    addressEn: branch?.address?.en ?? '',
    addressAr: branch?.address?.ar ?? '',
    phone: editablePhone(branch?.phone),
    taxNumber: branch?.taxNumber ?? '',
    receiptFooter: toLocalizedValue(branch?.receiptFooter),
    // When the day turns over, not when the branch opens: early morning, when nothing is sold
    dayStartTime: branch?.dayStartTime?.slice(0, 5) ?? '06:00',
    isActive: branch?.isActive ?? true,
    // A pasted Maps link; empty keeps where the branch is
    location: '',
    clearLocation: false,
  })
  const pinned =
    branch?.latitude != null && branch?.longitude != null && !form.clearLocation
      ? `${branch.latitude},${branch.longitude}`
      : null
  const [error, setError] = useState('')
  // What a save would change beyond the fields themselves, read back before it goes
  const [asking, setAsking] = useState<string[] | null>(null)

  const onSuccess = () => {
    queryClient.invalidateQueries({ queryKey: getAllBranchesQueryKey() })
    queryClient.invalidateQueries({ queryKey: getBranchesQueryKey() })
    toast.success(isEditing ? t('branchUpdatedSuccess') : t('branchCreatedSuccess'))
    onOpenChange(false)
  }

  // A refusal says why, not only that it failed: a link that names no point
  // says how to copy the right one; a location the drawn delivery area no
  // longer fits says what to do with the area first
  const onError = (error: unknown) => {
    const title =
      isAxiosError(error) && error.response?.status === 400
        ? (error.response.data as { title?: string } | undefined)?.title
        : undefined
    switch (title) {
      case 'Location not read':
        return toast.error(t('locationNotRead'))
      case 'Delivery area not usable':
        return toast.error(t('branchAreaTooFarToMove'))
      case 'Delivery not set':
        return toast.error(t('branchDeliveryNotSet'))
      default:
        return toast.error(t('failedToSaveBranch'))
    }
  }

  const createBranch = useMutation({
    ...createBranchMutation(),
    onSuccess,
    onError,
  })

  const updateBranch = useMutation({
    ...updateBranchMutation(),
    onSuccess,
    onError,
  })

  const isSaving = createBranch.isPending || updateBranch.isPending

  // The three edits that reach further than this form: the branch going off,
  // the day turning over at another hour, and the branch moving away from the
  // delivery area drawn round it (the server drops an area it no longer fits)
  const consequences = () => {
    if (!branch) return []
    const moved = form.clearLocation || form.location.trim() !== ''
    return [
      branch.isActive && !form.isActive && t('branchSaveTurnsOff'),
      (branch.dayStartTime?.slice(0, 5) ?? '06:00') !== form.dayStartTime && t('branchSaveMovesDayStart'),
      moved && (branch.deliveryArea?.length ?? 0) > 0 && t('branchSaveMayDropArea'),
    ].filter((line): line is string => !!line)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isBlank(form.name)) {
      setError(t('nameIsRequired'))
      return
    }
    setError('')

    const lines = consequences()
    if (lines.length > 0) setAsking(lines)
    else save()
  }

  const save = () => {
    const name = fromLocalizedValue(form.name)
    const address =
      form.addressEn.trim() || form.addressAr.trim()
        ? {
            en: form.addressEn.trim(),
            ar: form.addressAr.trim() || null,
          }
        : null
    const phone = form.phone.trim() || null
    const taxNumber = form.taxNumber.trim() || null
    const receiptFooter =
      form.receiptFooter.en.trim() || form.receiptFooter.ar.trim() ? fromLocalizedValue(form.receiptFooter) : null
    const dayStartTime = `${form.dayStartTime}:00`
    const location = form.clearLocation ? '' : form.location.trim() || null

    if (isEditing) {
      updateBranch.mutate({
        path: { id: Number(branch.id) },
        body: {
          name,
          address,
          phone,
          taxNumber,
          receiptFooter,
          isActive: form.isActive,
          displayOrder: branch.displayOrder,
          dayStartTime,
          isOrderingEnabled: branch.isOrderingEnabled,
          isReservationsEnabled: branch.isReservationsEnabled,
          location,
        },
      })
    } else {
      createBranch.mutate({
        body: {
          name,
          address,
          phone,
          taxNumber,
          receiptFooter,
          dayStartTime,
          location,
        },
      })
    }
  }

  return (
    <form id='branch-form' onSubmit={handleSubmit} className='space-y-4'>
      {/* The other language of its name, address and receipt footer; never
          a phone, a tax number or a time */}
      {fillSlot &&
        createPortal(
          <FormFillButton
            form='a branch of a caf� or restaurant'
            fields={[
              ...localizedFields('name', 'Name', form.name),
              {
                key: 'address.en',
                label: 'Address (English)',
                type: 'text',
                value: form.addressEn,
                language: 'en',
              },
              {
                key: 'address.ar',
                label: 'Address (Arabic)',
                type: 'text',
                value: form.addressAr,
                language: 'ar',
              },
              ...localizedFields('receiptFooter', 'Line at the foot of the receipt', form.receiptFooter),
            ]}
            onFilled={(filled) =>
              setForm((prev) => ({
                ...prev,
                name: mergeLocalized('name', prev.name, filled),
                addressEn: prev.addressEn.trim() ? prev.addressEn : (filled['address.en'] ?? prev.addressEn),
                addressAr: prev.addressAr.trim() ? prev.addressAr : (filled['address.ar'] ?? prev.addressAr),
                receiptFooter: mergeLocalized('receiptFooter', prev.receiptFooter, filled),
              }))
            }
          />,
          fillSlot
        )}
      <LocalizedInput
        id='branch-name'
        label={t('name')}
        value={form.name}
        onChange={(name) => setForm({ ...form, name })}
        error={error ?? undefined}
        autoFocus
      />

      <FieldGrid>
        <Field label={t('addressEnglish')} htmlFor='branchAddressEn'>
          <Input
            id='branchAddressEn'
            value={form.addressEn}
            onChange={(e) => setForm({ ...form, addressEn: e.target.value })}
          />
        </Field>
        <Field label={t('addressArabic')} htmlFor='branchAddressAr'>
          <Input
            id='branchAddressAr'
            dir='rtl'
            value={form.addressAr}
            onChange={(e) => setForm({ ...form, addressAr: e.target.value })}
          />
        </Field>
      </FieldGrid>

      <Field label={t('branchPhone')} htmlFor='branchPhone'>
        <Input
          id='branchPhone'
          type='tel'
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
        />
      </Field>

      {/* Where it is, for a customer's nearest branch and the way there */}
      <Field
        label={t('branchLocation')}
        htmlFor='branchLocation'
        hint={t('branchLocationHint')}
        end={
          pinned ? (
            <span className='flex items-center gap-3 text-xs'>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${pinned}`}
                target='_blank'
                rel='noreferrer'
                className='text-primary inline-flex items-center gap-1 underline-offset-4 hover:underline'
              >
                <MapPin className='size-3.5' />
                {t('onTheMap')}
              </a>
              <button
                type='button'
                className='text-destructive hover:underline'
                onClick={() => setForm({ ...form, clearLocation: true, location: '' })}
              >
                {t('remove')}
              </button>
            </span>
          ) : null
        }
      >
        <Input
          id='branchLocation'
          inputMode='url'
          dir='ltr'
          placeholder={pinned ? t('branchLocationReplace') : 'https://maps.app.goo.gl/…'}
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value, clearLocation: false })}
        />
      </Field>

      {/* Or put on the map: where it comes to rest is saved as its coordinates, which the link field then shows */}
      <BranchMap
        start={
          pointOfText(form.location) ??
          (pinned ? { lat: Number(branch?.latitude), lng: Number(branch?.longitude) } : null)
        }
        radiusKm={Number(branch?.deliveryRadiusKm ?? 0)}
        onPlace={(point) =>
          setForm((prev) => ({
            ...prev,
            location: locationText(point),
            clearLocation: false,
          }))
        }
      />

      <Field label={t('taxNumber')} htmlFor='branchTaxNumber'>
        <Input
          id='branchTaxNumber'
          value={form.taxNumber}
          onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
        />
      </Field>

      <LocalizedInput
        id='branch-receipt-footer'
        label={t('receiptFooter')}
        value={form.receiptFooter}
        onChange={(receiptFooter) => setForm({ ...form, receiptFooter })}
      />

      {/* One time, when the day turns over: a day runs from it round to it, so nothing falls outside one */}
      <Field label={t('dayStartTime')} htmlFor='dayStart' hint={t('dayStartTimeHint')}>
        <Input
          id='dayStart'
          type='time'
          className='w-32'
          value={form.dayStartTime}
          onChange={(e) => setForm({ ...form, dayStartTime: e.target.value })}
        />
      </Field>

      {isEditing && (
        <SwitchGroup>
          <SwitchRow
            title={t('branchActive')}
            checked={form.isActive}
            onCheckedChange={(checked) => setForm({ ...form, isActive: checked })}
          />
        </SwitchGroup>
      )}

      <SheetActions>
        <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
          {t('cancel')}
        </Button>
        <Button type='submit' form='branch-form' disabled={isSaving}>
          {isSaving && <Spinner />}
          {isEditing ? t('save') : t('create')}
        </Button>
      </SheetActions>

      <ConfirmDialog
        open={asking != null}
        onOpenChange={(next) => {
          if (!next) setAsking(null)
        }}
        title={t('branchSaveQuestion')}
        confirmText={t('save')}
        handleConfirm={() => {
          setAsking(null)
          save()
        }}
      >
        <ul className='text-muted-foreground list-disc space-y-1.5 ps-5 text-start text-sm'>
          {(asking ?? []).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </ConfirmDialog>
    </form>
  )
}
