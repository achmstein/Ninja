import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Toggle } from '@/components/ui/toggle'

/**
 * A choice that is on or off, among others (branches, weekdays): on, it is
 * filled in the primary colour with a tick; off, it is a dashed outline in
 * muted ink, so which ones are chosen reads at a glance. `compact` drops the
 * tick for a narrow chip (a weekday's) where the fill alone says it.
 */
export function ToggleChip({
  on,
  onToggle,
  compact = false,
  className,
  children,
}: {
  on: boolean
  onToggle: () => void
  compact?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <Toggle
      pressed={on}
      onPressedChange={onToggle}
      className={cn(
        'h-8 min-w-0 gap-1.5 border text-xs',
        compact ? 'px-0' : 'px-3',
        on
          ? 'border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground'
          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground border-dashed bg-transparent',
        className
      )}
    >
      {on && !compact && <Check className='size-3.5' strokeWidth={3} />}
      {children}
    </Toggle>
  )
}
