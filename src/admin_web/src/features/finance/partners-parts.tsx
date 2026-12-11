import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { type PartnerView } from '@ninja/api/finance'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { formatDay } from '@/lib/business-day'
import { downloadCsv } from '@/lib/csv'
import { useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { DatePicker } from '@/components/date-picker'
import { ExportButton } from '@/components/export-button'
import { MoneyInput } from '@/components/unit-input'
import { LedgerList } from './components/ledger-list'
import { FINANCE_SOURCE, PARTNER_ENTRY, partnerEntryLabel, sourceLabel } from './format'
import { partnerLedgerQueryOptions } from './queries'
import { useFinanceActions } from './use-finance-actions'

export function PartnerLedger({ partner }: { partner: PartnerView }) {
  const t = useT()
  const partnerId = toNumber(partner.id)
  const ledger = useQuery(partnerLedgerQueryOptions(partnerId))
  const { postPartnerEntry, voidPartnerEntry, isCorrecting, isPending } = useFinanceActions()

  const [adding, setAdding] = useState(false)
  const [type, setType] = useState(String(PARTNER_ENTRY.contribution))
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(formatDay(new Date()))
  const [note, setNote] = useState('')

  const balance = toNumber(ledger.data?.balance ?? partner.balance)

  const exportCsv = () =>
    downloadCsv(
      `partner-${partner.name}`,
      [t('date'), t('type'), t('note'), t('source'), t('amount')],
      (ledger.data?.entries ?? []).map((e) => [
        e.date,
        partnerEntryLabel(e.type, t),
        e.note,
        sourceLabel(e.source, e.recordedBy, t),
        toNumber(e.signed),
      ])
    )

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await postPartnerEntry(partnerId, {
        type: Number(type),
        amount: parseFloat(amount),
        date,
        note: note.trim() || null,
      })
      setAdding(false)
      setAmount('')
      setNote('')
    } catch {
      // toasted by useFinanceActions
    }
  }

  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div>
          <div className='text-muted-foreground text-xs'>{balance < 0 ? t('partnerDrewNet') : t('partnerBalance')}</div>
          <div className={cn('text-lg font-semibold tabular-nums', balance < 0 && 'text-destructive')}>
            {formatEgp(Math.abs(balance))}
          </div>
        </div>
        {!adding && (
          <div className='flex gap-2'>
            <ExportButton size='sm' onExport={exportCsv} disabled={(ledger.data?.entries.length ?? 0) === 0} />
            <Button type='button' variant='outline' size='sm' onClick={() => setAdding(true)}>
              <Plus />
              {t('addLedgerEntry')}
            </Button>
          </div>
        )}
      </div>

      {adding && (
        <form onSubmit={submit} className='bg-muted/40 space-y-3 rounded-lg border p-3'>
          <div className='grid gap-3 sm:grid-cols-3'>
            <div className='flex flex-col gap-1.5'>
              <Label>{t('type')}</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className='h-9 w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[PARTNER_ENTRY.contribution, PARTNER_ENTRY.drawing].map((v) => (
                    <SelectItem key={v} value={String(v)}>
                      {partnerEntryLabel(v, t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='partner-amount'>{t('amount')}</Label>
              <MoneyInput
                id='partner-amount'
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='partner-date'>{t('date')}</Label>
              <DatePicker id='partner-date' value={date} onChange={setDate} disabled={(d) => d > new Date()} />
            </div>
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='partner-note'>{t('note')}</Label>
            <Input id='partner-note' value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className='flex justify-end gap-2'>
            <Button type='button' variant='ghost' size='sm' onClick={() => setAdding(false)}>
              {t('cancel')}
            </Button>
            <Button type='submit' size='sm' disabled={isPending || !(parseFloat(amount) > 0)}>
              {isPending && <Spinner />}
              {t('post')}
            </Button>
          </div>
        </form>
      )}

      {ledger.isLoading ? (
        <Skeleton className='h-24' />
      ) : (
        <LedgerList
          emptyMessage={t('ledgerEmpty')}
          lines={(ledger.data?.entries ?? []).map((e) => ({
            id: e.id,
            label: partnerEntryLabel(e.type, t),
            signed: e.signed,
            date: e.date,
            note: e.note,
            source: e.source,
            recordedBy: e.recordedBy,
            amountWas: e.amount,
            voidedAt: e.voidedAt,
            voidReason: e.voidReason,
            // A line an expense made follows the expense
            voidable: toNumber(e.source) === FINANCE_SOURCE.manual && !e.reference,
          }))}
          onVoid={(entryId, reason) => voidPartnerEntry(partnerId, entryId, reason)}
          isVoiding={isCorrecting}
        />
      )}
    </div>
  )
}
