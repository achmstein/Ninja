import axios from 'axios'
import { getStoredUser } from '@/config/oidc-config'
import { registerApiClient } from '@ninja/api/runtime'
import { keepSignedIn } from '@ninja/web-core/session-client'

// Single axios instance. Every request goes through the same origin:
// proxied to Control.API by the Vite dev server in development (see
// vite.config.ts), served next to the app in production.
// No default Content-Type: axios sets application/json for object bodies on
// its own, and a global default would override the multipart boundary on
// the logo upload (FormData puts then fail with 415).
export const apiClient = axios.create()

// Every generated client (@ninja/api) sends through this instance
registerApiClient(apiClient)

// A live sign-in on every request: a token that ran out while the screen slept is renewed before it
// goes, and a refused one renews once and is sent again, so a good session is never signed out
keepSignedIn(apiClient, () => getStoredUser()?.access_token)
