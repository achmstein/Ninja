import { type ReactNode } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/combobox'
import { formatQuantity } from '@/features/inventory/public'
import { Quantity } from './recipe-builder-parts'

/** A titled block of the recipe, drawn as the summary draws it; `onClose` puts a way to take it away in its corner */
export function Block({
  title,
  hint,
  onClose,
  children,
}: {
  title: string
  hint?: string
  onClose?: () => void
  children: ReactNode
}) {
  const t = useT()
  return (
    <section className='overflow-hidden rounded-lg border'>
      <header className='bg-muted/50 flex items-center justify-between gap-x-3 border-b py-1 ps-3 pe-1'>
        <h4 className='py-0.5 text-xs font-semibold'>{title}</h4>
        <span className='flex items-center gap-1'>
          {hint && <span className='text-muted-foreground pe-2 text-xs'>{hint}</span>}
          {onClose && (
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className='text-muted-foreground hover:text-destructive size-6'
              aria-label={`${t('removeLine')}: ${title}`}
              onClick={onClose}
            >
              <Trash2 />
            </Button>
          )}
        </span>
      </header>
      {children}
    </section>
  )
}

/** The foot of a block: one more line */
export function AddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className='border-t px-1 py-1'>
      <Button type='button' variant='ghost' size='sm' className='text-muted-foreground h-8' onClick={onClick}>
        <Plus />
        {label}
      </Button>
    </div>
  )
}

/**
 * One ingredient and how much of it. Read, it is the summary's line: the
 * name, and the amount at the far end. Tapped, it is its two fields, with
 * the bin and a tick to close it.
 */
export function Line({
  name,
  item,
  amount,
  unit,
  options,
  active,
  onOpen,
  onClose,
  onItem,
  onAmount,
  onRemove,
  more,
}: {
  name: string | null
  item: string | null
  amount: string
  unit: string
  options: ComboboxOption[]
  active: boolean
  onOpen: () => void
  onClose: () => void
  onItem: (item: string | null) => void
  onAmount: (amount: string) => void
  onRemove: () => void
  more?: ReactNode
}) {
  const t = useT()

  if (!active) {
    return (
      <li>
        <button
          type='button'
          className='hover:bg-muted/60 -mx-1.5 flex w-[calc(100%+0.75rem)] items-baseline justify-between gap-x-3 rounded-md px-1.5 py-1.5 text-start'
          onClick={onOpen}
        >
          <span className={cn('min-w-0', !name && 'text-muted-foreground')}>{name ?? t('pickStockItem')}</span>
          <span className='shrink-0 tabular-nums'>
            {parseFloat(amount) > 0 ? formatQuantity(amount, unit, t) : '—'}
          </span>
        </button>
      </li>
    )
  }

  return (
    <li className='flex flex-col gap-1.5 py-1.5'>
      <div className='flex items-center gap-1.5'>
        <div className='min-w-0 flex-1'>
          <Combobox value={item} onChange={onItem} options={options} placeholder={t('pickStockItem')} hintInListOnly />
        </div>
        <div className='w-28 shrink-0'>
          <Quantity value={amount} unit={unit} onChange={onAmount} />
        </div>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='text-muted-foreground hover:text-destructive size-8 shrink-0'
          aria-label={t('removeLine')}
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='size-8 shrink-0'
          aria-label={t('recipeDone')}
          onClick={onClose}
        >
          <Check />
        </Button>
      </div>
      {more}
    </li>
  )
}
