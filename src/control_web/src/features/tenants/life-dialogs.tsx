import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useFormat } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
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
import { listArchivedBackupsOptions } from './api/queries'
import { type DialogProps } from './dialogs'

/** Destroy: the slug typed back, so the wrong tenant is never taken down. */
/** A destroyed tenant off the list: one confirm, no slug to retype — the stack is long gone. */
export function ForgetDialog({
  open,
  onOpenChange,
  isPending,
  name,
  onConfirm,
}: DialogProps & { name: string; onConfirm: () => void }) {
  const t = useT()
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size='sm'>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('forgetTitle', { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t('forgetDesc')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{t('cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant='destructive'
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {t('forget')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function DestroyDialog({
  open,
  onOpenChange,
  isPending,
  slug,
  name,
  onConfirm,
}: DialogProps & { slug: string; name: string; onConfirm: () => void }) {
  const t = useT()
  const [typed, setTyped] = useState('')
  const matches = typed.trim() === slug

  return (
    <AlertDialog
      open={open}
      onOpenChange={(v) => {
        if (!v) setTyped('')
        onOpenChange(v)
      }}
    >
      <AlertDialogContent size='sm'>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('destroyTitle', { name })}</AlertDialogTitle>
          <AlertDialogDescription className='sr-only'>{t('destroy')}</AlertDialogDescription>
        </AlertDialogHeader>
        <div className='grid gap-2'>
          <Label htmlFor='destroy-slug'>{t('destroyConfirmLabel', { slug })}</Label>
          <Input
            id='destroy-slug'
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className='font-mono'
            dir='ltr'
            autoComplete='off'
            autoFocus
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{t('cancel')}</AlertDialogCancel>
          <AlertDialogAction
            variant='destructive'
            disabled={!matches || isPending}
            // The dialog stays up until the call answers; the page closes it
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {isPending && <Spinner />}
            {t('destroy')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * A destroyed tenant back under its own slug: with its data from the
 * archived backup when there still is one (the default), or empty.
 */
export function BringBackDialog({
  open,
  onOpenChange,
  isPending,
  slug,
  name,
  onConfirm,
}: DialogProps & { slug: string; name: string; onConfirm: (body: { empty: boolean; backupId?: string }) => void }) {
  const t = useT()
  const format = useFormat()
  const archived = useQuery({ ...listArchivedBackupsOptions({ path: { slug } }), enabled: open })
  const newest = archived.data?.[0]
  const [empty, setEmpty] = useState(false)
  useEffect(() => {
    if (open) setEmpty(false)
  }, [open])
  // Nothing left to restore: only empty is on offer
  const fromBackup = !!newest && !empty

  const options = [
    {
      key: 'data',
      on: fromBackup,
      disabled: !newest,
      title: t('bringBackWithData'),
      note: newest ? t('bringBackWithDataNote', { date: format.dateTime(newest.at) }) : t('bringBackNoBackup'),
    },
    { key: 'empty', on: !fromBackup, disabled: false, title: t('bringBackEmpty'), note: t('bringBackEmptyNote') },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{t('bringBackTitle', { name })}</DialogTitle>
          <DialogDescription>{t('bringBackNote')}</DialogDescription>
        </DialogHeader>
        {archived.isLoading ? (
          <div className='flex justify-center py-6'>
            <Spinner />
          </div>
        ) : (
          <div className='grid gap-2' role='radiogroup' aria-label={t('bringBackTitle', { name })}>
            {options.map((o) => (
              <button
                key={o.key}
                type='button'
                role='radio'
                aria-checked={o.on}
                disabled={o.disabled}
                onClick={() => setEmpty(o.key === 'empty')}
                className={cn(
                  'grid gap-0.5 rounded-lg border p-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                  o.on ? 'border-primary bg-primary/5 ring-primary ring-1' : 'hover:bg-muted/50'
                )}
              >
                <span className='text-sm font-medium'>{o.title}</span>
                <span className='text-muted-foreground text-xs'>{o.note}</span>
              </button>
            ))}
          </div>
        )}
        <p className='text-muted-foreground text-xs'>{t('bringBackSignIns')}</p>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button
            disabled={isPending || archived.isLoading}
            onClick={() => onConfirm(newest && !empty ? { empty: false, backupId: newest.id } : { empty: true })}
          >
            {isPending && <Spinner />}
            {t('bringBack')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** New passwords for the stack's own database role and broker user; the stack restarts on them. */
export function RotateDialog({
  open,
  onOpenChange,
  isPending,
  name,
  onConfirm,
}: DialogProps & { name: string; onConfirm: () => void }) {
  const t = useT()
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size='sm'>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('rotateTitle', { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t('rotateNote')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{t('cancel')}</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
          >
            {isPending && <Spinner />}
            {t('rotateCredentials')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
