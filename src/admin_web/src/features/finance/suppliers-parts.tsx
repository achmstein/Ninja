import { useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { createPortal } from 'react-dom'
import { type SupplierView } from '@ninja/api/finance'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { editablePhone } from '@/lib/phone'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { EntitySheet, SheetActions } from '@/components/entity-sheet'
import { SwitchRow } from '@/components/field'
import { Section } from '@/components/section'
import { FormFillButton } from '@/features/assistant/assist/form-fill-button'
import { SupplierLedger } from './suppliers'
import { useFinanceActions } from './use-finance-actions'

export const route = getRouteApi('/_authenticated/finance/suppliers')

export function SupplierSheet({
  supplier,
  isNew,
  onClose,
}: {
  supplier: SupplierView | null
  isNew: boolean
  onClose: () => void
}) {
  const t = useT()
  const open = isNew || supplier !== null
  // The form owns its fields; its "Fill in with AI" is drawn into the header
  const [fillSlot, setFillSlot] = useState<HTMLElement | null>(null)

  return (
    <EntitySheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={isNew ? t('addSupplier') : (supplier?.name ?? '')}
      headerAction={<div ref={setFillSlot} className='contents' />}
      flush
    >
      {isNew ? (
        <Section title={t('details')}>
          <SupplierForm key='new' supplier={null} onSaved={onClose} fillSlot={fillSlot} />
        </Section>
      ) : supplier ? (
        <>
          <Section title={t('details')}>
            <SupplierForm key={String(supplier.id)} supplier={supplier} onSaved={() => {}} fillSlot={fillSlot} />
          </Section>
          <Section title={t('account')}>
            <SupplierLedger supplier={supplier} />
          </Section>
        </>
      ) : null}
    </EntitySheet>
  )
}

function SupplierForm({
  supplier,
  onSaved,
  fillSlot,
}: {
  supplier: SupplierView | null
  onSaved: () => void
  /** Where the sheet's header takes the form's "Fill in with AI" */
  fillSlot: HTMLElement | null
}) {
  const t = useT()
  const { saveSupplier, isPending } = useFinanceActions()
  const [name, setName] = useState(supplier?.name ?? '')
  const [phone, setPhone] = useState(() => editablePhone(supplier?.phone))
  const [notes, setNotes] = useState(supplier?.notes ?? '')
  const [isActive, setIsActive] = useState(supplier?.isActive ?? true)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await saveSupplier({
        id: supplier ? toNumber(supplier.id) : null,
        name: name.trim(),
        phone: phone.trim() || null,
        notes: notes.trim() || null,
        isActive,
      })
      onSaved()
    } catch {
      // toasted by useFinanceActions
    }
  }

  return (
    <form id='supplier-form' onSubmit={submit} className='space-y-4'>
      {/* What it supplies, told from its name; never a phone */}
      {fillSlot &&
        createPortal(
          <FormFillButton
            form='a supplier'
            fields={[
              // The name is only ever what was typed: context, never filled
              ...(name.trim()
                ? [
                    {
                      key: 'name',
                      label: 'Name',
                      type: 'text' as const,
                      value: name,
                    },
                  ]
                : []),
              { key: 'notes', label: 'Note', type: 'long', value: notes },
            ]}
            onFilled={(filled) => {
              if (filled.notes && !notes.trim()) setNotes(filled.notes)
            }}
          />,
          fillSlot
        )}
      <div className='grid gap-4 sm:grid-cols-2'>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='sup-name'>{t('name')}</Label>
          <Input id='sup-name' value={name} onChange={(e) => setName(e.target.value)} autoFocus={!supplier} required />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='sup-phone'>{t('phone')}</Label>
          <Input id='sup-phone' value={phone} inputMode='tel' dir='ltr' onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className='flex flex-col gap-1.5 sm:col-span-2'>
          <Label htmlFor='sup-notes'>{t('note')}</Label>
          <Input id='sup-notes' value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>
      {supplier && <SwitchRow title={t('active')} checked={isActive} onCheckedChange={setIsActive} />}
      <SheetActions>
        <Button type='submit' form='supplier-form' disabled={name.trim() === '' || isPending}>
          {isPending && <Spinner />}
          {supplier ? t('save') : t('addSupplier')}
        </Button>
      </SheetActions>
    </form>
  )
}
