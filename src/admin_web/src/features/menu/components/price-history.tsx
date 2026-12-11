import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type PriceChangeDto } from '@ninja/api/catalog'
import { allOf } from '@ninja/web-core/query-keys'
import { useLocalized, useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { When } from '@/components/when'
import { revertPriceChangeMutation } from '../api/mutations'
import {
  getItemCustomizationsQueryKey,
  getPriceChangesOptions,
  getPriceChangesQueryKey,
  listItemsQueryKey,
} from '../api/queries'

/**
 * What the item's prices were: each change to its price, its offer or an
 * option's extra, newest first, with who made it. The newest change of
 * each is put back with one button, for a price keyed wrong. Shows nothing
 * for an item whose prices never changed.
 */
export function PriceHistory({ itemId }: { itemId: number }) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const changes = useQuery(getPriceChangesOptions({ path: { id: itemId }, query: { take: 6 } }))
  const revert = useMutation({
    ...revertPriceChangeMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: allOf(getPriceChangesQueryKey) })
      queryClient.invalidateQueries({ queryKey: listItemsQueryKey() })
      queryClient.invalidateQueries({ queryKey: allOf(getItemCustomizationsQueryKey) })
      toast.success(t('pricePutBack'))
    },
    onError: (error) => toast.error(refusalOf(error) ?? t('failedToSaveItem')),
  })

  const rows = changes.data ?? []
  if (rows.length === 0) return null

  // Only the newest change of each price can be put back: an older one's "was" is two prices ago
  const seen = new Set<string>()
  const newest = new Set<number>()
  for (const row of rows) {
    const key = `${row.kind}:${row.optionId ?? ''}`
    if (!seen.has(key)) newest.add(toNumber(row.id))
    seen.add(key)
  }

  const amount = (value: PriceChangeDto['was']) => (value == null ? t('noOffer') : formatEgp(value))
  const what = (row: PriceChangeDto) =>
    row.kind === 'Offer' ? t('offerPrice') : row.kind === 'Option' ? localized(row.optionName) : t('price')

  return (
    <div className='mt-6 space-y-2 border-t pt-4'>
      <h4 className='text-sm font-medium'>{t('priceHistory')}</h4>
      {rows.map((row) => (
        <div key={String(row.id)} className='flex items-center gap-3 text-sm'>
          <div className='min-w-0 flex-1'>
            <div className='truncate'>
              {what(row)}: <span className='text-muted-foreground tabular-nums line-through'>{amount(row.was)}</span>{' '}
              <span className='font-medium tabular-nums'>{amount(row.now)}</span>
            </div>
            <div className='text-muted-foreground truncate text-xs'>
              <When value={row.at} />
              {row.by ? ` · ${row.by}` : ''}
            </div>
          </div>
          {newest.has(toNumber(row.id)) && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={revert.isPending}
              onClick={() => revert.mutate({ path: { id: itemId, changeId: toNumber(row.id) } })}
            >
              {t('putItBack')}
            </Button>
          )}
        </div>
      ))}
    </div>
  )
}
