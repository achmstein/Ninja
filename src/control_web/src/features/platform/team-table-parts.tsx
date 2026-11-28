import { useState } from 'react'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { CopyButton } from '@/components/copy-button'
import { type Handover } from './team-table'

type InviteBody = { email: string; firstName: string | null; lastName: string | null }

export function InviteDialog({
  open,
  onOpenChange,
  isPending,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  isPending: boolean
  onConfirm: (body: InviteBody) => void
}) {
  const t = useT()
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())

  const reset = (next: boolean) => {
    if (!next) {
      setEmail('')
      setFirstName('')
      setLastName('')
    }
    onOpenChange(next)
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t('inviteOperator')}</DialogTitle>
          <DialogDescription>{t('inviteNote')}</DialogDescription>
        </DialogHeader>
        <form
          className='flex flex-col gap-4'
          onSubmit={(e) => {
            e.preventDefault()
            if (!valid || isPending) return
            onConfirm({ email: email.trim(), firstName: firstName.trim() || null, lastName: lastName.trim() || null })
          }}
        >
          <div className='flex flex-col gap-2'>
            <Label htmlFor='operator-email'>{t('email')}</Label>
            <Input
              id='operator-email'
              type='email'
              dir='ltr'
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className='grid grid-cols-2 gap-3'>
            <div className='flex flex-col gap-2'>
              <Label htmlFor='operator-first'>
                {t('firstName')} <span className='text-muted-foreground font-normal'>({t('optional')})</span>
              </Label>
              <Input id='operator-first' value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </div>
            <div className='flex flex-col gap-2'>
              <Label htmlFor='operator-last'>
                {t('lastName')} <span className='text-muted-foreground font-normal'>({t('optional')})</span>
              </Label>
              <Input id='operator-last' value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button type='button' variant='outline' onClick={() => reset(false)}>
              {t('cancel')}
            </Button>
            <Button type='submit' disabled={!valid || isPending}>
              {isPending && <Spinner />}
              {t('invite')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** The temporary password, once: the API keeps no copy to show again. */
export function HandoverDialog({ handover, onClose }: { handover: Handover | null; onClose: () => void }) {
  const t = useT()
  const signInUrl = window.location.origin

  return (
    <Dialog open={handover !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-md'>
        {handover && (
          <>
            <DialogHeader>
              <DialogTitle>
                {handover.invited
                  ? t('operatorInvited', { email: handover.email })
                  : t('passwordResetFor', { email: handover.email })}
              </DialogTitle>
              <DialogDescription>{t('shownOnce')}</DialogDescription>
            </DialogHeader>
            <dl className='grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 text-sm'>
              <dt className='text-muted-foreground'>{t('signInAt')}</dt>
              <dd className='truncate font-mono' dir='ltr'>
                {signInUrl}
              </dd>
              <CopyButton value={signInUrl} />
              <dt className='text-muted-foreground'>{t('email')}</dt>
              <dd className='truncate font-mono' dir='ltr'>
                {handover.email}
              </dd>
              <CopyButton value={handover.email} />
              <dt className='text-muted-foreground'>{t('temporaryPassword')}</dt>
              <dd className='font-mono text-base tracking-wide' dir='ltr'>
                {handover.password}
              </dd>
              <CopyButton value={handover.password} />
            </dl>
            <DialogFooter>
              <Button onClick={onClose}>{t('close')}</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
