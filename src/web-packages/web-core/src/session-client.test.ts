import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const session = vi.hoisted(() => ({ token: 'old' as string | null, renews: 0, refuse: false }))
vi.mock('./session', () => ({
  sessionToken: async () => session.token,
  renewSession: async () => {
    session.renews++
    if (session.refuse) throw new Error('refused by Keycloak')
    session.token = 'new'
    return true
  },
}))

const { keepSignedIn } = await import('./session-client')

/** An API that takes only the token "new" */
function client() {
  const sent: string[] = []
  const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
    const auth = String(config.headers.Authorization ?? '')
    sent.push(auth)
    const response = { data: {}, status: auth === 'Bearer new' ? 200 : 401, statusText: '', headers: {}, config }
    if (response.status === 401) throw new AxiosError('401', 'ERR_BAD_REQUEST', config, null, response)
    return response
  }
  const api = axios.create({ adapter })
  keepSignedIn(api, () => null)
  return { api, sent }
}

describe('keepSignedIn', () => {
  beforeEach(() => {
    session.token = 'old'
    session.renews = 0
    session.refuse = false
  })

  it('renews and sends again a request the API refused, instead of signing out', async () => {
    const { api, sent } = client()
    const answer = await api.get('/orders')
    expect(answer.status).toBe(200)
    expect(sent).toEqual(['Bearer old', 'Bearer new'])
    expect(session.renews).toBe(1)
  })

  it('lets the 401 through when Keycloak refuses the renewal, and tries only once', async () => {
    session.refuse = true
    const { api, sent } = client()
    await expect(api.get('/orders')).rejects.toMatchObject({ response: { status: 401 } })
    expect(sent).toEqual(['Bearer old'])
    expect(session.renews).toBe(1)
  })
})
