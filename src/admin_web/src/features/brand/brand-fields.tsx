import { type ReactNode } from 'react'
import { X } from 'lucide-react'
import { ensureFontPreviews, type BrandFont } from '@ninja/web-core/brand-fonts'
import { useT, type TranslationKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FontOptions } from '@/components/brand/font-options'
import { Field } from '@/components/field'
import { DEFAULT_COLOR, NONE, type TillItems } from './brand-model'

const TILL_ITEM_CHOICES: {
  value: TillItems
  label: TranslationKey
  hint: TranslationKey
  sketch: ReactNode
}[] = [
  {
    value: 'photos',
    label: 'tillItemsPhotos',
    hint: 'tillItemsPhotosHint',
    // Three tiles, a picture over a name
    sketch: (
      <div className='grid grid-cols-3 gap-1'>
        {[0, 1, 2].map((i) => (
          <div key={i} className='bg-card overflow-hidden rounded-sm border'>
            <div className='bg-muted-foreground/25 h-12' />
            <div className='bg-muted-foreground/40 m-1 h-1 w-3/4 rounded-full' />
          </div>
        ))}
      </div>
    ),
  },
  {
    value: 'compact',
    label: 'tillItemsCompact',
    hint: 'tillItemsCompactHint',
    // Twice as many to a row, a name and a price, no picture
    sketch: (
      <div className='grid grid-cols-6 gap-1'>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
          <div key={i} className='bg-card flex h-5 flex-col justify-center gap-0.5 rounded-sm border ps-0.5'>
            <div className='bg-muted-foreground/40 h-0.5 w-3/4 rounded-full' />
            <div className='bg-muted-foreground/25 h-0.5 w-1/3 rounded-full' />
          </div>
        ))}
      </div>
    ),
  },
]

/** Photos or compact, side by side, each with a sketch of the sale pad it gives. */
export function TillItemsChoice({ value, onChange }: { value: TillItems; onChange: (v: TillItems) => void }) {
  const t = useT()
  return (
    <div role='radiogroup' aria-label={t('tillItems')} className='grid gap-3 px-5 py-4 sm:grid-cols-2'>
      {TILL_ITEM_CHOICES.map((choice) => {
        const checked = value === choice.value
        return (
          <button
            key={choice.value}
            type='button'
            role='radio'
            aria-checked={checked}
            onClick={() => onChange(choice.value)}
            className={cn(
              'focus-visible:ring-ring/50 grid content-start gap-3 rounded-lg border p-3 text-start transition-colors focus-visible:ring-[3px] focus-visible:outline-none',
              checked ? 'border-primary bg-primary/5 ring-primary ring-1' : 'hover:bg-muted/50'
            )}
          >
            {/* One height for every sketch, the sketch centred in it, so the
                names and hints under them start on one line */}
            <div aria-hidden className='bg-muted flex h-24 flex-col justify-center rounded-md p-2'>
              {choice.sketch}
            </div>
            <div className='grid gap-0.5'>
              <span className='text-sm font-medium'>{t(choice.label)}</span>
              <span className='text-muted-foreground text-xs'>{t(choice.hint)}</span>
            </div>
          </button>
        )
      })}
    </div>
  )
}

export function FontSelect({
  id,
  label,
  value,
  onChange,
  fonts,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  fonts: readonly BrandFont[]
}) {
  const t = useT()
  return (
    <Field label={label} htmlFor={id}>
      <Select
        value={value || NONE}
        onValueChange={(v) => onChange(v === NONE ? '' : v)}
        onOpenChange={(open) => open && ensureFontPreviews(fonts)}
      >
        <SelectTrigger id={id} className='w-full'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{t('defaultOption')}</SelectItem>
          <FontOptions catalog={fonts} displayLabel={t('fontDisplayGroup')} />
        </SelectContent>
      </Select>
    </Field>
  )
}

export function ColorField({
  id,
  label,
  value,
  onChange,
  fallback = DEFAULT_COLOR,
  placeholder,
  hint,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  fallback?: string
  /** What the empty field says; the default is the platform's own colour */
  placeholder?: string
  /** What the colour reaches, behind the label's ⓘ */
  hint?: string
}) {
  const t = useT()
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className='flex items-center gap-2'>
        <input
          id={id}
          type='color'
          value={value || fallback}
          onChange={(e) => onChange(e.target.value)}
          className='h-9 w-11 shrink-0 cursor-pointer rounded-md border bg-transparent p-1'
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? t('defaultOption')}
          aria-label={label}
          className='font-mono'
          dir='ltr'
        />
        {value && (
          <Button
            type='button'
            variant='ghost'
            size='icon'
            className='size-9 shrink-0'
            aria-label={t('defaultOption')}
            onClick={() => onChange('')}
          >
            <X />
          </Button>
        )}
      </div>
    </Field>
  )
}
