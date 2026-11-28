import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  BadgePercent,
  Ellipsis,
  ListChecks,
  Printer,
  ShoppingCart,
  Trash2,
} from 'lucide-react'
import { useLanguage, useT } from '@/lib/i18n'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { BillTitle } from '@/features/deliveries/bill-title'

/**
 * The bill's header row, ruled off like the sale pad's: the way back, the place, then
 * the two things a cashier does most (add, select) as buttons and the rest in the menu,
 * far from Settle in the bar so none of them can be fat-fingered. A paid or voided bill
 * shows its badge instead of the buttons.
 */
export function BillHeader({
  backTo,
  title,
  ticketNumber,
  status,
  receiptNumber,
  selecting,
  canSelect,
  onAddItems,
  onToggleSelecting,
  menu,
}: {
  backTo: '/' | '/receipts'
  title: string
  ticketNumber: number
  status: 'open' | 'settled' | 'voided'
  receiptNumber: number | null
  selecting: boolean
  canSelect: boolean
  onAddItems: () => void
  onToggleSelecting: () => void
  menu: ReactNode
}) {
  const t = useT()
  const language = useLanguage((s) => s.language)
  const BackIcon = language === 'ar' ? ArrowRight : ArrowLeft

  return (
    <div className='flex h-16 shrink-0 items-center gap-2 border-b px-3 max-sm:px-2'>
      <Button asChild variant='ghost' size='icon' className='size-12 shrink-0'>
        <Link to={backTo} aria-label={backTo === '/' ? t('backToFloor') : t('goBack')}>
          <BackIcon className='size-6' />
        </Link>
      </Button>
      {/* Flex + gap rather than a margin on an inline span: with a Latin place name in
          Arabic the bidi algorithm lays the whole line out left-to-right and an inline
          start margin ends up on the outer edge, not between the two */}
      <h1 className='type-title flex min-w-0 flex-1 items-baseline gap-2'>
        <BillTitle title={title} className='truncate' />
        <span className='text-muted-foreground type-detail shrink-0 font-medium tabular-nums'>#{ticketNumber}</span>
      </h1>
      {status === 'settled' ? (
        <Badge className='h-8 shrink-0 px-3 text-sm' variant='secondary'>
          {t('settledBadge')}
          {receiptNumber != null && ` · ${t('receiptNumber', { number: receiptNumber })}`}
        </Badge>
      ) : status === 'voided' ? (
        <Badge className='h-8 shrink-0 px-3 text-sm' variant='destructive'>
          {t('voidedBadge')}
        </Badge>
      ) : (
        <>
          {/* The pad, pointed at this bill: same flow as a new sale, the money just comes later */}
          <Button className='h-12 shrink-0 gap-2 px-3' aria-label={t('addItems')} onClick={onAddItems}>
            <ShoppingCart className='size-5' />
            <span className='max-sm:hidden'>{t('addItems')}</span>
          </Button>
          <Button
            variant={selecting ? 'secondary' : 'outline'}
            className='h-12 shrink-0 gap-2 px-3'
            aria-label={t('selectLines')}
            disabled={!canSelect}
            onClick={onToggleSelecting}
          >
            <ListChecks className='size-5' />
            <span className='max-sm:hidden'>{t('selectLines')}</span>
          </Button>
        </>
      )}
      {menu}
    </div>
  )
}

/**
 * The bill's ⋯ menu: the discount (its amount once applied), the bill on paper before
 * it is paid, the kitchen's tickets again, and discard (an empty bill) or void (an
 * owner's, with a guard while a room's clock runs)
 */
export function BillMenu({
  isOpen,
  discountEnabled,
  discountApplied,
  canPrintBill,
  canReprint,
  canDiscard,
  canVoid,
  onDiscount,
  onPrintBill,
  onReprint,
  onDiscard,
  onVoid,
}: {
  isOpen: boolean
  discountEnabled: boolean
  /** The discount on the bill, ready to show; null when there is none */
  discountApplied: string | null
  canPrintBill: boolean
  canReprint: boolean
  canDiscard: boolean
  canVoid: boolean
  onDiscount: () => void
  onPrintBill: () => void
  onReprint: () => void
  onDiscard: () => void
  onVoid: () => void
}) {
  const t = useT()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='outline' size='icon' className='size-12 shrink-0' aria-label={t('moreActions')}>
          <Ellipsis className='size-5' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-56'>
        {isOpen && (
          <DropdownMenuItem className='h-12 gap-3 px-3 text-base' disabled={!discountEnabled} onSelect={onDiscount}>
            <BadgePercent className='size-5' />
            <span className='flex-1'>{t('discount')}</span>
            {/* Once applied, the row reads the amount; the bar repeats it under the total */}
            {discountApplied && (
              <span className='text-emerald-600 tabular-nums dark:text-emerald-400'>−{discountApplied}</span>
            )}
          </DropdownMenuItem>
        )}
        {/* The bill on paper before it is paid: the customer looks it over, then says how they pay */}
        {canPrintBill && (
          <DropdownMenuItem className='h-12 gap-3 px-3 text-base' onSelect={onPrintBill}>
            <Printer className='size-5' />
            {t('printBill')}
          </DropdownMenuItem>
        )}
        {canReprint && (
          <DropdownMenuItem className='h-12 gap-3 px-3 text-base' onSelect={onReprint}>
            <Printer className='size-5' />
            {t('kitchenTickets')}
          </DropdownMenuItem>
        )}
        {isOpen && canDiscard ? (
          <DropdownMenuItem variant='destructive' className='h-12 gap-3 px-3 text-base' onSelect={onDiscard}>
            <Trash2 className='size-5' />
            {t('discardTicket')}
          </DropdownMenuItem>
        ) : (
          isOpen &&
          canVoid && (
            <DropdownMenuItem variant='destructive' className='h-12 gap-3 px-3 text-base' onSelect={onVoid}>
              <Ban className='size-5' />
              {t('voidTicket')}
            </DropdownMenuItem>
          )
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
