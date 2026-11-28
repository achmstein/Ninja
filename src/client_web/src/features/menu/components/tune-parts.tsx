import { forwardRef, useRef, useState } from 'react'
import { Plus, UtensilsCrossed } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { CatalogItemDto, ItemCustomizationDto } from '@ninja/api/catalog'
import { useLocalized, usePrice, useT } from '@/lib/i18n'
import { blurSwap, ease } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { Odometer } from '../../../components/ninja/odometer'
import { sortedOptions, TONE_CLASS } from './deck/deck-model'
import { effectiveBasePrice } from './item-form'
import { itemPictureUrl } from './item-picture'

/** The main button: Add at the price, or the question still to answer; its words swap with a short blur */
export function AddButton({
  disabled,
  label,
  total,
  onClick,
}: {
  disabled: boolean
  label: string
  total: string | null
  onClick: () => void
}) {
  const swap = blurSwap(useReducedMotion())
  return (
    <button
      type='button'
      disabled={disabled}
      onClick={onClick}
      className='bg-primary text-primary-foreground flex h-12 min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden rounded-(--radius-pill) px-4 font-bold whitespace-nowrap transition-transform active:scale-[0.98] disabled:opacity-50 motion-reduce:transform-none'
    >
      <AnimatePresence mode='popLayout' initial={false}>
        <motion.span key={label} {...swap} className='truncate'>
          {label}
        </motion.span>
      </AnimatePresence>
      {total && <Odometer value={total} />}
    </button>
  )
}

/**
 * One question, on the scroll with the others: its name (and whether it
 * must be answered) over its control. It comes in with the sheet, not on a
 * timing of its own. Sent to by the button, it glows a moment.
 */
export const QuestionBlock = forwardRef<
  HTMLFieldSetElement,
  { customization: ItemCustomizationDto; flash: number; selected: number[]; onPick: (optionId: number) => void }
>(function QuestionBlock({ customization, flash, selected, onPick }, ref) {
  const t = useT()
  const localized = useLocalized()
  const unanswered = customization.isRequired && selected.length === 0
  return (
    <fieldset ref={ref} className='relative flex scroll-mt-24 flex-col'>
      {/* The glow: a ring that lights and fades, keyed so each send lights it again */}
      {flash > 0 && (
        <motion.span
          key={flash}
          aria-hidden
          className='ring-primary pointer-events-none absolute -inset-2 rounded-[1.5rem] ring-2'
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 1.2, delay: 0.35, ease: ease.exit }}
        />
      )}
      <legend className='mb-2.5 flex w-full items-baseline justify-between gap-3'>
        <span className='heading text-name'>{localized(customization.name)}</span>
        <span
          className={cn('text-caption shrink-0 font-medium', unanswered ? 'text-destructive' : 'text-muted-foreground')}
        >
          {customization.isRequired ? t('required') : t('ninjaOptional')}
        </span>
      </legend>
      <Control customization={customization} selected={selected} onPick={onPick} />
    </fieldset>
  )
})

/** Every question looks the same, one choice or many: pills that fill when picked */
function Control(props: ControlProps) {
  return <OptionPills {...props} />
}

type ControlProps = { customization: ItemCustomizationDto; selected: number[]; onPick: (optionId: number) => void }

function useOptionText() {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  return (option: NonNullable<ItemCustomizationDto['options']>[number]) => {
    const adjustment = Number(option.priceAdjustment ?? 0)
    return {
      name: localized(option.name),
      extra: option.isOutOfStock ? t('outOfStock') : adjustment > 0 ? `+${price.whole(adjustment)}` : null,
    }
  }
}

/** A question's options as pills that fill when picked (one, or as many as wanted), with what each adds; a long name wraps */
function OptionPills({ customization, selected, onPick }: ControlProps) {
  const text = useOptionText()
  const many = !!customization.allowMultiple
  return (
    <div className='flex flex-wrap gap-2' role={many ? 'group' : 'radiogroup'}>
      {sortedOptions(customization).map((option) => {
        const id = Number(option.id)
        const on = selected.includes(id)
        const { name, extra } = text(option)
        return (
          <button
            key={id}
            type='button'
            role={many ? 'checkbox' : 'radio'}
            aria-checked={on}
            disabled={!!option.isOutOfStock}
            onClick={() => onPick(id)}
            className={cn(
              'text-note flex min-h-10 max-w-full items-center gap-1.5 rounded-[1.25rem] px-3.5 py-1.5 text-start leading-snug font-semibold transition-[background-color,color] duration-200 active:scale-[0.97] disabled:opacity-40 motion-reduce:transform-none',
              on ? 'bg-primary text-primary-foreground' : 'bg-muted'
            )}
          >
            <span className='min-w-0 break-words'>{name}</span>
            {extra && <span className='text-caption shrink-0 tabular-nums opacity-75'>{extra}</span>}
          </button>
        )
      })}
    </div>
  )
}

/**
 * What goes well with the item: a small card each, in the business's order,
 * sideways when there are more than fit. A tap adds one with nothing to
 * choose straight to the order, or opens one that asks a question first.
 */
export function GoesWellWith({
  items,
  onPick,
}: {
  items: CatalogItemDto[]
  onPick: (item: CatalogItemDto, photo: HTMLElement | null) => void
}) {
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  return (
    <section className='flex flex-col'>
      <h3 className='heading text-name mb-2.5'>{t('goesWellWith')}</h3>
      <div className='no-scrollbar -mx-5 flex gap-2.5 overflow-x-auto px-5'>
        {items.map((item) => (
          <SuggestionCard
            key={String(item.id)}
            item={item}
            name={localized(item.name)}
            price={price(effectiveBasePrice(item))}
            onPick={onPick}
          />
        ))}
      </div>
    </section>
  )
}

function SuggestionCard({
  item,
  name,
  price,
  onPick,
}: {
  item: CatalogItemDto
  name: string
  price: string
  onPick: (item: CatalogItemDto, photo: HTMLElement | null) => void
}) {
  const t = useT()
  const photo = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  return (
    <button
      type='button'
      onClick={() => onPick(item, photo.current)}
      aria-label={t('addSuggestion', { name })}
      className='bg-muted/60 flex w-36 shrink-0 flex-col overflow-hidden rounded-[1.25rem] text-start active:scale-[0.98] motion-safe:transition-transform'
    >
      <div
        ref={photo}
        className={cn('aspect-[4/3] w-full overflow-hidden', (!item.pictureUri || failed) && TONE_CLASS.primary)}
      >
        {item.pictureUri && !failed ? (
          <img
            src={itemPictureUrl(item, 320)}
            alt=''
            loading='lazy'
            decoding='async'
            draggable={false}
            onError={() => setFailed(true)}
            className='size-full object-cover'
          />
        ) : (
          <div className='grid size-full place-items-center'>
            <UtensilsCrossed className='size-6 opacity-50' />
          </div>
        )}
      </div>
      <div className='flex items-center gap-2 px-3 py-2'>
        <div className='min-w-0 flex-1'>
          <div className='text-note truncate font-medium'>{name}</div>
          <div className='text-muted-foreground text-caption tabular-nums'>{price}</div>
        </div>
        <span className='bg-primary text-primary-foreground grid size-7 shrink-0 place-items-center rounded-full'>
          <Plus className='size-4' />
        </span>
      </div>
    </button>
  )
}
