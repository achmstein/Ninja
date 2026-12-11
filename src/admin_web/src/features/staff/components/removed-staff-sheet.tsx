import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { Input } from '@ninja/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { staffKey } from '@/api/keys'
import { useLocale, useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { formatWhen } from '@/lib/when'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/empty-state'
import { EntitySheet } from '@/components/entity-sheet'
import { Field, SwitchRow } from '@/components/field'
import { customersService, type RemovedStaff, type StaffRole } from '@/features/customers/public'
import { staffError } from '../staff-errors'

const removedKey = () => staffKey('removed')

const nameOf = (person: RemovedStaff) =>
  [person.firstName, person.lastName].filter(Boolean).join(' ') || person.email || person.id

/**
 * The staff accounts the owner removed, newest first: one removed by mistake,
 * or someone who came back, is brought back with the email and role it had,
 * or others when those are taken.
 */
export function RemovedStaffSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useT()
  const locale = useLocale()
  const [restoring, setRestoring] = useState<RemovedStaff | null>(null)
  const removed = useQuery({ queryKey: removedKey(), queryFn: customersService.getRemovedStaff, enabled: open })

  return (
    <EntitySheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('removedStaffTitle')}
      subtitle={t('removedStaffHint')}
    >
      {removed.isLoading ? (
        <Spinner />
      ) : (removed.data ?? []).length === 0 ? (
        <EmptyState title={t('noRemovedStaff')} />
      ) : (
        <ul className='divide-y'>
          {(removed.data ?? []).map((person) => (
            <li key={person.id} className='flex items-center gap-3 py-2.5 text-sm'>
              <div className='min-w-0 flex-1'>
                <div className='truncate font-medium'>{nameOf(person)}</div>
                <div className='text-muted-foreground truncate text-xs'>
                  {[
                    person.email,
                    person.roles.join(', '),
                    person.removedAt && t('removedOn', { when: formatWhen(person.removedAt, 'date', locale, t) }),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
              <Button variant='outline' size='sm' onClick={() => setRestoring(person)}>
                {t('bringBackStaff')}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <BringBackDialog person={restoring} onOpenChange={(next) => !next && setRestoring(null)} />
    </EntitySheet>
  )
}

function BringBackDialog({
  person,
  onOpenChange,
}: {
  person: RemovedStaff | null
  onOpenChange: (open: boolean) => void
}) {
  const t = useT()
  return (
    <Dialog open={person != null} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t('bringBackStaffTitle', { name: person ? nameOf(person) : '' })}</DialogTitle>
          <DialogDescription>{t('bringBackStaffHint')}</DialogDescription>
        </DialogHeader>
        {/* Keyed by the account so the form starts from what it had */}
        {person && <BringBackForm key={person.id} person={person} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function BringBackForm({ person, onDone }: { person: RemovedStaff; onDone: () => void }) {
  const t = useT()
  const queryClient = useQueryClient()
  const had = person.roles.find((r) => r !== 'Owner') as StaffRole | undefined
  const [email, setEmail] = useState(person.email ?? '')
  const [role, setRole] = useState<StaffRole | ''>(had ?? '')
  const [isOwner, setIsOwner] = useState(person.roles.includes('Owner'))

  const restore = useMutation({
    mutationFn: () =>
      customersService.restoreStaff(person.id, {
        email: email.trim() || undefined,
        role: role || undefined,
        isOwner: role === 'Admin' && isOwner,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKey() })
      toast.success(t('staffBroughtBack'))
      onDone()
    },
    onError: (e) => {
      const why = staffError(e)
      toast.error(why && 'key' in why ? t(why.key) : why ? why.text : t('failedToUpdateAccount'))
    },
  })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        restore.mutate()
      }}
      className='space-y-4'
    >
      <Field label={t('email')} htmlFor='restoreEmail'>
        <Input id='restoreEmail' type='email' dir='ltr' value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label={t('role')} htmlFor='restoreRole'>
        <Select value={role} onValueChange={(v) => setRole(v as StaffRole)}>
          <SelectTrigger id='restoreRole' className='w-full'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='Admin'>{t('adminRole')}</SelectItem>
            <SelectItem value='Cashier'>{t('cashierRole')}</SelectItem>
            <SelectItem value='Kitchen'>{t('kitchenRole')}</SelectItem>
            <SelectItem value='Rider'>{t('riderRole')}</SelectItem>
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
      <DialogFooter>
        <Button type='button' variant='outline' onClick={onDone}>
          {t('cancel')}
        </Button>
        <Button type='submit' disabled={restore.isPending || email.trim() === '' || role === ''}>
          {restore.isPending && <Spinner />}
          {t('bringBackStaff')}
        </Button>
      </DialogFooter>
    </form>
  )
}
