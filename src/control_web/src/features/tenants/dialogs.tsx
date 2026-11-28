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

export type DialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  isPending: boolean
}

/** Extend a demo: how many more days, 14 by default. */
export function ExtendDialog({
  open,
  onOpenChange,
  isPending,
  onConfirm,
}: DialogProps & { onConfirm: (days: number) => void }) {
  const t = useT()
  const [days, setDays] = useState('14')
  const value = Number(days)
  const valid = Number.isInteger(value) && value > 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-sm'>
        <DialogHeader>
          <DialogTitle>{t('extend')}</DialogTitle>
          <DialogDescription className='sr-only'>{t('extend')}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-2'>
          <Label htmlFor='extend-days'>{t('days')}</Label>
          <Input
            id='extend-days'
            type='number'
            min={1}
            inputMode='numeric'
            value={days}
            onChange={(e) => setDays(e.target.value)}
            autoFocus
          />
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button disabled={!valid || isPending} onClick={() => onConfirm(value)}>
            {isPending && <Spinner />}
            {t('extend')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export * from './fleet-dialogs'
export * from './life-dialogs'
export * from './billing-dialogs'
