import axios, { type InternalAxiosRequestConfig } from 'axios'
import { getStoredUser } from '@/config/oidc-config'
import { registerApiClient } from '@ninja/api/runtime'
import { keepSignedIn } from '@ninja/web-core/session-client'
import { getActiveBranchId } from '@/stores/branch-store'

// Version sent with every API call; generated clients require it explicitly.
export const API_VERSION = '1.0'

// Single axios instance for all services. Every request goes through the BFF:
// same-origin in production, proxied to it by the Vite dev server in
// development (see vite.config.ts). The BFF matches most routes on an
// explicit api-version query parameter, so it is sent by default.
// No default Content-Type: axios sets application/json for object bodies on
// its own, and a global default would override the multipart boundary on
// file uploads (FormData posts then fail with 415).
export const apiClient = axios.create({
  params: { 'api-version': API_VERSION },
})

// Every generated client (@ninja/api) sends through this instance
registerApiClient(apiClient)

// A live sign-in on every request: a token that ran out while the screen slept is renewed before it
// goes, and a refused one renews once and is sent again, so a good session is never signed out
keepSignedIn(apiClient, () => getStoredUser()?.access_token)

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Branch-scoped endpoints resolve the branch from this header; the
    // sidebar branch switcher controls it, unless a request names its own
    // branch (a branch's kitchen, set up from the branches page).
    const branchId = getActiveBranchId()
    if (branchId !== null && !config.headers['X-Branch-Id']) {
      config.headers['X-Branch-Id'] = String(branchId)
    }
    return config
  },
  (error) => Promise.reject(error)
)
