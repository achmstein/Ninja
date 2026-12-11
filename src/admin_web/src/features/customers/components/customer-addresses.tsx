import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MapPin, Pencil, Trash2 } from 'lucide-react'
import { type CustomerAddressView } from '@ninja/api/ordering/types.gen'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { Input } from '@ninja/ui/input'
import { useT } from '@/lib/i18n'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Field } from '@/components/field'
import { RowActions } from '@/components/row-actions'
import { SectionCard } from '@/components/section-card'
import { deleteCustomerAddressMutation, updateCustomerAddressMutation } from '../api/mutations'
import { getCustomerAddressesOptions, getCustomerAddressesQueryKey } from '../api/queries'

const line = (a: CustomerAddressView) =>
  [a.address, a.building, a.floor, a.apartment].filter((part) => part && String(part).trim() !== '').join(', ')

/**
 * The delivery addresses a customer saved, for the business to put right
 * (a wrong street, an old flat) or forget. Nothing is shown for a customer
 * who saved none. The pin on the map stays where the customer put it.
 */
export function CustomerAddresses({ customerId }: { customerId: string }) {
  const t = useT()
  const queryClient = useQueryClient()
  const path = { customerId }
  const { data: addresses = [] } = useQuery(getCustomerAddressesOptions({ path }))
  const [editing, setEditing] = useState<CustomerAddressView | null>(null)
  const [deleting, setDeleting] = useState<CustomerAddressView | null>(null)
  const refresh = () => queryClient.invalidateQueries({ queryKey: getCustomerAddressesQueryKey({ path }) })

  const remove = useMutation({
    ...deleteCustomerAddressMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('addressDeleted'))
    },
    onError: (error) => toast.error(refusalOf(error) ?? t('somethingWentWrong')),
  })

  if (addresses.length === 0) return null
  return (
    <SectionCard title={t('savedAddresses')}>
      <ul className='divide-y'>
        {addresses.map((address) => (
          <li key={String(address.id)} className='flex items-start gap-3 py-2.5 text-sm'>
            <MapPin className='text-muted-foreground mt-0.5 size-4 shrink-0' />
            <div className='min-w-0 flex-1'>
              <div className='truncate font-medium'>{line(address)}</div>
              {(address.directions || address.phone) && (
                <div className='text-muted-foreground truncate text-xs'>
                  {[address.directions, address.phone].filter(Boolean).join(' · ')}
                </div>
              )}
            </div>
            <RowActions
              actions={[
                { label: t('edit'), icon: Pencil, onSelect: () => setEditing(address) },
                { label: t('delete'), icon: Trash2, destructive: true, onSelect: () => setDeleting(address) },
              ]}
            />
          </li>
        ))}
      </ul>

      {editing && (
        <EditAddressDialog
          key={String(editing.id)}
          customerId={customerId}
          address={editing}
          onClose={() => setEditing(null)}
          onSaved={refresh}
        />
      )}
      <ConfirmDialog
        open={deleting != null}
        onOpenChange={(open) => !open && setDeleting(null)}
        destructive
        title={t('deleteAddressQuestion')}
        desc={t('deleteAddressConsequence')}
        confirmText={t('delete')}
        handleConfirm={() => {
          if (deleting) remove.mutate({ path: { customerId, addressId: Number(deleting.id) } })
          setDeleting(null)
        }}
      />
    </SectionCard>
  )
}

function EditAddressDialog({
  customerId,
  address,
  onClose,
  onSaved,
}: {
  customerId: string
  address: CustomerAddressView
  onClose: () => void
  onSaved: () => void
}) {
  const t = useT()
  const [form, setForm] = useState({
    address: address.address ?? '',
    building: address.building ?? '',
    floor: address.floor ?? '',
    apartment: address.apartment ?? '',
    directions: address.directions ?? '',
    phone: address.phone ?? '',
  })
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))
  const save = useMutation({
    ...updateCustomerAddressMutation(),
    onSuccess: () => {
      onSaved()
      toast.success(t('addressSaved'))
      onClose()
    },
    onError: (error) => toast.error(refusalOf(error) ?? t('somethingWentWrong')),
  })
  const blank = (value: string) => value.trim() || null

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t('editAddress')}</DialogTitle>
          <DialogDescription>{t('editAddressHint')}</DialogDescription>
        </DialogHeader>
        <div className='space-y-3'>
          <Field label={t('addressStreet')} htmlFor='addr-street'>
            <Input id='addr-street' value={form.address} onChange={set('address')} maxLength={300} />
          </Field>
          <div className='grid grid-cols-3 gap-3'>
            <Field label={t('addressBuilding')} htmlFor='addr-building'>
              <Input id='addr-building' value={form.building} onChange={set('building')} maxLength={50} />
            </Field>
            <Field label={t('addressFloor')} htmlFor='addr-floor'>
              <Input id='addr-floor' value={form.floor} onChange={set('floor')} maxLength={20} />
            </Field>
            <Field label={t('addressApartment')} htmlFor='addr-apartment'>
              <Input id='addr-apartment' value={form.apartment} onChange={set('apartment')} maxLength={20} />
            </Field>
          </div>
          <Field label={t('addressDirections')} htmlFor='addr-directions'>
            <Input id='addr-directions' value={form.directions} onChange={set('directions')} maxLength={300} />
          </Field>
          <Field label={t('phone')} htmlFor='addr-phone'>
            <Input id='addr-phone' type='tel' dir='ltr' value={form.phone} onChange={set('phone')} maxLength={30} />
          </Field>
        </div>
        <DialogFooter>
          <Button type='button' variant='outline' onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button
            disabled={form.address.trim() === '' || save.isPending}
            onClick={() =>
              save.mutate({
                path: { customerId, addressId: Number(address.id) },
                body: {
                  latitude: Number(address.latitude),
                  longitude: Number(address.longitude),
                  address: form.address.trim(),
                  building: blank(form.building),
                  floor: blank(form.floor),
                  apartment: blank(form.apartment),
                  directions: blank(form.directions),
                  phone: blank(form.phone),
                },
              })
            }
          >
            {save.isPending && <Spinner />}
            {t('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
