import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, Truck } from 'lucide-react'
import { type SupplierView } from '@ninja/api/finance'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ninja/ui/select'
import { Switch } from '@ninja/ui/switch'
import { formatDay } from '@/lib/business-day'
import { downloadCsv } from '@/lib/csv'
import { useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { showPhone } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { DatePicker } from '@/components/date-picker'
import { EmptyState } from '@/components/empty-state'
import { EntityAvatar } from '@/components/entity-avatar'
import { ErrorState } from '@/components/error-state'
import { ExportButton } from '@/components/export-button'
import { Main } from '@/components/layout/main'
import { ListRow } from '@/components/list-row'
import { Money } from '@/components/money'
import { PageHeader } from '@/components/page-header'
import { MoneyInput } from '@/components/unit-input'
import { AccountsTabs } from './accounts-tabs'
import { LedgerList } from './components/ledger-list'
import { FINANCE_SOURCE, sourceLabel, SUPPLIER_ENTRY, supplierEntryLabel } from './format'
import { supplierLedgerQueryOptions, suppliersQueryOptions } from './queries'
import { SupplierSheet, route } from './suppliers-parts'
import { useFinanceActions } from './use-finance-actions'

/**
 * Who the business buys from and what it owes each of them at this branch.
 * Deliveries land on an account from Inventory's receipts, payments from
 * the till; the sheet shows the account and takes a payment, credit or
 * invoice keyed in by hand.
 */
export function Suppliers() {
  const t = useT()
  const navigate = route.useNavigate()
  const search = route.useSearch()
  const showInactive = search.inactive === true

  const suppliers = useQuery(suppliersQueryOptions(showInactive))
  const [adding, setAdding] = useState(false)

  const open = (supplier?: number) =>
    navigate({
      search: (prev) => ({ ...prev, supplier: supplier ?? undefined }),
    })

  const rows = suppliers.data ?? []
  const totalOwed = rows.reduce((sum, s) => sum + Math.max(0, toNumber(s.balance)), 0)
  const selected = rows.find((s) => toNumber(s.id) === search.supplier) ?? null

  return (
    <>
      <Main>
        <PageHeader
          title={t('accountsNav')}
          badge={
            totalOwed > 0 ? (
              <span className='text-muted-foreground text-sm tabular-nums'>
                {t('owedToSuppliers', { amount: formatEgp(totalOwed) })}
              </span>
            ) : null
          }
          actions={
            <Button size='sm' onClick={() => setAdding(true)}>
              <Plus />
              {t('addSupplier')}
            </Button>
          }
        >
          <Label className='flex items-center gap-2 text-sm font-normal'>
            <Switch
              checked={showInactive}
              onCheckedChange={(checked) =>
                navigate({
                  search: (prev) => ({
                    ...prev,
                    inactive: checked || undefined,
                  }),
                })
              }
            />
            {t('showRetired')}
          </Label>
          <AccountsTabs value='suppliers' />
        </PageHeader>

        {suppliers.isError ? (
          <ErrorState error={suppliers.error} onRetry={suppliers.refetch} />
        ) : suppliers.isLoading ? (
          <Skeleton className='h-48' />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Truck}
            title={t('noSuppliers')}
            action={
              <Button onClick={() => setAdding(true)}>
                <Plus />
                {t('addSupplier')}
              </Button>
            }
          />
        ) : (
          // Whom the business owes most comes first: that is what this list is opened for
          <ul className='divide-y overflow-hidden rounded-lg border'>
            {[...rows]
              .sort((a, b) => toNumber(b.balance) - toNumber(a.balance))
              .map((s) => {
                const balance = toNumber(s.balance)
                return (
                  <li
                    key={String(s.id)}
                    className='hover:bg-muted cursor-pointer px-4 py-3'
                    onClick={() => open(toNumber(s.id))}
                  >
                    <ListRow
                      className={cn(!s.isActive && 'opacity-60')}
                      leading={<EntityAvatar name={s.name ?? ''} />}
                      title={<span className={cn(!s.isActive && 'line-through')}>{s.name}</span>}
                      meta={s.phone ? <span dir='ltr'>{showPhone(s.phone)}</span> : null}
                      trailing={
                        balance < 0 ? (
                          <span className='text-success'>{formatEgp(-balance)}</span>
                        ) : (
                          <Money value={balance} strong dashZero />
                        )
                      }
                      trailingMeta={
                        balance > 0 ? (
                          <span className='text-muted-foreground text-xs'>{t('weOwe')}</span>
                        ) : balance < 0 ? (
                          <span className='text-success text-xs'>{t('creditWithSupplier')}</span>
                        ) : null
                      }
                    />
                  </li>
                )
              })}
          </ul>
        )}
      </Main>

      <SupplierSheet
        supplier={selected}
        isNew={adding}
        onClose={() => {
          setAdding(false)
          open()
        }}
      />
    </>
  )
}

export function SupplierLedger({ supplier }: { supplier: SupplierView }) {
  const t = useT()
  const supplierId = toNumber(supplier.id)
  const ledger = useQuery(supplierLedgerQueryOptions(supplierId))
  const { postSupplierEntry, voidSupplierEntry, isCorrecting, isPending } = useFinanceActions()

  const [adding, setAdding] = useState(false)
  const [type, setType] = useState(String(SUPPLIER_ENTRY.payment))
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(formatDay(new Date()))
  const [note, setNote] = useState('')

  const balance = toNumber(ledger.data?.balance ?? supplier.balance)

  const exportCsv = () =>
    downloadCsv(
      `supplier-${supplier.name}`,
      [t('date'), t('type'), t('note'), t('source'), t('amount')],
      (ledger.data?.entries ?? []).map((e) => [
        e.date,
        supplierEntryLabel(e.type, t),
        e.note,
        sourceLabel(e.source, e.recordedBy, t),
        toNumber(e.signed),
      ])
    )

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await postSupplierEntry(supplierId, {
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
          <div className='text-muted-foreground text-xs'>{balance < 0 ? t('supplierOwesUs') : t('weOwe')}</div>
          <div className='text-lg font-semibold tabular-nums'>{formatEgp(Math.abs(balance))}</div>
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
                  {[SUPPLIER_ENTRY.payment, SUPPLIER_ENTRY.credit, SUPPLIER_ENTRY.invoice].map((v) => (
                    <SelectItem key={v} value={String(v)}>
                      {supplierEntryLabel(v, t)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='sup-amount'>{t('amount')}</Label>
              <MoneyInput
                id='sup-amount'
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div className='flex flex-col gap-1.5'>
              <Label htmlFor='sup-date'>{t('date')}</Label>
              <DatePicker id='sup-date' value={date} onChange={setDate} disabled={(d) => d > new Date()} />
            </div>
          </div>
          <div className='flex flex-col gap-1.5'>
            <Label htmlFor='sup-note'>{t('note')}</Label>
            <Input id='sup-note' value={note} onChange={(e) => setNote(e.target.value)} />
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
            label: supplierEntryLabel(e.type, t),
            signed: e.signed,
            date: e.date,
            note: e.note,
            source: e.source,
            recordedBy: e.recordedBy,
            amountWas: e.amount,
            voidedAt: e.voidedAt,
            voidReason: e.voidReason,
            voidable: toNumber(e.source) === FINANCE_SOURCE.manual,
          }))}
          onVoid={(entryId, reason) => voidSupplierEntry(supplierId, entryId, reason)}
          isVoiding={isCorrecting}
        />
      )}
    </div>
  )
}
