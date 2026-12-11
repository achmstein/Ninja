import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { isOwner } from '@/config/oidc-config'
import { ArrowLeft, Ban, CircleCheck, Merge, Pencil, MessageCircle, MoreHorizontal } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@ninja/ui/dropdown-menu'
import { useFeatures } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { showPhone, whatsAppLink } from '@/lib/phone'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ErrorState } from '@/components/error-state'
import { SectionCard } from '@/components/section-card'
import { customersKeys, useCustomer } from '../hooks/use-customers'
import { customersService } from '../services/customers-service'
import { getCustomerDisplayName, getCustomerInitials, type Customer } from '../types'
import { AddedAtCounterBadge } from './counter-customer'
import { CustomerAddresses } from './customer-addresses'
import { LoyaltySection, OrderFacts, RecentOrders } from './customer-panel-parts'
import { TabSection } from './customer-tab-section'
import { EditCustomerDialog } from './edit-customer-dialog'
import { MergeCustomerDialog } from './merge-customer-dialog'
import { useSendAppLink } from './use-send-app-link'

type CustomerPanelProps = {
  customerId: string
  onBack: () => void
  /** Show another customer in this panel's place: the one this was merged into */
  onOpenCustomer?: (id: string) => void
}

/**
 * One customer as a page: who this person is and what they have ordered in
 * a line, then the three things the business keeps about them, each a card
 * with where they stand, what can be done about it, and the lines that led
 * there: the tab and the points side by side, the orders under them. Loads
 * its own customer, so a link carrying only an id opens the same page.
 */
export function CustomerPanel({ customerId, onBack, onOpenCustomer }: CustomerPanelProps) {
  const t = useT()
  const query = useCustomer(customerId)

  if (query.isLoading) {
    return (
      <div className='space-y-4 p-4'>
        <Skeleton className='h-12 w-64' />
        <Skeleton className='h-24' />
        <Skeleton className='h-24' />
      </div>
    )
  }
  if (query.isError || !query.data) {
    return <ErrorState error={query.error ?? new Error(t('somethingWentWrong'))} onRetry={() => query.refetch()} />
  }
  return <CustomerHub customer={query.data} onBack={onBack} onOpenCustomer={onOpenCustomer} />
}

function CustomerHub({
  customer,
  onBack,
  onOpenCustomer,
}: {
  customer: Customer
  onBack: () => void
  onOpenCustomer?: (id: string) => void
}) {
  const t = useT()
  const features = useFeatures()
  const queryClient = useQueryClient()
  const name = getCustomerDisplayName(customer)
  const [toggleOpen, setToggleOpen] = useState(false)
  const [mergeOpen, setMergeOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  // Two histories become one for good: the owner's call (Identity says the same)
  const owner = isOwner(useAuth().user)
  const appLink = useSendAppLink(customer)

  const toggleEnabled = useMutation({
    mutationFn: () => customersService.toggleEnabled(customer.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customersKeys.all })
      toast.success(customer.enabled ? t('accountDisabled') : t('accountEnabled'))
      setToggleOpen(false)
    },
    onError: () => toast.error(t('somethingWentWrong')),
  })

  return (
    <div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto'>
      <div className='flex flex-none items-center justify-between gap-2'>
        <div className='flex min-w-0 items-center gap-3'>
          <Button size='icon' variant='ghost' className='-ms-2' onClick={onBack} aria-label={t('customers')}>
            <ArrowLeft className='rtl:rotate-180' />
          </Button>
          <Avatar className='size-10'>
            <AvatarFallback className='bg-muted text-muted-foreground'>{getCustomerInitials(customer)}</AvatarFallback>
          </Avatar>
          <div className='min-w-0'>
            <div className='flex items-center gap-2'>
              <h1 className='truncate text-lg font-semibold tracking-tight'>{name}</h1>
              {!customer.enabled && <Badge variant='danger'>{t('disabled')}</Badge>}
              {customer.addedAtCounter && <AddedAtCounterBadge />}
            </div>
            {/* One way to reach them, not everything known about them: the
                phone (with WhatsApp, from the owner's own account), or the
                email of someone who gave no phone */}
            <p className='text-muted-foreground flex items-center gap-1.5 truncate text-xs'>
              {showPhone(customer.phoneNumber) || customer.email || customer.username}
              {customer.phoneNumber && (
                <a
                  href={whatsAppLink(customer.phoneNumber)}
                  target='_blank'
                  rel='noreferrer'
                  aria-label='WhatsApp'
                  className='text-emerald-600'
                >
                  <MessageCircle className='size-3.5' />
                </a>
              )}
            </p>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size='icon' variant='ghost' aria-label={t('actions')}>
              <MoreHorizontal className='h-4 w-4' />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuItem onClick={() => setEditOpen(true)}>
              <Pencil className='h-4 w-4' />
              {t('editCustomerDetails')}
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to='/orders' search={{ q: name }}>
                {t('viewAllOrders')}
              </Link>
            </DropdownMenuItem>
            {appLink.item}
            {owner && (
              <DropdownMenuItem onClick={() => setMergeOpen(true)}>
                <Merge className='h-4 w-4' />
                {t('mergeCustomer')}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant={customer.enabled ? 'destructive' : 'default'}
              onClick={() => setToggleOpen(true)}
            >
              {customer.enabled ? <Ban className='h-4 w-4' /> : <CircleCheck className='h-4 w-4' />}
              {customer.enabled ? t('disableAccount') : t('enableAccount')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <OrderFacts customerId={customer.id} />

      {/* What they owe and the points they hold, side by side where there is room */}
      {(features.tabs || features.loyalty) && (
        <div className={cn('grid flex-none gap-4', features.tabs && features.loyalty && 'lg:grid-cols-2')}>
          {features.tabs && (
            <SectionCard title={t('tab')}>
              <TabSection key={customer.id} customer={customer} />
            </SectionCard>
          )}
          {features.loyalty && (
            <SectionCard title={t('loyalty')}>
              <LoyaltySection key={customer.id} customer={customer} />
            </SectionCard>
          )}
        </div>
      )}
      <CustomerAddresses key={customer.id} customerId={customer.id} />
      <SectionCard
        title={t('recentOrders')}
        action={
          <Button variant='link' size='sm' className='h-auto p-0' asChild>
            <Link to='/orders' search={{ q: name }}>
              {t('viewAllOrders')}
            </Link>
          </Button>
        }
      >
        <RecentOrders customerId={customer.id} />
      </SectionCard>

      <ConfirmDialog
        open={toggleOpen}
        onOpenChange={setToggleOpen}
        destructive={customer.enabled}
        title={customer.enabled ? t('disableAccount') : t('enableAccount')}
        confirmText={customer.enabled ? t('disableAccount') : t('enableAccount')}
        isLoading={toggleEnabled.isPending}
        handleConfirm={() => toggleEnabled.mutate()}
      />
      {appLink.dialog}
      <EditCustomerDialog customer={customer} open={editOpen} onOpenChange={setEditOpen} />
      {owner && (
        <MergeCustomerDialog
          customer={customer}
          open={mergeOpen}
          onOpenChange={setMergeOpen}
          onMerged={(intoId) => (onOpenCustomer ?? onBack)(intoId)}
        />
      )}
    </div>
  )
}
