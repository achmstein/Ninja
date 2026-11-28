import { useNavigate } from '@tanstack/react-router'
import { PackageCheck, PanelLeftClose, PanelLeftOpen, Plus, ReceiptText, ShoppingCart, IdCard } from 'lucide-react'
import { useFeatures } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { useSale } from '@/features/sale/cart'

/**
 * The open bills' header: the places toggle (none without places), the title, a new sale, a named
 * tab (here only when there are no places to open one from), the receipts, finding a customer (with
 * tabs or points to find them for) and what is out of stock. A phone puts the buttons on a row of
 * their own under the title.
 */
export function FloorHeader({
  cloudKitchen,
  placesOpen,
  onTogglePlaces,
  onNewTab,
  onFindCustomer,
}: {
  cloudKitchen: boolean
  placesOpen: boolean
  onTogglePlaces: () => void
  onNewTab: () => void
  onFindCustomer: () => void
}) {
  const t = useT()
  const navigate = useNavigate()
  const features = useFeatures()
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 md:h-16 md:flex-nowrap md:border-b md:px-4'>
      <div className='flex items-center gap-2'>
        {!cloudKitchen && (
          <Button
            size='icon'
            variant='ghost'
            className='text-muted-foreground size-10'
            aria-label={placesOpen ? t('hidePlaces') : t('showPlaces')}
            aria-pressed={placesOpen}
            onClick={onTogglePlaces}
          >
            {placesOpen ? (
              <PanelLeftClose className='size-5 rtl:-scale-x-100' />
            ) : (
              <PanelLeftOpen className='size-5 rtl:-scale-x-100' />
            )}
          </Button>
        )}
        <h1 className='type-title'>{t('openBills')}</h1>
      </div>
      <div className='flex flex-wrap gap-2 max-sm:w-full'>
        <Button
          size='lg'
          className='h-12 gap-2 px-5 text-base max-sm:flex-1'
          onClick={() => {
            // A new sale starts empty: nothing and nobody carried over from one left unfinished
            useSale.getState().clear()
            navigate({ to: '/sale' })
          }}
        >
          <ShoppingCart className='size-5' />
          {t('newSale')}
        </Button>
        {/* The places column is where a named counter tab opens; with
            no places it opens from here */}
        {cloudKitchen && (
          <Button size='lg' variant='outline' className='h-12 gap-2 px-5 text-base max-sm:flex-1' onClick={onNewTab}>
            <Plus className='size-5' />
            {t('newTab')}
          </Button>
        )}
        <Button
          size='lg'
          variant='outline'
          className='size-12'
          aria-label={t('receipts')}
          onClick={() => navigate({ to: '/receipts' })}
        >
          <ReceiptText className='size-5' />
        </Button>
        {/* The customer who walked in only to pay their tab: search, then
            their card — no sale, no list of everyone. Their card holds a
            tab and points: nothing to find them for without either */}
        {(features.tabs || features.loyalty) && (
          <Button
            size='lg'
            variant='outline'
            className='size-12'
            aria-label={t('findCustomer')}
            title={t('findCustomer')}
            onClick={onFindCustomer}
          >
            <IdCard className='size-5' />
          </Button>
        )}
        <Button
          size='lg'
          variant='outline'
          className='size-12'
          aria-label={t('availability')}
          onClick={() => navigate({ to: '/availability' })}
        >
          <PackageCheck className='size-5' />
        </Button>
      </div>
    </div>
  )
}
