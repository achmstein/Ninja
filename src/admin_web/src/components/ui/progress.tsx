import * as React from 'react'
import * as ProgressPrimitive from '@radix-ui/react-progress'
import { cn } from '@/lib/utils'

function Progress({
  className,
  indicatorClassName,
  value,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & {
  /** The filled part's own classes: its tone (a warning, a success) */
  indicatorClassName?: string
}) {
  return (
    <ProgressPrimitive.Root
      data-slot='progress'
      value={value}
      className={cn('bg-primary/20 relative h-2 w-full overflow-hidden rounded-full', className)}
      {...props}
    >
      {/* Filled by width, not by sliding it in from the left as upstream does: it then fills from the
          start edge in Arabic too */}
      <ProgressPrimitive.Indicator
        data-slot='progress-indicator'
        className={cn('bg-primary h-full rounded-full transition-[width] duration-500', indicatorClassName)}
        style={{ width: `${Math.max(0, Math.min(100, value ?? 0))}%` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
