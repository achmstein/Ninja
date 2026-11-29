import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { isModuleOff } from '@ninja/web-core/problem'
import { App } from './app'
import { RouteError } from './app/route-error'
import { bootBrand, brandQueryKey } from './lib/brand'
import { getOidcConfig } from './lib/oidc'
import { SessionProvider } from './lib/session'
// Generated Routes
import { routeTree } from './routeTree.gen'
// Styles
import 'sileo/styles.css'
import './styles/index.css'
// Registers the axios instance every generated client sends through (@ninja/api)
import '@/lib/api-client'

const queryClient: QueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      retry: 2,
    },
  },
  // Every failed read passes here once. A module the business switched off answers 402
  // (module.off): the brand is read again, so its tab and pages go (RequireFeature) instead of
  // each one failing on its own
  queryCache: new QueryCache({
    onError: (error) => {
      if (isModuleOff(error)) void queryClient.invalidateQueries({ queryKey: brandQueryKey() })
    },
  }),
})

const router = createRouter({
  routeTree,
  // '/' everywhere the app is served; a folder where it is shown inside another site (the home page's demo)
  basepath: import.meta.env.BASE_URL,
  context: { queryClient },
  // Every route breaks on its own: the frame and the other pages stay
  defaultErrorComponent: RouteError,
  defaultPreload: 'intent',
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

// Render once the brand (name, color, icons) is on the page: from the last
// visit's cache at once, or from the network on a first visit
const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  await bootBrand(queryClient)
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <StrictMode>
      <SessionProvider config={getOidcConfig()}>
        <QueryClientProvider client={queryClient}>
          <App router={router} />
        </QueryClientProvider>
      </SessionProvider>
    </StrictMode>
  )
}
