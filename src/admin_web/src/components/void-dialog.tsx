import { useState } from 'react'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { useT } from '@/lib/i18n'
import { ConfirmDialog } from '@/components/confirm-dialog'

type VoidDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The question ("Void this receipt?") */
  title: string
  /** What voiding does beyond striking the line through, in one sentence */
  consequence?: string
  confirmText?: string
  isLoading?: boolean
  /** Called with the reason; resolves when the void is done, rejects to keep the dialog open */
  onVoid: (reason: string) => Promise<unknown>
}

/**
 * Taking back something already posted (a receipt, a count, a ledger line):
 * one question, the one consequence, and the reason, which is mandatory
 * and shown beside the voided line from then on.
 */
export function VoidDialog({
  open,
  onOpenChange,
  title,
  consequence,
  confirmText,
  isLoading,
  onVoid,
}: VoidDialogProps) {
  const t = useT()
  const [reason, setReason] = useState('')

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setReason('')
        onOpenChange(next)
      }}
      destructive
      title={title}
      desc={
        <div className='space-y-3'>
          {consequence && <p>{consequence}</p>}
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='void-dialog-reason'>{t('reason')}</Label>
            <Input
              id='void-dialog-reason'
              value={reason}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
              autoFocus
            />
          </div>
        </div>
      }
      confirmText={confirmText ?? t('voidAction')}
      disabled={reason.trim() === ''}
      isLoading={isLoading}
      handleConfirm={async () => {
        try {
          await onVoid(reason.trim())
          setReason('')
          onOpenChange(false)
        } catch {
          // The caller toasts why; the dialog stays for another try
        }
      }}
    />
  )
}
