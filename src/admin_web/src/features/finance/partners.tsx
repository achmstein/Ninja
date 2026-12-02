import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { Handshake, Plus } from 'lucide-react'
import { type PartnerView } from '@ninja/api/finance'
import { Checkbox } from '@ninja/ui/checkbox'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { useAllowedBranches } from '@ninja/web-core/branches'
import { useBranchStore } from '@/stores/branch-store'
import { useLocalized, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { editablePhone, showPhone } from '@/lib/phone'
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
import { Dot, ListRow } from '@/components/list-row'
import { Money } from '@/components/money'
import { PageHeader } from '@/components/page-header'
import { Section } from '@/components/section'
import { UnitInput } from '@/components/unit-input'
import { AccountsTabs } from './accounts-tabs'
import { remainingShare, shareFits } from './partner-shares'
import { PartnerLedger } from './partners-parts'
import { partnersQueryOptions } from './queries'
import { useFinanceActions } from './use-finance-actions'

const route = getRouteApi('/_authenticated/finance/partners')

/**
 * The owners of this branch and their money in it: what each put in,
 * what each took, and the balance. Drawings from the till land here on
 * their own; the sheet takes the rest by hand. Never part of the P&L.
 */
export function Partners() {
  const t = useT()
  const navigate = route.useNavigate()
  const search = route.useSearch()

  const activeBranchId = useBranchStore((s) => s.branchId)
  const partners = useQuery(partnersQueryOptions(true))
  const [adding, setAdding] = useState(false)
  const percent = new Intl.NumberFormat(undefined, {
    style: 'percent',
    maximumFractionDigits: 1,
  })

  // This branch's share, as the list shows it
  const shareHere = (p: PartnerView) =>
    toNumber(p.shares.find((s) => toNumber(s.branchId) === activeBranchId)?.percent ?? 0)

  const open = (partner?: number) => navigate({ search: (prev) => ({ ...prev, partner: partner ?? undefined }) })

  const rows = partners.data ?? []
  const selected = rows.find((p) => toNumber(p.id) === search.partner) ?? null

  return (
    <>
      <Main>
        <PageHeader
          title={t('accountsNav')}
          actions={
            <Button size='sm' onClick={() => setAdding(true)}>
              <Plus />
              {t('addPartner')}
            </Button>
          }
        >
          <AccountsTabs value='partners' />
        </PageHeader>

        {partners.isError ? (
          <ErrorState error={partners.error} onRetry={partners.refetch} />
        ) : partners.isLoading ? (
          <Skeleton className='h-48' />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Handshake}
            title={t('noPartners')}
            action={
              <Button onClick={() => setAdding(true)}>
                <Plus />
                {t('addPartner')}
              </Button>
            }
          />
        ) : (
          <ul className='divide-y overflow-hidden rounded-lg border'>
            {rows.map((p) => {
              const balance = toNumber(p.balance)
              const share = shareHere(p)
              return (
                <li
                  key={String(p.id)}
                  className='hover:bg-muted cursor-pointer px-4 py-3'
                  onClick={() => open(toNumber(p.id))}
                >
                  <ListRow
                    className={cn(!p.isActive && 'opacity-60')}
                    leading={<EntityAvatar name={p.name ?? ''} />}
                    title={<span className={cn(!p.isActive && 'line-through')}>{p.name}</span>}
                    meta={
                      <>
                        {/* Their share of this branch's profit, the reason they are here */}
                        <span className='tabular-nums'>
                          {t('profitShare')} {share > 0 ? percent.format(share / 100) : '—'}
                        </span>
                        {p.phone && (
                          <>
                            <Dot />
                            <span dir='ltr'>{showPhone(p.phone)}</span>
                          </>
                        )}
                      </>
                    }
                    trailing={
                      balance < 0 ? (
                        <span className='text-destructive'>
                          {t('partnerDrewNet')} {formatEgp(-balance)}
                        </span>
                      ) : (
                        <Money value={balance} strong dashZero />
                      )
                    }
                    trailingMeta={
                      balance !== 0 ? (
                        <span className='text-muted-foreground text-xs'>{t('partnerBalance')}</span>
                      ) : null
                    }
                  />
                </li>
              )
            })}
          </ul>
        )}
      </Main>

      <PartnerSheet
        partner={selected}
        isNew={adding}
        onClose={() => {
          setAdding(false)
          open()
        }}
      />
    </>
  )
}

function PartnerSheet({
  partner,
  isNew,
  onClose,
}: {
  partner: PartnerView | null
  isNew: boolean
  onClose: () => void
}) {
  const t = useT()
  const open = isNew || partner !== null

  return (
    <EntitySheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={isNew ? t('addPartner') : (partner?.name ?? '')}
      flush
    >
      {isNew ? (
        <Section title={t('details')}>
          <PartnerForm key='new' partner={null} onSaved={onClose} />
        </Section>
      ) : partner ? (
        <>
          <Section title={t('details')}>
            <PartnerForm key={String(partner.id)} partner={partner} onSaved={() => {}} />
          </Section>
          <Section title={t('account')}>
            <PartnerLedger partner={partner} />
          </Section>
        </>
      ) : null}
    </EntitySheet>
  )
}

function PartnerForm({ partner, onSaved }: { partner: PartnerView | null; onSaved: () => void }) {
  const t = useT()
  const localized = useLocalized()
  const { savePartner, isPending } = useFinanceActions()
  const { branches } = useAllowedBranches()
  const activeBranchId = useBranchStore((s) => s.branchId)

  // Every partner, to say what is left of each branch's profit (the
  // list's own query, so from the cache)
  const everyone = useQuery(partnersQueryOptions(true))
  const editingId = partner ? toNumber(partner.id) : null
  const left = (branchId: number) => remainingShare(everyone.data, branchId, editingId)

  const [name, setName] = useState(partner?.name ?? '')
  const [phone, setPhone] = useState(() => editablePhone(partner?.phone))
  // Branch → share of its profit, in percent (as typed); a branch not in
  // the map is not theirs. A new partner starts with what is left, not 100%.
  const [shares, setShares] = useState<Map<number, string>>(() =>
    partner
      ? new Map(partner.shares.map((s) => [toNumber(s.branchId), String(toNumber(s.percent))]))
      : activeBranchId !== null
        ? new Map([[activeBranchId, String(left(activeBranchId))]])
        : new Map()
  )
  const [isActive, setIsActive] = useState(partner?.isActive ?? true)

  const toggleBranch = (id: number, checked: boolean) =>
    setShares((prev) => {
      const next = new Map(prev)
      if (checked) next.set(id, next.get(id) ?? String(left(id)))
      else next.delete(id)
      return next
    })
  const setShare = (id: number, value: string) => setShares((prev) => new Map(prev).set(id, value))

  const shareList = [...shares].map(([branchId, percent]) => ({
    branchId,
    percent: parseFloat(percent) || 0,
  }))
  // No branch's shares may add up to more than 100% (the server refuses it too)
  const sharesValid = shareList.every((s) => shareFits(s.percent, left(s.branchId)))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await savePartner({
        id: partner ? toNumber(partner.id) : null,
        name: name.trim(),
        phone: phone.trim() || null,
        userId: partner?.userId ?? null,
        shares: shareList,
        isActive,
      })
      onSaved()
    } catch {
      // toasted by useFinanceActions
    }
  }

  return (
    <form id='partner-form' onSubmit={submit} className='space-y-4'>
      <div className='grid gap-4 sm:grid-cols-2'>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='partner-name'>{t('name')}</Label>
          <Input
            id='partner-name'
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus={!partner}
            required
          />
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='partner-phone'>{t('phone')}</Label>
          <Input
            id='partner-phone'
            value={phone}
            inputMode='tel'
            dir='ltr'
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div className='flex flex-col gap-1.5 sm:col-span-2'>
          <Label>{t('partnerBranches')}</Label>
          <div className='flex flex-col gap-2'>
            {branches.map((branch) => {
              const id = toNumber(branch.id)
              const inputId = `partner-branch-${id}`
              const held = shares.has(id)
              return (
                <div key={id} className='flex h-9 items-center gap-3'>
                  <Label htmlFor={inputId} className='flex min-w-32 items-center gap-2 text-sm font-normal'>
                    <Checkbox
                      id={inputId}
                      checked={held}
                      onCheckedChange={(checked) => toggleBranch(id, checked === true)}
                    />
                    {localized(branch.name)}
                  </Label>
                  {held && (
                    <div className='flex items-center gap-1.5 text-sm'>
                      <UnitInput
                        type='number'
                        min='0'
                        max={String(left(id))}
                        step='any'
                        inputMode='decimal'
                        aria-label={t('profitShare')}
                        className='w-24'
                        inputClassName='text-end'
                        unit='%'
                        value={shares.get(id) ?? ''}
                        onChange={(e) => setShare(id, e.target.value)}
                      />
                      <span className='text-muted-foreground'>{t('ofProfit')}</span>
                      <span
                        className={cn(
                          'text-xs tabular-nums',
                          shareFits(parseFloat(shares.get(id) ?? '') || 0, left(id))
                            ? 'text-muted-foreground'
                            : 'text-destructive'
                        )}
                      >
                        {t('shareLeft', { pct: String(left(id)) })}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {partner && <SwitchRow title={t('active')} checked={isActive} onCheckedChange={setIsActive} />}
      <SheetActions>
        <Button
          type='submit'
          form='partner-form'
          disabled={name.trim() === '' || shares.size === 0 || !sharesValid || isPending}
        >
          {isPending && <Spinner />}
          {partner ? t('save') : t('addPartner')}
        </Button>
      </SheetActions>
    </form>
  )
}
