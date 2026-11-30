import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { claimPreviewKey } from '@/api/keys'
import { useBrandName } from '@/lib/brand'
import { useLanguage, useT } from '@/lib/i18n'
import { loginPageParams } from '@/lib/oidc'
import { claimAccount, claimWithSocial, previewClaim } from '@/lib/services/identity'
import { useTheme } from '@/context/theme-provider'
import {
  checkClaimForm,
  claimProblem,
  forgetPendingClaim,
  isLinkProblem,
  readPendingClaim,
  rememberPendingClaim,
  type ClaimProblem,
} from './claim'
import { useSocial } from './components/sign-in-options'

/**
 * A customer the business added at the counter by name and phone takes the
 * account over: the link says whose it is, they choose Google or Apple
 * (where the business has them on) or give an email and a password, and
 * the same account (points and orders included) is theirs to sign in to.
 * Google and Apple go by the provider's page and back: the sign-in made
 * there is moved onto this account, and one more pass signs them into it. Open to anyone with the link; nothing here needs a
 * sign-in, and a single-use half-hour token is what guards it. Whose it is
 * As any theme draws it.
 */
export function useClaimPage(token: string | undefined) {
  const t = useT()
  const auth = useAuth()
  const { resolvedTheme } = useTheme()
  const language = useLanguage((s) => s.language)
  const name = useBrandName()

  const [formProblem, setFormProblem] = useState<ClaimProblem | null>(null)

  const preview = useQuery({
    queryKey: claimPreviewKey(token),
    queryFn: () => previewClaim(token!),
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
  })

  const claim = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      claimAccount(token!, email.trim(), password),
    onError: (error) => setFormProblem(claimProblem(error)),
  })

  // Google or Apple: off to the provider, noting the claim for the way back.
  // prompt=login so a session of another account on this browser is not
  // what comes back.
  const { google, apple } = useSocial()
  const startSocial = async (hint: string) => {
    if (!token) return
    setFormProblem(null)
    rememberPendingClaim(token, hint)
    const { extraQueryParams } = loginPageParams(resolvedTheme, language)
    if (auth.isAuthenticated) await auth.removeUser()
    await auth.signinRedirect({ extraQueryParams: { ...extraQueryParams, kc_idp_hint: hint }, prompt: 'login' })
  }

  // Back from the provider, signed in: the claim finishes on its own, once
  const social = useMutation({
    mutationFn: () => claimWithSocial(token!),
    onError: (error) => setFormProblem(claimProblem(error)),
  })
  const socialHint = useRef<string | null>(null)
  const { mutate: finishSocial } = social
  useEffect(() => {
    if (!token || !auth.isAuthenticated || socialHint.current) return
    const pending = readPendingClaim()
    if (pending?.token !== token) return
    socialHint.current = pending.hint
    forgetPendingClaim()
    finishSocial()
  }, [token, auth.isAuthenticated, finishSocial])

  // Theirs now. What they are signed in as is the account that was folded
  // in, so one more pass by the provider (no prompt this time) opens the
  // account with the points and orders.
  const { removeUser, signinRedirect } = auth
  useEffect(() => {
    if (!social.isSuccess || !socialHint.current) return
    const hint = socialHint.current
    const timer = setTimeout(async () => {
      const { extraQueryParams } = loginPageParams(resolvedTheme, language)
      await removeUser()
      await signinRedirect({ extraQueryParams: { ...extraQueryParams, kc_idp_hint: hint } })
    }, 1400)
    return () => clearTimeout(timer)
  }, [social.isSuccess, removeUser, signinRedirect, resolvedTheme, language])

  // Their own sign-in, with the email they just gave already filled in.
  // prompt=login so a session of another account on this browser does not
  // sign them straight back into that one.
  const signIn = async (hint?: string) => {
    const { extraQueryParams } = loginPageParams(resolvedTheme, language)
    if (auth.isAuthenticated) await auth.removeUser()
    await auth.signinRedirect({
      extraQueryParams: hint ? { ...extraQueryParams, login_hint: hint } : extraQueryParams,
      prompt: hint ? 'login' : undefined,
    })
  }

  const submit = (email: string, password: string) => {
    const problem = checkClaimForm(email, password)
    setFormProblem(problem)
    if (!problem) claim.mutate({ email, password })
  }

  const linkProblem: ClaimProblem | null = !token
    ? 'invalid'
    : preview.isError
      ? claimProblem(preview.error)
      : formProblem && isLinkProblem(formProblem)
        ? formProblem
        : null

  return {
    /** The business, by name */
    name,
    title: t('claimTitle', { name }),
    /** What is wrong with the link itself: none, bad, expired, used (then sign in), or a failure to retry */
    linkProblem,
    /** What is wrong with what was typed or chosen, under the field it is about */
    fieldProblem: formProblem && !isLinkProblem(formProblem) ? formProblem : null,
    retry: () => void preview.refetch(),
    /** Whose account it is, once read */
    whose: preview.isPending ? null : { name: preview.data?.name ?? '', phone: preview.data?.phoneNumber ?? null },
    loading: preview.isPending || social.isPending,
    /** The providers the business has on */
    google,
    apple,
    startSocial,
    submit,
    claiming: claim.isPending,
    /** Taken over with an email: the address to sign in with */
    claimedEmail: claim.isSuccess ? claim.data.email : null,
    /** Taken over through Google or Apple: signing in to it next, on its own */
    claimedSocial: social.isSuccess,
    signIn,
    signedIn: auth.isAuthenticated,
  }
}

export type ClaimPage = ReturnType<typeof useClaimPage>
