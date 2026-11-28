import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useT } from '@/lib/i18n'
import { planLabelKey, TENANT_PLANS, type TenantPlanName } from '@/lib/tenant'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { DatePicker } from '@/components/date-picker'
import { listNodesOptions } from './api/queries'
import { type DialogProps } from './dialogs'

/** Today plus some days, as a date input wants it. */
export function dateInputValue(daysFromNow: number, from?: string | null): string {
  const base = from && new Date(from) > new Date() ? new Date(from) : new Date()
  base.setDate(base.getDate() + daysFromNow)
  return base.toISOString().slice(0, 10)
}

/** A demo becomes a customer, on the plan picked here, paid through the date picked here. */
export function ConvertDialog({
  open,
  onOpenChange,
  isPending,
  name,
  currentPlan,
  onConfirm,
}: DialogProps & {
  name: string
  currentPlan: TenantPlanName
  onConfirm: (plan: TenantPlanName, paidThrough: string) => void
}) {
  const t = useT()
  const [plan, setPlan] = useState<TenantPlanName>(currentPlan)
  const [paidThrough, setPaidThrough] = useState(() => dateInputValue(30))

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size='sm'>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('convertTitle', { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t('convertNote')}</AlertDialogDescription>
        </AlertDialogHeader>
        <div className='grid gap-2'>
          <Label htmlFor='convert-plan'>{t('plan')}</Label>
          <Select value={plan} onValueChange={(v) => setPlan(v as TenantPlanName)}>
            <SelectTrigger id='convert-plan' className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TENANT_PLANS.map((p) => (
                <SelectItem key={p} value={p}>
                  {t(planLabelKey[p])}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Label htmlFor='convert-paid-through' className='mt-2'>
            {t('paidThrough')}
          </Label>
          <DatePicker id='convert-paid-through' value={paidThrough} onChange={setPaidThrough} />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{t('cancel')}</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending || !paidThrough}
            onClick={(e) => {
              e.preventDefault()
              onConfirm(plan, paidThrough)
            }}
          >
            {isPending && <Spinner />}
            {t('convert')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** A payment that came in: how much, in what, and through when it pays. */
export function RecordPaymentDialog({
  open,
  onOpenChange,
  isPending,
  currency,
  paidThrough,
  onConfirm,
}: DialogProps & {
  currency: string
  paidThrough: string | null | undefined
  onConfirm: (payment: {
    amount: number
    currency: string
    periodEnd: string
    reference?: string
    note?: string
  }) => void
}) {
  const t = useT()
  const [amount, setAmount] = useState('')
  const [code, setCode] = useState(currency)
  const [periodEnd, setPeriodEnd] = useState(() => dateInputValue(30, paidThrough))
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const value = Number(amount)
  const valid = value > 0 && /^[A-Za-z]{3}$/.test(code) && periodEnd !== ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-sm'>
        <DialogHeader>
          <DialogTitle>{t('recordPayment')}</DialogTitle>
          <DialogDescription>{t('recordPaymentNote')}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-3'>
          <div className='grid grid-cols-[1fr_5rem] gap-2'>
            <div className='grid gap-2'>
              <Label htmlFor='payment-amount'>{t('amount')}</Label>
              <Input
                id='payment-amount'
                type='number'
                min={0}
                step='0.01'
                inputMode='decimal'
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
              />
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='payment-currency'>{t('currency')}</Label>
              <Input
                id='payment-currency'
                value={code}
                maxLength={3}
                className='font-mono uppercase'
                dir='ltr'
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </div>
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='payment-period-end'>{t('periodEnd')}</Label>
            <DatePicker id='payment-period-end' value={periodEnd} onChange={setPeriodEnd} />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='payment-reference'>{t('reference')}</Label>
            <Input
              id='payment-reference'
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder={t('referencePlaceholder')}
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='payment-note'>{t('note')}</Label>
            <Input id='payment-note' value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button
            disabled={!valid || isPending}
            onClick={() =>
              onConfirm({
                amount: value,
                currency: code.toUpperCase(),
                periodEnd,
                reference: reference.trim() || undefined,
                note: note.trim() || undefined,
              })
            }
          >
            {isPending && <Spinner />}
            {t('recordPayment')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** The stack stops for non-payment; the owner is told. */
export function SuspendDialog({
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
          <AlertDialogTitle>{t('suspendTitle', { name })}</AlertDialogTitle>
          <AlertDialogDescription>{t('suspendNote')}</AlertDialogDescription>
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
            {isPending && <Spinner />}
            {t('suspend')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * The business's stack to another node, with its data, realm and passwords:
 * minutes of downtime, undone if anything fails before the switch. The node
 * is picked here, or left to placement (the most room, one labelled for its
 * kind first); its own node is never offered.
 */
export function MoveDialog({
  open,
  onOpenChange,
  isPending,
  name,
  currentNodeId,
  onConfirm,
}: DialogProps & {
  name: string
  currentNodeId: number
  onConfirm: (nodeId: number | null) => void
}) {
  const t = useT()
  const nodes = useQuery({ ...listNodesOptions(), enabled: open })
  const [nodeId, setNodeId] = useState<string>('auto')
  const choices = (nodes.data ?? []).filter((n) => Number(n.id) !== currentNodeId && n.status === 'Active')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('moveTitle', { name })}</DialogTitle>
          <DialogDescription>{t('moveNote')}</DialogDescription>
        </DialogHeader>
        <div className='grid gap-1.5'>
          <Label>{t('moveTo')}</Label>
          <Select value={nodeId} onValueChange={setNodeId}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='auto'>{t('moveWhereRoom')}</SelectItem>
              {choices.map((n) => (
                <SelectItem key={String(n.id)} value={String(n.id)}>
                  {n.name}
                  {n.roomFor !== null &&
                    ` · ${t('nodeRoom').toLowerCase()} ${Number(n.roomFor) > 999 ? '∞' : String(n.roomFor)}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant='outline' disabled={isPending} onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button disabled={isPending} onClick={() => onConfirm(nodeId === 'auto' ? null : Number(nodeId))}>
            {isPending && <Spinner />}
            {t('move')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
