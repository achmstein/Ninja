import { Mail, Smartphone } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { useBrand } from '@/lib/brand'
import { useLanguage, useT } from '@/lib/i18n'
import { loginPageParams } from '@/lib/oidc'
import { cn } from '@/lib/utils'
import { useTheme } from '@/context/theme-provider'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { pillAction } from '@/components/ui/ninja-sheet'
import { pretendSocial, useSignInPreview } from '../phone-code'
import { usePhoneGate, usePhoneSignIn } from './phone-gate'
import { PhoneSteps } from './phone-steps'

function GoogleIcon() {
  return (
    <svg className='h-4 w-4' viewBox='0 0 24 24' aria-hidden='true'>
      <path
        fill='#4285F4'
        d='M23.52 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.46a5.53 5.53 0 0 1-2.4 3.62v3h3.88c2.26-2.09 3.58-5.17 3.58-8.81Z'
      />
      <path
        fill='#34A853'
        d='M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24Z'
      />
      <path
        fill='#FBBC05'
        d='M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.27a12 12 0 0 0 0 10.78l4.01-3.11Z'
      />
      <path
        fill='#EA4335'
        d='M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.98 11.98 0 0 0 12 0 12 12 0 0 0 1.27 6.61l4.01 3.11C6.22 6.88 8.87 4.77 12 4.77Z'
      />
    </svg>
  )
}

function AppleIcon() {
  return (
    <svg className='h-4 w-4 fill-current' viewBox='0 0 24 24' aria-hidden='true'>
      <path d='M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z' />
    </svg>
  )
}

/** The business's Google and Apple, where it has them on (the brand's auth.social) */
function useSocial() {
  const social = useBrand()?.auth?.social ?? []
  // The preview shows both, whatever the business has on
  const preview = useSignInPreview((p) => p.on)
  if (preview) return { google: { provider: 'google', hint: 'google' }, apple: { provider: 'apple', hint: 'apple' } }
  return {
    google: social.find((p) => p.provider === 'google'),
    apple: social.find((p) => p.provider === 'apple'),
  }
}

/** Not inside another app's built-in browser (Facebook, Instagram, TikTok, a web view): those open no windows */
function windowsOpenHere() {
  return !/FBAN|FBAV|FB_IAB|Instagram|TikTok|Snapchat|Line\/|; wv\)/i.test(navigator.userAgent)
}

/**
 * Off to sign in: the themed Keycloak page follows the app's language and
 * colour scheme; Google and Apple skip it through kc_idp_hint, and a new
 * account opens straight on its registration form (prompt=create).
 */
function useSignIn(onLeave?: () => void) {
  const auth = useAuth()
  const { resolvedTheme } = useTheme()
  const language = useLanguage((state) => state.language)
  const preview = useSignInPreview((p) => p.on)
  return async (idpHint?: string, create = false) => {
    if (preview && idpHint) {
      // As if their window came and went: a moment, then in
      await new Promise((done) => setTimeout(done, 700))
      pretendSocial()
      return
    }
    const { extraQueryParams } = loginPageParams(resolvedTheme, language)
    // Google and Apple in a small window over the page, which stays as it is (an order left open is
    // still open, signed in). Where a window cannot open (an app's built-in browser, a blocker) the
    // whole page goes instead, as it always did
    if (idpHint && windowsOpenHere()) {
      try {
        await auth.signinPopup({
          extraQueryParams: { ...extraQueryParams, kc_idp_hint: idpHint },
          popupWindowFeatures: { width: 480, height: 680 },
        })
        return
      } catch (error) {
        // Shut by the customer: they changed their mind, and stay where they were
        if (error instanceof Error && /closed by user/i.test(error.message)) return
      }
    }
    onLeave?.()
    void auth.signinRedirect({
      prompt: create ? 'create' : undefined,
      extraQueryParams: { ...extraQueryParams, ...(idpHint ? { kc_idp_hint: idpHint } : null) },
    })
  }
}

/**
 * Branded sign-in entry (option 3): Google and Apple skip the Keycloak form
 * entirely via kc_idp_hint — the user only sees the native provider prompt.
 * Only the ones the business has on (the brand's auth.social), each sent to the
 * provider its realm names for it (a stamped business's goes through the
 * platform's hub). Email goes to the themed Keycloak page.
 */
export function SignInOptions({
  onCard = false,
  compact = false,
  page = false,
  onLeave,
  knownPhone,
}: {
  onCard?: boolean
  /** Where room is short (the foot of the order's sheet): Google and Apple side by side on one line */
  compact?: boolean
  /** The whole of a page given to signing in (the order's sheet turned to it): the phone's steps are walked on it */
  page?: boolean
  /** Called as the customer leaves the page to sign in, whichever way: what they were doing can be kept for their return */
  onLeave?: () => void
  /** A number the customer already gave here (a delivery address's): the phone way in uses it unasked */
  knownPhone?: string | null
}) {
  const t = useT()
  const { google, apple } = useSocial()
  const signIn = useSignIn(onLeave)
  const phone = usePhoneSignIn()
  const { signInByPhone, signInWith, phoneGateDialog } = usePhoneGate()
  // A page of its own (the order's sheet turned to signing in): the phone is the main road and is walked
  // right here, the number, its code, a name, each in the last one's place; Google and Apple under it
  if (page && phone)
    return (
      <PhoneSteps
        initialPhone={knownPhone}
        onElsewhere={signInWith}
        autoFocus
        others={
          (google || apple) && (
            <div className='flex flex-col gap-3 pt-1'>
              <div className='text-muted-foreground text-caption flex items-center gap-3'>
                <span className='bg-foreground/10 h-px flex-1' />
                {t('orWith')}
                <span className='bg-foreground/10 h-px flex-1' />
              </div>
              {/* Each in its maker's own dress, side by side: Google's white, Apple's black */}
              <div className='grid auto-cols-fr grid-flow-col gap-2.5'>
                {google && (
                  <button
                    type='button'
                    onClick={() => signIn(google.hint)}
                    className='text-body flex h-13 items-center justify-center gap-2 rounded-2xl border border-black/10 bg-white font-semibold text-black transition-transform active:scale-[0.98]'
                  >
                    <GoogleIcon />
                    {t('continueWithGoogle')}
                  </button>
                )}
                {apple && (
                  <button
                    type='button'
                    onClick={() => signIn(apple.hint)}
                    className='text-body flex h-13 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-black font-semibold text-white transition-transform active:scale-[0.98]'
                  >
                    <AppleIcon />
                    {t('continueWithApple')}
                  </button>
                )}
              </div>
            </div>
          )
        }
      />
    )

  // On its own (a sheet, a page's middle) the buttons keep a narrow column, centred; inside a card
  // (`onCard`: the You page's, the same one the Book page asks with) they take the card's width, and
  // the email button its page colour, which reads on the card's tint
  return (
    <div
      className={cn(
        'w-full gap-2.5',
        compact ? 'grid auto-cols-fr grid-flow-col' : 'flex flex-col',
        !onCard && !compact && 'mx-auto max-w-xs'
      )}
    >
      {/* The one main way in, while the platform can send its code; Google and Apple quieter under it */}
      {phone && (
        <>
          <button
            type='button'
            className={cn(pillAction, 'h-12 w-full')}
            onClick={() => signInByPhone({ phone: knownPhone ?? undefined })}
          >
            <Smartphone className='h-4 w-4' />
            {t('phoneSignInButton')}
          </button>
          {phoneGateDialog}
        </>
      )}
      {google && (
        <Button size='lg' variant='outline' className='rounded-pill w-full' onClick={() => signIn(google.hint)}>
          <GoogleIcon />
          {t('continueWithGoogle')}
        </Button>
      )}
      {apple && (
        <Button
          size='lg'
          variant={phone ? 'outline' : 'default'}
          className={cn('rounded-pill w-full', !phone && 'bg-foreground text-background hover:bg-foreground/90')}
          onClick={() => signIn(apple.hint)}
        >
          <AppleIcon />
          {t('continueWithApple')}
        </Button>
      )}
      {/* No email where the business has Google or Apple on: an email and a password only as the last way in */}
      {!(google || apple || phone) && (
        <Button
          size='lg'
          variant='secondary'
          className={cn('rounded-pill w-full', onCard && 'bg-background hover:bg-background/80')}
          onClick={() => signIn()}
        >
          <Mail className='h-4 w-4' />
          {t('continueWithEmail')}
        </Button>
      )}
    </div>
  )
}

/** Bottom-sheet wrapper for triggers that live inside another layout
 * (header menu, cart bar, room cards). */
export function SignInSheet({
  open,
  onOpenChange,
  title,
  description,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Why it asks, where it was opened for something (a booking); the plain sign-in otherwise */
  title?: string
  description?: string
}) {
  const t = useT()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex flex-col items-center pb-8'>
        <DialogHeader className='text-center'>
          <DialogTitle>{title ?? t('signIn')}</DialogTitle>
          <DialogDescription>{description ?? t('signInPrompt')}</DialogDescription>
        </DialogHeader>
        <SignInOptions />
      </DialogContent>
    </Dialog>
  )
}
