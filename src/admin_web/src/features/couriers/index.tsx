import { useState } from 'react'
import { AxiosError } from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plug, Plus, Truck } from 'lucide-react'
import { type CourierProviderView } from '@ninja/api/ordering/types.gen'
import { type CourierBalanceView } from '@ninja/api/sales/types.gen'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { useT, type TranslationKey } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/empty-state'
import { EntityAvatar } from '@/components/entity-avatar'
import { EntitySheet, SheetActions } from '@/components/entity-sheet'
import { ErrorState } from '@/components/error-state'
import { SwitchRow } from '@/components/field'
import { Main } from '@/components/layout/main'
import { ListRow } from '@/components/list-row'
import { Money } from '@/components/money'
import { PageHeader } from '@/components/page-header'
import { Section } from '@/components/section'
import { addCourierProviderMutation, updateCourierProviderMutation } from './api/mutations'
import { getCourierBalancesOptions, getCourierProvidersOptions, getCourierProvidersQueryKey } from './api/queries'
import { CourierAccount } from './courier-account'
import { CourierConnection } from './courier-connection'
import { RemoveCourier } from './remove-courier'

/** The server's own words for a refusal, when it gave some */
export const refusal = (error: unknown) =>
  error instanceof AxiosError && typeof error.response?.data?.detail === 'string'
    ? (error.response.data.detail as string)
    : null

/** What became of a courier's delivery, in the admin's words */
export const outcomeKey: Record<string, TranslationKey> = {
  Pending: 'courierOutcomePending',
  Settled: 'courierOutcomeSettled',
  Short: 'courierOutcomeShort',
  AlreadySettled: 'courierOutcomeAlreadySettled',
  Failed: 'courierOutcomeFailed',
}

/**
 * The courier companies the business hands deliveries to when it has no rider
 * for one, and the money between them: what each company's couriers collected
 * for the business, its fees, what was settled, and so what is owed either way.
 * The till offers the companies switched on, after the branch's riders.
 */
export function Couriers() {
  const t = useT()
  const providers = useQuery(getCourierProvidersOptions())
  const balances = useQuery(getCourierBalancesOptions())
  const [adding, setAdding] = useState(false)
  const [openId, setOpenId] = useState<number | null>(null)

  const rows = providers.data ?? []
  const balanceOf = (id: number) => (balances.data ?? []).find((b) => toNumber(b.providerId) === id)
  const owedToUs = (balances.data ?? []).reduce((sum, b) => sum + Math.max(0, toNumber(b.balance)), 0)
  const selected = rows.find((p) => toNumber(p.id) === openId) ?? null

  return (
    <>
      <Main>
        <PageHeader
          title={t('couriersNav')}
          badge={
            owedToUs > 0 ? (
              <span className='text-muted-foreground text-sm tabular-nums'>
                {t('couriersOweUs', { amount: formatEgp(owedToUs) })}
              </span>
            ) : null
          }
          actions={
            <Button size='sm' onClick={() => setAdding(true)}>
              <Plus />
              {t('addCourierCompany')}
            </Button>
          }
        />

        {providers.isError ? (
          <ErrorState error={providers.error} onRetry={providers.refetch} />
        ) : providers.isLoading ? (
          <Skeleton className='h-48' />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Truck}
            title={t('noCourierCompanies')}
            description={t('noCourierCompaniesHint')}
            action={
              <Button onClick={() => setAdding(true)}>
                <Plus />
                {t('addCourierCompany')}
              </Button>
            }
          />
        ) : (
          <ul className='divide-y overflow-hidden rounded-lg border'>
            {rows.map((p) => {
              const id = toNumber(p.id)
              const balance = balanceOf(id)
              const owed = toNumber(balance?.balance)
              return (
                <li key={id} className='hover:bg-muted cursor-pointer px-4 py-3' onClick={() => setOpenId(id)}>
                  <ListRow
                    className={cn(!p.isActive && 'opacity-60')}
                    leading={<EntityAvatar name={p.name ?? ''} />}
                    title={
                      <span className='flex items-center gap-1.5'>
                        <span className={cn(!p.isActive && 'line-through')}>{p.name}</span>
                        {p.isConnected && (
                          <Plug className='text-muted-foreground size-3.5' aria-label={t('courierConnected')} />
                        )}
                      </span>
                    }
                    meta={
                      <span className='tabular-nums'>
                        {t('courierDeliveries', {
                          count: toNumber(balance?.deliveries),
                        })}
                        {p.defaultFee != null && (
                          <>
                            {' · '}
                            {t('courierUsualFee', {
                              amount: formatEgp(toNumber(p.defaultFee)),
                            })}
                          </>
                        )}
                      </span>
                    }
                    trailing={<Money value={Math.abs(owed)} strong dashZero />}
                    trailingMeta={<BalanceWords balance={owed} />}
                  />
                </li>
              )
            })}
          </ul>
        )}
      </Main>

      <CourierSheet
        provider={selected}
        balance={selected ? balanceOf(toNumber(selected.id)) : undefined}
        isNew={adding}
        onClose={() => {
          setAdding(false)
          setOpenId(null)
        }}
      />
    </>
  )
}

/** Which way the money is owed, in words: never the sign alone */
export function BalanceWords({ balance }: { balance: number }) {
  const t = useT()
  if (balance > 0) return <span className='text-muted-foreground text-xs'>{t('courierOwesUs')}</span>
  if (balance < 0) return <span className='text-warning text-xs'>{t('weOweCourier')}</span>
  return null
}

function CourierSheet({
  provider,
  balance,
  isNew,
  onClose,
}: {
  provider: CourierProviderView | null
  balance: CourierBalanceView | undefined
  isNew: boolean
  onClose: () => void
}) {
  const t = useT()
  const open = isNew || provider !== null
  return (
    <EntitySheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={isNew ? t('addCourierCompany') : (provider?.name ?? '')}
      flush
    >
      {isNew ? (
        <Section title={t('details')}>
          <CourierForm key='new' provider={null} onSaved={onClose} />
        </Section>
      ) : provider ? (
        <>
          <Section title={t('details')}>
            <CourierForm key={String(provider.id)} provider={provider} onSaved={() => {}} />
          </Section>
          <Section title={t('courierConnectionTitle')}>
            <CourierConnection key={String(provider.id)} providerId={toNumber(provider.id)} />
          </Section>
          <Section title={t('account')}>
            <CourierAccount provider={provider} balance={balance} />
          </Section>
          {/* No deliveries and nothing settled: it was listed by mistake */}
          {!balance && (
            <RemoveCourier providerId={toNumber(provider.id)} name={provider.name ?? ''} onRemoved={onClose} />
          )}
        </>
      ) : null}
    </EntitySheet>
  )
}

function CourierForm({ provider, onSaved }: { provider: CourierProviderView | null; onSaved: () => void }) {
  const t = useT()
  const queryClient = useQueryClient()
  const [name, setName] = useState(provider?.name ?? '')
  const [phone, setPhone] = useState(provider?.phone ?? '')
  const [fee, setFee] = useState(provider?.defaultFee == null ? '' : String(toNumber(provider.defaultFee)))
  const [isActive, setIsActive] = useState(provider?.isActive ?? true)
  const saved = () => {
    queryClient.invalidateQueries({
      queryKey: getCourierProvidersQueryKey(),
    })
    toast.success(t('courierCompanySaved'))
    onSaved()
  }
  const add = useMutation({
    ...addCourierProviderMutation(),
    onSuccess: saved,
    onError: () => toast.error(t('somethingWentWrong')),
  })
  const update = useMutation({
    ...updateCourierProviderMutation(),
    onSuccess: saved,
    onError: () => toast.error(t('somethingWentWrong')),
  })
  const feeValue = fee.trim() === '' ? null : Number(fee.replace(',', '.'))
  const feeOk = feeValue == null || (Number.isFinite(feeValue) && feeValue >= 0)
  const busy = add.isPending || update.isPending

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const body = {
      name: name.trim(),
      phone: phone.trim() || null,
      defaultFee: feeValue,
      isActive,
    }
    if (provider)
      update.mutate({
        path: { providerId: toNumber(provider.id) },
        body,
      })
    else add.mutate({ body })
  }

  return (
    <form id='courier-form' onSubmit={submit} className='space-y-4'>
      <div className='grid gap-4 sm:grid-cols-2'>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='courier-name'>{t('name')}</Label>
          <Input
            id='courier-name'
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoFocus={!provider}
            required
          />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='courier-phone'>{t('phone')}</Label>
          <Input
            id='courier-phone'
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={30}
            inputMode='tel'
            dir='ltr'
          />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='courier-fee'>{t('courierUsualFeeLabel')}</Label>
          <Input
            id='courier-fee'
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            inputMode='decimal'
            dir='ltr'
            aria-invalid={!feeOk}
            className='tabular-nums'
          />
        </div>
      </div>
      {provider && (
        <SwitchRow
          title={t('courierOffered')}
          description={t('courierOfferedHint')}
          checked={isActive}
          onCheckedChange={setIsActive}
        />
      )}
      <SheetActions>
        <Button type='submit' form='courier-form' disabled={name.trim() === '' || !feeOk || busy}>
          {busy && <Spinner />}
          {provider ? t('save') : t('addCourierCompany')}
        </Button>
      </SheetActions>
    </form>
  )
}
