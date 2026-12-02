import { type ReactElement, type ReactNode } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * A word on what a control does, shown on hover and on keyboard focus: the
 * tooltip in place of the browser's own `title`, which is slow to appear,
 * unstyled and never shown to a keyboard. Wraps the one control it names;
 * with nothing to say it is the control alone.
 */
export function Tip({ label, children }: { label: ReactNode; children: ReactElement }) {
  if (!label) return children
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
