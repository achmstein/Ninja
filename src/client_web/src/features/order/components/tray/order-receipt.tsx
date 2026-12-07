import { usePrice, useT } from '@/lib/i18n'
import { Odometer } from '../../../../components/ninja/odometer'

/**
 * What the order comes to, line by line, just over the button that sends it: the items, what a code and
 * points take off, what bringing it and paying online add, and the total. An order that is only its
 * items has nothing to add up, and the button's own total says it all: then there is no receipt.
 */
export function OrderReceipt({
  subtotal,
  promoDiscount,
  pointsDiscount,
  delivery,
  payFee,
  total,
}: {
  subtotal: number
  promoDiscount: number
  pointsDiscount: number
  /** What bringing it costs, once the branch has said (0 is free); null when it is not brought or not yet quoted */
  delivery: number | null
  payFee: number
  total: number
}) {
  const t = useT()
  const price = usePrice()
  if (promoDiscount <= 0 && pointsDiscount <= 0 && delivery == null && payFee <= 0) return null
  return (
    <dl className='text-caption bg-background/6 flex flex-col gap-1.5 rounded-2xl px-4 py-3'>
      <Row label={t('subtotal')} value={price(subtotal)} />
      {promoDiscount > 0 && <Row label={t('promoDiscount')} value={`−${price(promoDiscount)}`} good />}
      {pointsDiscount > 0 && <Row label={t('pointsDiscount')} value={`−${price(pointsDiscount)}`} good />}
      {delivery != null && (
        <Row
          label={t('deliveryFee')}
          value={delivery > 0 ? price(delivery) : t('deliveryFree')}
          good={delivery === 0}
        />
      )}
      {payFee > 0 && <Row label={t('payAheadFee')} value={price(payFee)} />}
      <div className='border-background/15 text-note mt-1 flex items-center justify-between border-t pt-2 font-bold'>
        <dt>{t('total')}</dt>
        <dd>
          <Odometer value={price(total)} />
        </dd>
      </div>
    </dl>
  )
}

function Row({ label, value, good = false }: { label: string; value: string; good?: boolean }) {
  return (
    <div className='flex items-center justify-between gap-3'>
      <dt className='opacity-70'>{label}</dt>
      <dd className={good ? 'font-semibold text-emerald-300 tabular-nums' : 'font-semibold tabular-nums'}>{value}</dd>
    </div>
  )
}
