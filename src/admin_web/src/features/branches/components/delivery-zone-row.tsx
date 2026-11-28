import { Suspense } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, PenLine, Trash2 } from 'lucide-react'
import { useCurrencyLabel } from '@/lib/currency'
import { useLocalized, useT } from '@/lib/i18n'
import { type DeliveryArea, type LatLng } from '@/lib/maps'
import { formatEgp } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Field, FieldGrid } from '@/components/field'
import { LocalizedInput } from '@/components/localized-input'
import { type ZoneErrors, type ZoneInput, type ZoneShapeProblem } from '../delivery-zones'
import { Waiting } from './branch-map'
import { DeliveryAreaMap, NAME_PROBLEM_TEXT, type Row, SHAPE_PROBLEM_TEXT } from './delivery-zones-dialog'

/**
 * One area: closed, its name and what it asks on one line with its switch;
 * open, its fields, its shape on the map, and where it sits in the list.
 */
export function ZoneRow({
  row,
  index,
  count,
  open,
  drawing,
  focusName,
  errors,
  centre,
  radiusKm,
  onToggle,
  onChange,
  onDraw,
  onMove,
  onRemove,
}: {
  row: Row
  index: number
  count: number
  open: boolean
  drawing: boolean
  /** Just added: its name takes the cursor */
  focusName: boolean
  errors: ZoneErrors
  centre: LatLng | null
  radiusKm: number
  onToggle: () => void
  onChange: (next: Partial<ZoneInput>) => void
  onDraw: () => void
  onMove: (by: -1 | 1) => void
  onRemove: () => void
}) {
  const t = useT()
  const localized = useLocalized()
  const currency = useCurrencyLabel()
  const id = `zone-${row.key}`
  const name = localized(row.name).trim()
  const wrong = Object.keys(errors).length > 0

  const number = (text: string) => {
    const value = Number(text.trim().replace(',', '.'))
    return text.trim() !== '' && Number.isFinite(value) ? value : null
  }
  const fee = number(row.fee) ?? 0
  const minimum = number(row.minimum)
  const minutes = number(row.minutes)
  const summary = [
    row.isOn ? null : t('deliveryZonePaused'),
    fee > 0 ? formatEgp(fee) : t('deliveryFree'),
    minimum != null && minimum > 0 ? t('deliveryMinimumShort', { amount: formatEgp(minimum) }) : null,
    minutes != null ? t('minutesShort', { count: minutes }) : null,
    row.shape ? t('onTheMap') : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <li>
      <div className='flex items-center gap-3 px-3.5 py-3'>
        <button
          type='button'
          aria-expanded={open}
          aria-controls={`${id}-fields`}
          onClick={onToggle}
          className='flex min-w-0 flex-1 items-center gap-2.5 text-start'
        >
          <ChevronDown
            className={cn('text-muted-foreground size-4 shrink-0 transition-transform', open && 'rotate-180')}
          />
          <span className='min-w-0 flex-1'>
            <span className={cn('block truncate text-sm font-medium', (!name || !row.isOn) && 'text-muted-foreground')}>
              {name || t('deliveryZoneNew')}
            </span>
            <span className={cn('block truncate text-xs', wrong ? 'text-destructive' : 'text-muted-foreground')}>
              {wrong ? t('deliveryZoneNeedsFix') : summary}
            </span>
          </span>
        </button>
        <Switch
          checked={row.isOn}
          aria-label={t('deliveryZoneOn', {
            name: name || t('deliveryZoneNew'),
          })}
          onCheckedChange={(isOn) => onChange({ isOn })}
        />
      </div>

      {open && (
        <div id={`${id}-fields`} className='space-y-4 px-3.5 pt-1 pb-4'>
          <LocalizedInput
            id={`${id}-name`}
            label={t('deliveryZoneName')}
            value={row.name}
            onChange={(next) => onChange({ name: next })}
            autoFocus={focusName}
            error={errors.name ? t(NAME_PROBLEM_TEXT[errors.name]) : undefined}
          />
          <FieldGrid>
            <Field
              label={`${t('deliveryFee')} (${currency})`}
              htmlFor={`${id}-fee`}
              error={errors.fee ? t('deliveryAmountInvalid') : undefined}
            >
              <Input
                id={`${id}-fee`}
                type='number'
                inputMode='decimal'
                min={0}
                step='1'
                placeholder='0'
                value={row.fee}
                aria-invalid={errors.fee || undefined}
                onChange={(e) => onChange({ fee: e.target.value })}
              />
            </Field>
            <Field
              label={`${t('deliveryMinimumOrder')} (${currency})`}
              htmlFor={`${id}-minimum`}
              error={errors.minimum ? t('deliveryAmountInvalid') : undefined}
            >
              <Input
                id={`${id}-minimum`}
                type='number'
                inputMode='decimal'
                min={0}
                step='1'
                placeholder={t('deliveryZoneMinimumAsBranch')}
                value={row.minimum}
                aria-invalid={errors.minimum || undefined}
                onChange={(e) => onChange({ minimum: e.target.value })}
              />
            </Field>
            <Field
              label={t('deliveryZoneMinutes')}
              htmlFor={`${id}-minutes`}
              error={errors.minutes ? t('deliveryZoneMinutesInvalid') : undefined}
            >
              <Input
                id={`${id}-minutes`}
                type='number'
                inputMode='numeric'
                min={5}
                max={240}
                step='5'
                placeholder={t('optional')}
                value={row.minutes}
                aria-invalid={errors.minutes || undefined}
                onChange={(e) => onChange({ minutes: e.target.value })}
              />
            </Field>
          </FieldGrid>

          <ZoneShape
            row={row}
            drawing={drawing}
            problem={errors.shape}
            centre={centre}
            radiusKm={radiusKm}
            onDraw={onDraw}
            onChange={(shape) => onChange({ shape })}
          />

          <div className='flex items-center justify-between gap-2'>
            <div className='flex items-center'>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                aria-label={t('moveUp')}
                disabled={index === 0}
                onClick={() => onMove(-1)}
              >
                <ArrowUp className='h-4 w-4' />
              </Button>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                aria-label={t('moveDown')}
                disabled={index === count - 1}
                onClick={() => onMove(1)}
              >
                <ArrowDown className='h-4 w-4' />
              </Button>
            </div>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              className='text-destructive hover:text-destructive'
              onClick={onRemove}
            >
              <Trash2 />
              {t('deliveryZoneRemove')}
            </Button>
          </div>
        </div>
      )}
    </li>
  )
}

/** The area's shape: said in a line with a button to draw it, or the map it is drawn on */
function ZoneShape({
  row,
  drawing,
  problem,
  centre,
  radiusKm,
  onDraw,
  onChange,
}: {
  row: Row
  drawing: boolean
  problem: ZoneShapeProblem | undefined
  centre: LatLng | null
  radiusKm: number
  onDraw: () => void
  onChange: (shape: DeliveryArea | null) => void
}) {
  const t = useT()

  return (
    <div className='space-y-2'>
      {!centre ? (
        <p
          role={problem === 'needsLocation' ? 'alert' : undefined}
          className={cn('text-xs', problem === 'needsLocation' ? 'text-destructive' : 'text-muted-foreground')}
        >
          {t('deliveryAreaNeedsLocation')}
        </p>
      ) : drawing ? (
        <Suspense
          fallback={
            <div className='bg-muted relative h-64 rounded-lg border'>
              <Waiting />
            </div>
          }
        >
          <DeliveryAreaMap centre={centre} radiusKm={radiusKm} initial={row.shape} onChange={onChange} />
        </Suspense>
      ) : (
        <div className='flex flex-wrap items-center gap-2'>
          <Button type='button' variant='outline' size='sm' onClick={onDraw}>
            <PenLine />
            {row.shape ? t('deliveryZoneOnMapEdit') : t('deliveryZoneDraw')}
          </Button>
          {row.shape ? (
            <Button type='button' variant='ghost' size='sm' onClick={() => onChange(null)}>
              {t('deliveryZoneRemoveShape')}
            </Button>
          ) : (
            <p className='text-muted-foreground text-xs'>{t('deliveryZoneNotDrawn')}</p>
          )}
        </div>
      )}
      {/* A shape kept from before the branch lost its place on the map can still be taken off */}
      {!centre && row.shape && (
        <Button type='button' variant='ghost' size='sm' onClick={() => onChange(null)}>
          {t('deliveryZoneRemoveShape')}
        </Button>
      )}
      {problem && problem !== 'needsLocation' && (
        <p role='alert' className='text-destructive text-sm'>
          {t(SHAPE_PROBLEM_TEXT[problem])}
        </p>
      )}
    </div>
  )
}
