import { Coffee, CookingPot, Package } from 'lucide-react'
import { type CatalogItemDto } from '@ninja/api/catalog'
import { useLocalized, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { ImageWithFallback } from '@/components/image-fallback'
import { InfoBadge } from '@/components/info-badge'
import { Grip, Sortable } from '@/components/sortable'
import { DEFAULT_FOOD_COST_TARGET } from '@/features/inventory/menu-cost-rows'
import { type StockRuleBadge } from '@/features/inventory/stock-rules'
import { itemPictureUrl } from './pictures'

type MenuRowProps = {
  item: CatalogItemDto
  /** Set when the storeroom tracks the item */
  stockRule: StockRuleBadge | undefined
  draggable: boolean
  onOpen: () => void
  onAvailable: (checked: boolean) => void
}

/** One item: grip, the row itself opens it, and the availability switch */
export function MenuRow({ item, stockRule, draggable, onOpen, onAvailable }: MenuRowProps) {
  const t = useT()
  const localized = useLocalized()
  const onOffer = item.isOnOffer && item.offerPrice != null
  const description = localized(item.description)

  return (
    <Sortable
      id={`item-${item.id}`}
      as='li'
      disabled={!draggable}
      className={cn(
        'hover:bg-accent/50 -mx-2 flex items-center gap-2 rounded-md px-2',
        !item.isAvailable && 'text-muted-foreground'
      )}
    >
      {(activator, grip) => (
        <>
          {draggable && <Grip activator={activator} grip={grip} label={t('dragToReorder')} />}
          <button type='button' className='flex min-w-0 flex-1 items-center gap-3 py-2 text-start' onClick={onOpen}>
            <ImageWithFallback
              src={item.pictureUri ? itemPictureUrl(item.id, item.pictureUri, 160) : null}
              className='h-10 w-10 shrink-0 rounded-md'
              fallbackIcon={<Coffee className='text-muted-foreground h-4 w-4' />}
            />
            <div className='min-w-0 flex-1'>
              <div className='flex flex-wrap items-center gap-2'>
                {/* The app's list sizes: the name at 14px, its line at 12px */}
                <span className='truncate text-sm font-medium'>{localized(item.name) || '—'}</span>
                {item.isPopular && (
                  <InfoBadge badge={<Badge variant='secondary'>{t('popular')}</Badge>} title={t('popular')}>
                    {t('popularWhy')}
                  </InfoBadge>
                )}
                {item.isOutOfStock && (
                  <InfoBadge badge={<Badge variant='danger'>{t('outOfStock')}</Badge>} title={t('outOfStock')}>
                    {t('outOfStockWhy')}
                  </InfoBadge>
                )}
                {stockRule && (
                  <InfoBadge
                    badge={
                      <Badge
                        variant='outline'
                        className={cn(
                          'gap-1 font-normal',
                          stockRule.overTarget && 'border-destructive text-destructive'
                        )}
                      >
                        {stockRule.kind === 'unit' ? (
                          <Package className='size-3' aria-hidden />
                        ) : (
                          <CookingPot className='size-3' aria-hidden />
                        )}
                        {t('tracked')}
                        {stockRule.foodCost !== null && (
                          <span className='tabular-nums'>
                            · {stockRule.foodCost}%{stockRule.incomplete && '+'}
                          </span>
                        )}
                      </Badge>
                    }
                    title={stockRule.kind === 'unit' ? t('soldAsUnitBadge') : t('trackedRecipeTitle')}
                  >
                    <p>{stockRule.kind === 'unit' ? t('trackedUnitWhy') : t('trackedRecipeWhy')}</p>
                    {stockRule.foodCost !== null && <p>{t('foodCostWhy', { cost: stockRule.foodCost })}</p>}
                    {stockRule.overTarget && (
                      <p>
                        {t('foodCostOverWhy', {
                          target: DEFAULT_FOOD_COST_TARGET,
                        })}
                      </p>
                    )}
                    {stockRule.incomplete && <p>{t('foodCostIncompleteWhy')}</p>}
                  </InfoBadge>
                )}
              </div>
              {description && <div className='text-muted-foreground truncate text-xs'>{description}</div>}
            </div>
            <div className='shrink-0 text-end tabular-nums'>
              <div className='text-sm font-medium'>{formatEgp(onOffer ? item.offerPrice : item.price)}</div>
              {onOffer && <div className='text-muted-foreground text-xs line-through'>{formatEgp(item.price)}</div>}
            </div>
          </button>

          <Switch
            checked={!!item.isAvailable}
            onCheckedChange={onAvailable}
            aria-label={`${t('availability')}: ${localized(item.name)}`}
            className='me-1'
          />
        </>
      )}
    </Sortable>
  )
}

/**
 * An item as customers see it, for the photos view: its photo (the offer's
 * saving on it), its name and price, and its availability switch on the
 * card. Unavailable, it fades; the card opens the item.
 */
export function MenuCard({
  item,
  onOpen,
  onAvailable,
}: {
  item: CatalogItemDto
  onOpen: () => void
  onAvailable: (checked: boolean) => void
}) {
  const t = useT()
  const localized = useLocalized()
  const onOffer = !!item.isOnOffer && item.offerPrice != null && toNumber(item.offerPrice) < toNumber(item.price)
  const saving = onOffer ? Math.round((1 - toNumber(item.offerPrice) / toNumber(item.price)) * 100) : 0
  return (
    <div
      className={cn(
        'bg-card group overflow-hidden rounded-xl shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md',
        !item.isAvailable && 'opacity-60'
      )}
    >
      <button type='button' onClick={onOpen} className='relative block aspect-[4/3] w-full overflow-hidden text-start'>
        <ImageWithFallback
          src={item.pictureUri ? itemPictureUrl(item.id, item.pictureUri, 320) : null}
          className='size-full'
          fallbackIcon={<Coffee className='text-muted-foreground size-6' />}
        />
        {saving > 0 && (
          <span className='bg-foreground text-background absolute start-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-sm'>
            −{saving}%
          </span>
        )}
        {item.isOutOfStock && (
          <span className='absolute end-2 top-2'>
            <Badge variant='danger'>{t('outOfStock')}</Badge>
          </span>
        )}
      </button>
      <div className='flex items-center gap-2 p-3'>
        <button type='button' onClick={onOpen} className='min-w-0 flex-1 text-start'>
          <div className='truncate text-sm font-medium'>{localized(item.name) || '—'}</div>
          <div className='flex items-baseline gap-1.5 text-sm tabular-nums'>
            <span className={cn('font-semibold', onOffer && 'text-foreground')}>
              {formatEgp(onOffer ? item.offerPrice : item.price)}
            </span>
            {onOffer && <span className='text-muted-foreground text-xs line-through'>{formatEgp(item.price)}</span>}
          </div>
        </button>
        <Switch
          checked={!!item.isAvailable}
          onCheckedChange={onAvailable}
          aria-label={`${t('availability')}: ${localized(item.name)}`}
        />
      </div>
    </div>
  )
}
