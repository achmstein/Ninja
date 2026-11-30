import { useState } from 'react'
import { Eye, EyeOff, Link2Off, Loader2 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { showPhone } from '@/lib/brand'
import { useT, type TranslationKey } from '@/lib/i18n'
import { blurSwap } from '@/lib/motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { BrandMark } from '@/components/brand/brand-mark'
import { DrawnCheck } from '@/components/motion/morph-button'
import { NinjaPage, Rise, RiseItem } from '@/components/ninja/page/page'
import { Empty, Panel, Slab } from '@/components/ninja/page/parts'
import { type ClaimProblem } from '../claim'
import type { ClaimPage } from '../use-claim-page'
import { AppleIcon, GoogleIcon } from './sign-in-options'

const problemText: Record<ClaimProblem, TranslationKey> = {
  invalid: 'claimInvalid',
  expired: 'claimExpired',
  used: 'claimUsed',
  emailTaken: 'claimEmailTaken',
  socialTaken: 'claimSocialTaken',
  badEmail: 'claimBadEmail',
  weakPassword: 'passwordMustBe8Chars',
  tooMany: 'claimTooMany',
  failed: 'claimFailed',
}

/** Ninja's claim page: whose it is on the slab, which becomes the drawn tick once it is theirs */
export function ClaimScreen(page: ClaimPage) {
  const t = useT()
  const reduced = useReducedMotion()
  const { name, title, linkProblem, fieldProblem, google, apple, claimedEmail, signIn } = page
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  if (linkProblem) {
    return (
      <NinjaPage title={title}>
        <Empty icon={Link2Off} title={t(problemText[linkProblem], { name })}>
          {linkProblem === 'used' && (
            <Button size='lg' className='w-full max-w-sm rounded-full' onClick={() => signIn()}>
              {t('signIn')}
            </Button>
          )}
          {linkProblem !== 'used' && linkProblem !== 'invalid' && linkProblem !== 'expired' && (
            <Button variant='outline' className='rounded-full' onClick={page.retry}>
              {t('retry')}
            </Button>
          )}
        </Empty>
      </NinjaPage>
    )
  }

  const swap = blurSwap(reduced)

  return (
    <NinjaPage title={title}>
      <Rise className='flex flex-col gap-4'>
        {/* Whose account it is, and then that it is theirs: one slab, its content swapped in place */}
        <RiseItem>
          <Slab className='flex flex-col items-center gap-3 py-7 text-center'>
            <AnimatePresence mode='popLayout' initial={false}>
              {claimedEmail != null || page.claimedSocial ? (
                <motion.div key='done' {...swap} className='flex flex-col items-center gap-3'>
                  <span className='grid size-16 place-items-center rounded-full bg-emerald-500 text-white'>
                    <DrawnCheck reduced={!!reduced} className='size-8' />
                  </span>
                  <p className='heading text-headline'>{t('claimDone')}</p>
                  <p className='text-muted-foreground text-note'>
                    {claimedEmail != null ? t('claimDoneHint', { email: claimedEmail }) : t('claimDoneSocialHint')}
                  </p>
                </motion.div>
              ) : (
                <motion.div key='whose' {...swap} className='flex flex-col items-center gap-3'>
                  <BrandMark className='size-16 rounded-2xl text-2xl' />
                  {!page.whose ? (
                    <Skeleton className='bg-background/10 h-6 w-40' />
                  ) : (
                    <div className='flex flex-col items-center'>
                      <p className='heading text-headline'>{page.whose.name}</p>
                      {page.whose.phone && (
                        <p className='text-muted-foreground text-note' dir='ltr'>
                          {showPhone(page.whose.phone)}
                        </p>
                      )}
                    </div>
                  )}
                  <p className='text-muted-foreground text-note'>
                    {t(google || apple ? 'claimIntroChoose' : 'claimIntro', { name })}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </Slab>
        </RiseItem>

        <RiseItem>
          {claimedEmail != null ? (
            <Button
              size='lg'
              className='text-body h-[52px] w-full rounded-full font-bold'
              onClick={() => signIn(claimedEmail)}
            >
              {t('signIn')}
            </Button>
          ) : page.claimedSocial ? (
            <div className='text-muted-foreground flex justify-center py-4'>
              <Loader2 className='size-5 animate-spin' />
            </div>
          ) : page.loading ? (
            <Skeleton className='h-64 rounded-[1.5rem]' />
          ) : (
            <Panel className='flex flex-col gap-4 p-5'>
              {(google || apple) && (
                <div className='flex flex-col gap-2.5'>
                  {google && (
                    <Button
                      size='lg'
                      variant='outline'
                      className='rounded-pill w-full'
                      onClick={() => page.startSocial(google.hint)}
                    >
                      <GoogleIcon />
                      {t('continueWithGoogle')}
                    </Button>
                  )}
                  {apple && (
                    <Button
                      size='lg'
                      className='bg-foreground text-background hover:bg-foreground/90 rounded-pill w-full'
                      onClick={() => page.startSocial(apple.hint)}
                    >
                      <AppleIcon />
                      {t('continueWithApple')}
                    </Button>
                  )}
                  {fieldProblem === 'socialTaken' && (
                    <p className='text-destructive text-note text-center'>{t('claimSocialTaken')}</p>
                  )}
                  <div className='text-muted-foreground text-caption flex items-center gap-3 px-2 pt-1.5'>
                    <div className='bg-border h-px flex-1' />
                    {t('claimOrEmail')}
                    <div className='bg-border h-px flex-1' />
                  </div>
                </div>
              )}
              <form
                className='flex flex-col gap-4'
                onSubmit={(e) => {
                  e.preventDefault()
                  page.submit(email, password)
                }}
                noValidate
              >
                <div className='space-y-2'>
                  <Label htmlFor='claimEmail'>{t('email')}</Label>
                  <Input
                    id='claimEmail'
                    type='email'
                    autoComplete='email'
                    dir='ltr'
                    className='h-12 rounded-2xl'
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={fieldProblem === 'badEmail' || fieldProblem === 'emailTaken'}
                  />
                  {(fieldProblem === 'badEmail' || fieldProblem === 'emailTaken') && (
                    <p className='text-destructive text-note'>{t(problemText[fieldProblem], { name })}</p>
                  )}
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='claimPassword'>{t('password')}</Label>
                  <div className='relative'>
                    <Input
                      id='claimPassword'
                      type={showPassword ? 'text' : 'password'}
                      autoComplete='new-password'
                      dir='ltr'
                      // ltr for what is typed, so its own end is the right; in Arabic the eye sits on the left,
                      // and the room for it goes there too
                      className='h-12 rounded-2xl pr-11 rtl:pr-4 rtl:pl-11'
                      placeholder={t('createPassword')}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-invalid={fieldProblem === 'weakPassword'}
                    />
                    <button
                      type='button'
                      className='text-muted-foreground absolute inset-y-0 end-0 grid w-11 place-items-center'
                      aria-label={t(showPassword ? 'hidePassword' : 'showPassword')}
                      onClick={() => setShowPassword((v) => !v)}
                    >
                      {showPassword ? <EyeOff className='size-4' /> : <Eye className='size-4' />}
                    </button>
                  </div>
                  {fieldProblem === 'weakPassword' && (
                    <p className='text-destructive text-note'>{t('passwordMustBe8Chars')}</p>
                  )}
                </div>

                {(fieldProblem === 'tooMany' || fieldProblem === 'failed') && (
                  <p className='text-destructive text-note text-center'>{t(problemText[fieldProblem], { name })}</p>
                )}
                {page.signedIn && (
                  <p className='text-muted-foreground text-note text-center'>{t('claimSignedInNote')}</p>
                )}

                <Button
                  type='submit'
                  size='lg'
                  className='text-body h-[52px] rounded-full font-bold'
                  disabled={page.claiming}
                >
                  {page.claiming && <Loader2 className='size-4 animate-spin' />}
                  {t('claimSubmit')}
                </Button>
              </form>
            </Panel>
          )}
        </RiseItem>
      </Rise>
    </NinjaPage>
  )
}
