import type { ReactNode } from 'react'
import { InstallNudge } from '@/features/install/public'
import { OrderPill } from '@/features/order/public'
import { BottomNav } from './bottom-nav'
import { DockPreviewPanel } from './dock-preview'

/** What a theme's frame is given: the page */
export type FrameProps = { children: ReactNode }

/**
 * Ninja's frame round every page: one layout at every width, the phone's column, and on a wide screen
 * that same column centred on a tinted page (styles/index.css), its bars and dock kept to it; the
 * bottom tabs, the order just placed live at the top, and the island's offer to install.
 */
export function NinjaFrame({ children }: FrameProps) {
  return (
    <div className='bg-background mx-auto flex min-h-svh w-full max-w-lg flex-col pt-[env(safe-area-inset-top)] md:shadow-[0_0_60px_-20px_rgb(0_0_0/0.25)]'>
      {/* Installed (standalone) PWA: opaque strip under the notch/status bar so scrolled content
          doesn't show through behind it */}
      <div className='bg-background fixed inset-x-0 top-0 z-50 mx-auto h-[env(safe-area-inset-top)] max-w-lg' />
      <main className='w-full flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))]'>{children}</main>
      <BottomNav />
      {/* The preview's own panel: nothing in a production build (lib/dock-preview) */}
      <DockPreviewPanel />
      {/* The order just placed, live at the top of every page */}
      <OrderPill />
      {/* The offer to install the app, said once or twice by the island */}
      <InstallNudge />
    </div>
  )
}
