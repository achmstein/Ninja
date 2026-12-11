import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { renewSession, sessionToken } from './session'

type Retried = InternalAxiosRequestConfig & { _renewed?: boolean }

/**
 * Every request an app sends carries a live sign-in, so a good session is
 * never thrown away for a token that only ran out while the screen slept:
 * - the token is renewed before a request goes out with a dead one;
 * - a request the API refuses (401) renews the sign-in once and is sent
 *   again. Only when Keycloak itself refuses the renewal (signed out,
 *   switched off) does the 401 reach the app, which then asks to sign in.
 * `stored` reads the token before the app's sign-in has started (the first
 * requests of a page load).
 */
export function keepSignedIn(client: AxiosInstance, stored: () => string | null | undefined) {
  client.interceptors.request.use(async (config) => {
    const token = (await sessionToken()) ?? stored()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })
  client.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as Retried | undefined
    if (error.response?.status !== 401 || !config || config._renewed) throw error
    const sent = String(config.headers?.Authorization ?? '').replace(/^Bearer /, '')
    let renewed = false
    try {
      renewed = await renewSession(sent || undefined)
    } catch {
      throw error
    }
    if (!renewed) throw error
    config._renewed = true
    return client.request(config)
  })
}
