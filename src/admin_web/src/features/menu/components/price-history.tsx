import { useState } from 'react'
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
 * option's extra, newest first, with who made it. Any of them is gone back
 * to with one button, for a price keyed wrong or a few changes ago; older
 * changes come on asking. Shows nothing for an item whose prices never
 * changed.
 */
export function PriceHistory({ itemId }: { itemId: number }) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const [take, setTake] = useState(6)
  const changes = useQuery(getPriceChangesOptions({ path: { id: itemId }, query: { take } }))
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

  // What each price is now: the newest change's "now". A row whose "was" is that already offers nothing
  const keyOf = (row: PriceChangeDto) => `${row.kind}:${row.optionId ?? ''}`
  const current = new Map<string, PriceChangeDto['now']>()
  for (const row of rows) {
    if (!current.has(keyOf(row))) current.set(keyOf(row), row.now)
  }
  const sameAmount = (a: PriceChangeDto['was'] | undefined, b: PriceChangeDto['was'] | undefined) =>
    (a == null ? null : toNumber(a)) === (b == null ? null : toNumber(b))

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
          {!sameAmount(row.was, current.get(keyOf(row))) && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={revert.isPending}
              onClick={() => revert.mutate({ path: { id: itemId, changeId: toNumber(row.id) } })}
            >
              {t('backToPrice', { amount: amount(row.was) })}
            </Button>
          )}
        </div>
      ))}
      {rows.length === take && (
        <Button type='button' variant='ghost' size='sm' onClick={() => setTake((n) => n + 20)}>
          {t('olderPriceChanges')}
        </Button>
      )}
    </div>
  )
}
