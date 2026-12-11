import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type PaymentView } from '@ninja/api/sales'
import { allOf } from '@ninja/web-core/query-keys'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { changePaymentTenderMutation } from '../api/mutations'
import {
  getClosedShiftsQueryKey,
  getCurrentShiftQueryKey,
  getPaymentsQueryKey,
  getRangeReportQueryKey,
  getTicketQueryKey,
} from '../api/queries'
import { tenderLabelKey } from './tender'

const CORRECTABLE = ['Cash', 'Card', 'InstaPay'] as const
type Correctable = (typeof CORRECTABLE)[number]

const isCorrectable = (tender: string | null | undefined): tender is Correctable =>
  CORRECTABLE.includes(tender as Correctable)

function TenderLabel({ tender }: { tender: Correctable }) {
  const t = useT()
  const key = tenderLabelKey(tender)
  return <>{key ? t(key) : tender}</>
}

/** Why the server refused, when it said so in words */
const refusal = (error: unknown) => (typeof error === 'string' && error.length < 300 ? error : null)

/**
 * A payment rung up under the wrong method (cash for a card, say) is put
 * right from the bill, even after its shift closed: the closed shift's
 * expected cash follows. Only between cash, card and InstaPay: a tab or an
 * online payment already moved money elsewhere.
 */
export function PaymentMethodChange({ ticketId, payment }: { ticketId: number; payment: PaymentView }) {
  const t = useT()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [to, setTo] = useState<Correctable | null>(null)
  const change = useMutation({
    ...changePaymentTenderMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: allOf(getTicketQueryKey) })
      queryClient.invalidateQueries({ queryKey: allOf(getPaymentsQueryKey) })
      queryClient.invalidateQueries({ queryKey: allOf(getRangeReportQueryKey) })
      queryClient.invalidateQueries({ queryKey: allOf(getClosedShiftsQueryKey) })
      queryClient.invalidateQueries({ queryKey: allOf(getCurrentShiftQueryKey) })
      toast.success(t('paymentMethodChanged'))
      setOpen(false)
    },
    onError: (e) => {
      toast.error(refusal(e) ?? t('somethingWentWrong'))
    },
  })

  if (!isCorrectable(payment.tender) || payment.partPaymentId != null) return null
  const others = CORRECTABLE.filter((tender) => tender !== payment.tender)

  return (
    <>
      <Button
        type='button'
        variant='ghost'
        size='sm'
        className='text-muted-foreground h-7 px-2'
        onClick={() => {
          setTo(null)
          setOpen(true)
        }}
      >
        {t('changeAction')}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('changePaymentMethodQuestion')}
        desc={
          <div className='space-y-3'>
            <p>{t('changePaymentMethodConsequence')}</p>
            <div className='flex gap-2'>
              {others.map((tender) => (
                <Button
                  key={tender}
                  type='button'
                  variant={to === tender ? 'default' : 'outline'}
                  size='sm'
                  onClick={() => setTo(tender)}
                >
                  <TenderLabel tender={tender} />
                </Button>
              ))}
            </div>
          </div>
        }
        confirmText={t('save')}
        disabled={to === null}
        isLoading={change.isPending}
        handleConfirm={() => {
          if (to) change.mutate({ path: { id: ticketId, paymentId: toNumber(payment.id) }, body: { tender: to } })
        }}
      />
    </>
  )
}
