import { type CSSProperties, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * The dock's slab inside a sheet. A sheet is set in the dark scheme, where the slab's own colours would
 * resolve to the dark page's; here they are the dock's again, so what was drawn for the dock (the
 * order's lines, the step bar, the button) reads in a sheet as it does on the dock.
 */
const DOCK_SLAB = {
  '--slab': 'var(--dock-slab)',
  '--slab-ink': 'var(--dock-slab-ink)',
  '--slab-primary': 'var(--dock-primary)',
  '--slab-primary-foreground': 'var(--dock-primary-foreground)',
} as CSSProperties

export function OnSlab({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('slab', className)} style={DOCK_SLAB}>
      {children}
    </div>
  )
}
