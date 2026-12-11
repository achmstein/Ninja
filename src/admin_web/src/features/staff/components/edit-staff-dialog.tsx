import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { Input } from '@ninja/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { staffKey } from '@/api/keys'
import { useFeatures } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { editablePhone } from '@/lib/phone'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Field, SwitchRow } from '@/components/field'
import { customersService, type Customer, type StaffRole } from '@/features/customers/public'
import { staffError } from '../staff-errors'

interface EditStaffDialogProps {
  user: Customer | null
  /** The owner's own account: its role is not theirs to change from here */
  isSelf?: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * A staff account's own details (owner-only): the name and phone the till
 * and the riders' list show, the email it signs in with, the role it was
 * hired into, and a new password when one is forgotten. Any account, an
 * owner's too; where it may work is the branches dialog's.
 */
export function EditStaffDialog({ user, isSelf = false, onOpenChange }: EditStaffDialogProps) {
  const t = useT()
  return (
    <Dialog open={!!user} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t('editStaffAccount')}</DialogTitle>
          <DialogDescription>{user?.email ?? ''}</DialogDescription>
        </DialogHeader>
        {/* Keyed by the account so the form mounts from what it holds today */}
        {user && <DetailsForm key={user.id} user={user} isSelf={isSelf} onOpenChange={onOpenChange} />}
      </DialogContent>
    </Dialog>
  )
}

const WORK_ROLES: StaffRole[] = ['Admin', 'Cashier', 'Kitchen', 'Rider']

function DetailsForm({
  user,
  isSelf,
  onOpenChange,
}: {
  user: Customer
  isSelf: boolean
  onOpenChange: (open: boolean) => void
}) {
  const t = useT()
  const features = useFeatures()
  const queryClient = useQueryClient()
  // An owner is an admin who also owns the place
  const roleNow = WORK_ROLES.find((r) => (user.realmRoles ?? []).includes(r)) ?? 'Admin'
  const ownerNow = (user.realmRoles ?? []).includes('Owner')
  const emailNow = user.email ?? ''
  const [email, setEmail] = useState(emailNow)
  const [role, setRole] = useState<StaffRole>(roleNow)
  const [isOwner, setIsOwner] = useState(ownerNow)
  const makeOwner = role === 'Admin' && isOwner
  const [firstName, setFirstName] = useState(user.firstName ?? '')
  const [lastName, setLastName] = useState(user.lastName ?? '')
  const [phone, setPhone] = useState(() => editablePhone(user.phoneNumber))
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const save = useMutation({
    mutationFn: async () => {
      await customersService.updateProfile(user.id, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: phone.trim() || null,
      })
      if (email.trim() && email.trim().toLowerCase() !== emailNow.toLowerCase())
        await customersService.setStaffEmail(user.id, email.trim())
      // Last of the account's own details: a changed role signs it out
      if (!isSelf && (role !== roleNow || makeOwner !== ownerNow))
        await customersService.setStaffRole(user.id, role, makeOwner)
      // Left empty, the password stays as it is
      if (password) await customersService.setPassword(user.id, password)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKey() })
      toast.success(t('accountUpdated'))
      onOpenChange(false)
    },
    onError: (e) => {
      const why = staffError(e)
      toast.error(
        why === null
          ? t('failedToUpdateAccount')
          : 'key' in why
            ? t(why.key)
            : `${t('failedToUpdateAccount')}: ${why.text}`
      )
    },
  })

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!firstName.trim()) {
      setError(t('nameRequired'))
      return
    }
    if (password && password.length < 8) {
      setError(t('passwordMinLength'))
      return
    }
    setError('')
    save.mutate()
  }

  return (
    <form onSubmit={submit} className='space-y-4'>
      <div className='grid grid-cols-2 gap-3'>
        <Field label={t('firstName')} htmlFor='staffFirstName'>
          <Input id='staffFirstName' value={firstName} onChange={(e) => setFirstName(e.target.value)} autoFocus />
        </Field>
        <Field label={t('lastName')} htmlFor='staffLastName'>
          <Input id='staffLastName' value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </Field>
      </div>
      <Field label={t('phone')} htmlFor='staffPhone'>
        <Input id='staffPhone' type='tel' dir='ltr' value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <Field label={t('email')} htmlFor='staffEmail'>
        <Input
          id='staffEmail'
          type='email'
          dir='ltr'
          autoComplete='off'
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      {!isSelf && (
        <>
          <Field label={t('role')} htmlFor='staffRoleEdit' hint={t('staffRoleChangeHint')}>
            <Select value={role} onValueChange={(v) => setRole(v as StaffRole)}>
              <SelectTrigger id='staffRoleEdit' className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='Admin'>{t('adminRole')}</SelectItem>
                <SelectItem value='Cashier'>{t('cashierRole')}</SelectItem>
                {(features.kds || roleNow === 'Kitchen') && <SelectItem value='Kitchen'>{t('kitchenRole')}</SelectItem>}
                {(features.delivery || roleNow === 'Rider') && <SelectItem value='Rider'>{t('riderRole')}</SelectItem>}
              </SelectContent>
            </Select>
          </Field>
          {role === 'Admin' && (
            <SwitchRow
              title={t('makeOwner')}
              description={t('ownerDescription')}
              checked={isOwner}
              onCheckedChange={setIsOwner}
            />
          )}
        </>
      )}
      <Field label={t('newPassword')} htmlFor='staffNewPassword'>
        <Input
          id='staffNewPassword'
          type='password'
          autoComplete='new-password'
          placeholder={t('staffPasswordUnchanged')}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      {error && <p className='text-destructive text-sm'>{error}</p>}
      <DialogFooter>
        <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
          {t('cancel')}
        </Button>
        <Button type='submit' disabled={save.isPending}>
          {save.isPending && <Spinner />}
          {t('save')}
        </Button>
      </DialogFooter>
    </form>
  )
}
