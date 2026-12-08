import { CircleAlert, MapPin, MapPinCheck } from 'lucide-react'
import { useT, type TranslationKey } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import type { PinSource } from '@/features/sale/public'

/** How far a pin can be trusted, from where it came */
export type PinQuality = 'exact' | 'approximate' | 'none'

function pinQuality(source: string | null | undefined, pinned: boolean): PinQuality {
  if (!pinned || !source || source === 'None') return pinned ? 'approximate' : 'none'
  return source === 'Search' ? 'approximate' : 'exact'
}

const WORDS: Record<Exclude<PinSource, 'None'> | 'None', TranslationKey> = {
  Customer: 'pinFromCustomer',
  Shared: 'pinFromCustomer',
  Rider: 'pinFromRider',
  Search: 'pinApproximate',
  None: 'pinNone',
}

/**
 * Whether the rider can go by the pin: the customer's own location (from
 * the app or the link), where a rider found the door before, near it only
 * (a street found on the map), or none, when the rider should call first.
 * A quiet line of words, the colour only on its mark: it is a fact about the
 * address, not a state of the order. Only "no pin" is loud, since it changes
 * what the rider does. `children` goes on after the words (how far it is).
 */
export function PinQualityLabel({
  source,
  pinned,
  className,
  children,
}: {
  source: string | null | undefined
  pinned: boolean
  className?: string
  children?: React.ReactNode
}) {
  const t = useT()
  const quality = pinQuality(source, pinned)
  const key = !pinned ? 'None' : ((source && source in WORDS ? source : 'Search') as keyof typeof WORDS)
  const Icon = quality === 'exact' ? MapPinCheck : quality === 'approximate' ? MapPin : CircleAlert
  return (
    <span
      className={cn(
        'type-detail inline-flex items-center gap-1.5',
        quality === 'none' ? 'text-destructive font-medium' : 'text-muted-foreground',
        className
      )}
    >
      <Icon
        className={cn(
          'size-4 shrink-0',
          quality === 'exact' && 'text-emerald-600 dark:text-emerald-400',
          quality === 'approximate' && 'text-amber-600 dark:text-amber-400'
        )}
        aria-hidden
      />
      <span>{t(WORDS[key])}</span>
      {children}
    </span>
  )
}
