import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { v4 as uuidv4 } from 'uuid'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { Label } from '@ninja/ui/label'
import { accountsKey } from '@/api/keys'
import { formatDay } from '@/lib/business-day'
import { useT } from '@/lib/i18n'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { DatePicker } from '@/components/date-picker'
import { MoneyInput } from '@/components/unit-input'
import { formatEgp } from '@/features/orders/public'
import { accountsService } from '../services/accounts-service'
import type { AccountSummary } from '../types'

interface RecordPaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  account: AccountSummary | null
}

export function RecordPaymentDialog({ open, onOpenChange, account }: RecordPaymentDialogProps) {
  const t = useT()
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  // Today unless it happened earlier: a tab kept on paper, keyed in late
  const [date, setDate] = useState(() => formatDay(new Date()))
  // One key for one entry: pressing Save again after a slow answer cannot post it twice
  const requestId = useRef(uuidv4())

  const recordPaymentMutation = useMutation({
    mutationFn: async () => {
      if (!account) return
      await accountsService.recordPayment(
        account.customerId,
        {
          amount: parseFloat(amount),
          description: description || undefined,
          date: date !== formatDay(new Date()) ? date : undefined,
        },
        requestId.current
      )
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountsKey() })
      toast.success(t('paymentRecorded'))
      handleClose()
    },
    onError: (error) => {
      toast.error(refusalOf(error) ?? t('failedToRecordPayment'))
    },
  })

  const handleClose = () => {
    requestId.current = uuidv4()
    setAmount('')
    setDescription('')
    setDate(formatDay(new Date()))
    onOpenChange(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || parseFloat(amount) <= 0) {
      toast.error(t('pleaseEnterValidAmount'))
      return
    }
    recordPaymentMutation.mutate()
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('recordPayment')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className='space-y-4 py-4'>
            {account && (
              <div className='bg-muted rounded-lg p-3'>
                <p className='text-muted-foreground text-sm'>{t('currentBalance')}</p>
                <p className={`text-2xl font-bold ${account.balance > 0 ? 'text-red-500' : 'text-green-500'}`}>
                  {formatEgp(account.balance)}
                </p>
              </div>
            )}

            <div className='space-y-2'>
              <Label htmlFor='amount'>{t('amount')}</Label>
              <MoneyInput
                id='amount'
                step='0.01'
                min='0.01'
                placeholder='0.00'
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='entry-date'>{t('date')}</Label>
              <DatePicker id='entry-date' value={date} onChange={setDate} disabled={(d) => d > new Date()} />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='description'>{t('descriptionOptional')}</Label>
              <Textarea
                id='description'
                placeholder={t('cashPaymentHint')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type='button' variant='outline' onClick={handleClose}>
              {t('cancel')}
            </Button>
            <Button type='submit' disabled={recordPaymentMutation.isPending}>
              {recordPaymentMutation.isPending && <Spinner />}
              {t('recordPayment')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
