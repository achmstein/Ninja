import { DirectionProvider } from '@radix-ui/react-direction'
import { type QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { useHub } from '@/app/hub'
import { useThemedScreen } from '@/themes'
import { Toaster } from 'sileo'
import { useBrand, useBrandEffects } from '@/lib/brand'
import { useLanguage } from '@/lib/i18n'
import { usePushRegistration } from '@/lib/use-push'
import { ThemeProvider, useTheme } from '@/context/theme-provider'
import { TopBarChips } from '@/components/ninja/shell/top-bar'
import { SignInPromptHost } from '@/features/auth/public'
import { useClaimGuestOrders } from '@/features/auth/use-claim-guest'
import { ScanCodeButton } from '@/features/places/components/table-scanner'
import { useBranchFallback } from '@/features/places/use-branch-switch'

type RouterContext = {
  queryClient: QueryClient
}

function RootLayout() {
  // The tenant's name, color and icons on the page, and in the tab's language
  useBrandEffects()
  // One app-wide SignalR connection: order/room/branch events → refetches
  useHub()
  // Web push (no-op until the Firebase web config is provided)
  usePushRegistration()
  // A guest who signed in takes their orders and bills with them
  useClaimGuestOrders()
  // The last used branch, or the first where that is not one of the business's
  useBranchFallback()

  // Radix components don't read the document's dir attribute — without this
  // provider they render dir="ltr" and force their subtree LTR in Arabic
  const language = useLanguage((s) => s.language)

  return (
    <DirectionProvider dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <ThemeProvider>
        <TopBarChips value={<ScanCodeButton />}>
          <Frame />
          <AppToaster />
          {/* The sign-in that anything needing an account opens (askToSignIn) */}
          <SignInPromptHost />
        </TopBarChips>
      </ThemeProvider>
    </DirectionProvider>
  )
}

/** The business's theme's frame round the page the route shows */
function Frame() {
  return useThemedScreen('frame', { children: <Outlet /> })
}

/**
 * The island (lib/island.ts): one sileo pill in the top bar's end corner
 * (the right, or the left in Arabic), where the scan and branch buttons
 * are; they step aside while it is up. Collapsed it is small; a tap opens
 * it (sileo opens on hover, which a tap is on a phone), and something new
 * opens it on its own for a moment (autopilot) before it collapses again.
 * A toast is 40 px tall, set down the top bar to sit on its middle line. It is the
 * dock's slab on either scheme, in the business's colour, and its kinds wear
 * the app's colours (styles/index.css).
 */
function AppToaster() {
  const { resolvedTheme } = useTheme()
  const language = useLanguage((s) => s.language)
  // Re-read when the scheme or the business's colours change, so the pill follows them
  useBrand()
  // The slab's colour as it resolves now (the business's deep shade, raised on a dark page): sileo takes a
  // colour, not a variable, for the pill it draws
  const slab =
    typeof document === 'undefined'
      ? undefined
      : getComputedStyle(document.documentElement).getPropertyValue('--slab').trim() || undefined
  return (
    <Toaster
      key={`${resolvedTheme}-${slab}`}
      position={language === 'ar' ? 'top-left' : 'top-right'}
      // Sileo's "light" is its dark pill with light text: the dock's, on either scheme
      theme='light'
      // In the column's corner, which on a wide screen is not the window's; on the top bar's middle
      // line (the island is 40 px tall), however tall the business's header makes the bar
      offset={{
        top: 'calc(env(safe-area-inset-top) + (var(--bar-h) - 40px) / 2)',
        right: COLUMN_EDGE,
        left: COLUMN_EDGE,
      }}
      options={{ autopilot: true, fill: slab }}
    />
  )
}

/** 16 px in from the edge of the app's column (32rem wide, centred), however wide the window */
const COLUMN_EDGE = 'max(16px, calc((100vw - 32rem) / 2 + 16px))'

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
})
