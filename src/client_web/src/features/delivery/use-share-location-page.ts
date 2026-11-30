import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useBrandName } from '@/lib/brand'
import { shareLocationMutation } from './api/mutations'
import { getLocationShareStateOptions } from './api/queries'
import { locate } from './locate'

/**
 * A caller ordering by phone shares where they are, from the link the
 * cashier sent them on WhatsApp: one tap, the phone asks once, and the
 * rider is sent to the door. Open to anyone with the link; the page says
 * nothing of the order, the business only by name. As any theme draws it.
 */
export function useShareLocationPage(token: string) {
  const name = useBrandName()
  const [problem, setProblem] = useState<'denied' | 'unavailable' | 'failed' | null>(null)
  const [locating, setLocating] = useState(false)

  const state = useQuery({
    ...getLocationShareStateOptions({ path: { token } }),
    retry: false,
    staleTime: Infinity,
  })
  const share = useMutation({ ...shareLocationMutation(), onError: () => setProblem('failed') })

  const start = async () => {
    setProblem(null)
    setLocating(true)
    try {
      const fix = await locate()
      share.mutate({
        path: { token },
        body: { latitude: fix.latitude, longitude: fix.longitude, accuracyMeters: Math.round(fix.accuracy) },
      })
    } catch (error) {
      setProblem(error instanceof Error && error.message === 'denied' ? 'denied' : 'unavailable')
    } finally {
      setLocating(false)
    }
  }

  return {
    /** The business, by name: all the page says of it */
    name,
    status: state.isPending
      ? ('loading' as const)
      : state.isError || !state.data?.open
        ? ('expired' as const)
        : share.isSuccess
          ? ('done' as const)
          : ('ask' as const),
    /** Finding the phone, or sending where it is */
    busy: locating || share.isPending,
    /** Why the last try did not go: the phone said no, it could not tell, or the send failed */
    problem,
    start,
  }
}

export type ShareLocationPage = ReturnType<typeof useShareLocationPage>
