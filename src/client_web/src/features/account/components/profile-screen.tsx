import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Award,
  Download,
  House,
  Info,
  LogOut,
  MapPin,
  Phone,
  ReceiptText,
  Settings,
  Timer,
  User,
  UserRound,
  Wallet,
} from 'lucide-react'
import { callHref, showPhone, useBrandName, useBrandWordmark } from '@/lib/brand'
import { usePrice, useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { BrandMark, BrandWordmark } from '@/components/brand/brand-mark'
import { PoweredByNinja } from '@/components/brand/powered-by-ninja'
import { Notice } from '@/components/ninja/page/notice'
import { NinjaPage, Rise, RiseItem } from '@/components/ninja/page/page'
import { Slab } from '@/components/ninja/page/parts'
import { PointsRing } from '@/components/ninja/page/points-ring'
import { TileAnchor, TileButton, TileGroup, TileLink } from '@/components/ninja/page/tile-row'
import { SignInOptions } from '@/features/auth/public'
import { AddressSheet } from '@/features/delivery/public'
import { BranchSheet } from '@/features/places/public'
import type { ProfilePage } from '../use-profile-page'

/**
 * Ninja's You tab: who you are on the dock's slab (a member's points as a ring), then what you come
 * back to (your bills, your sessions, your tab, your points), each row opening its page as one
 * shape, then the settings and the way out. Flat groups, no shadows: the slab is the one dark thing.
 */
export function ProfileScreen(page: ProfilePage) {
  const t = useT()
  const price = usePrice()
  const { signedIn, features, loyalty, install } = page
  const [branchesOpen, setBranchesOpen] = useState(false)
  const [addressesOpen, setAddressesOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)

  return (
    <NinjaPage title={t('youTab')}>
      <Rise className='flex flex-col gap-5'>
        {/* Who you are, on the dock's slab; a member's points ring round at its end */}
        <RiseItem>
          <Slab className='isolate flex items-center gap-4'>
            {/* Its mark large and faint in the corner, as the other slabs wear theirs; a member's points ring has that corner */}
            {!loyalty && (
              <User className='pointer-events-none absolute -end-6 -bottom-10 -z-10 size-44 -rotate-12 opacity-[0.07]' />
            )}
            <div className='bg-background/12 grid size-16 shrink-0 place-items-center rounded-full text-2xl font-extrabold'>
              {signedIn ? (
                (page.name || '?')[0]?.toUpperCase()
              ) : page.guest ? (
                page.guest.name[0]?.toUpperCase()
              ) : (
                <User className='size-7 opacity-70' />
              )}
            </div>
            <div className='min-w-0 flex-1'>
              {/* Two lines for a long name: beside the avatar and the points ring one line cut it short */}
              <div className='heading text-headline line-clamp-2 break-words'>{page.name || t('guestUser')}</div>
              {page.phone && (
                <div className='text-note truncate opacity-60'>
                  {/* The digits run left to right; the line sits where the page reads from */}
                  <span dir='ltr'>{showPhone(page.phone)}</span>
                </div>
              )}
              {loyalty && (
                <div className='text-caption mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-1 font-bold text-amber-300'>
                  <Award className='size-3.5' />
                  {loyalty.tierName}
                </div>
              )}
              {!signedIn && page.guest && (
                <div className='bg-background/12 text-caption mt-2 inline-flex rounded-full px-2.5 py-1 font-semibold'>
                  {t('orderingAsGuest')}
                </div>
              )}
            </div>
            {loyalty && (
              <Link to='/loyalty' aria-label={t('loyaltyRewards')}>
                <PointsRing points={loyalty.points} progress={loyalty.progress} label={t('pts')} size={96} />
              </Link>
            )}
          </Slab>
          {loyalty?.toNextTier && <p className='text-muted-foreground text-caption px-2 pt-2'>{loyalty.toNextTier}</p>}
        </RiseItem>

        {!signedIn && (
          <RiseItem>
            {/* The same card the Book page asks with: what an account gives, and the ways in */}
            <Notice
              tone='invite'
              icon={UserRound}
              title={t('youSignInTitle')}
              body={page.guest ? t('guestSignInPrompt') : t('signInPrompt')}
              action={<SignInOptions onCard />}
            />
          </RiseItem>
        )}

        {/* What you come back to, each row saying what it holds; its icon and name travel into the page it opens */}
        {signedIn && (
          <RiseItem>
            <TileGroup>
              <TileLink
                to='/bills'
                push='bills'
                icon={ReceiptText}
                label={t('ninjaYourBills')}
                value={
                  page.monthVisits > 0
                    ? `${t('ninjaMonthVisits', { count: String(page.monthVisits) })} ${t('ninjaThisMonth')}`
                    : undefined
                }
              />
              {features.timeBilling && <TileLink to='/stays' push='stays' icon={Timer} label={t('sessions')} />}
              {features.tabs && (
                <TileLink
                  to='/account'
                  push='account'
                  icon={Wallet}
                  label={t('transactions')}
                  value={
                    page.houseBalance !== 0 ? (
                      <span
                        className={cn(
                          'font-semibold tabular-nums',
                          page.houseBalance > 0 ? 'text-destructive' : 'text-emerald-600 dark:text-emerald-400'
                        )}
                      >
                        {price(Math.abs(page.houseBalance))}
                      </span>
                    ) : undefined
                  }
                />
              )}
              {features.loyalty && (
                <TileLink
                  to='/loyalty'
                  push='loyalty'
                  icon={Award}
                  label={page.mayJoinLoyalty ? t('joinOurLoyaltyProgram') : t('loyaltyRewards')}
                  value={loyalty ? <span className='tabular-nums'>{`${loyalty.points} ${t('pts')}`}</span> : undefined}
                />
              )}
            </TileGroup>
          </RiseItem>
        )}

        <RiseItem>
          <TileGroup>
            {page.canChangeBranch && (
              <TileButton
                icon={MapPin}
                label={t('ninjaBranch')}
                value={page.branchName}
                onClick={() => setBranchesOpen(true)}
              />
            )}
            {/* Where a delivery goes, kept on the account: only where the business and some branch deliver */}
            {page.keepsAddresses && (
              <TileButton icon={House} label={t('myAddresses')} onClick={() => setAddressesOpen(true)} />
            )}
            <TileLink to='/settings' push='settings' icon={Settings} label={t('settings')} />
            {page.branchPhone && (
              <TileAnchor
                href={callHref(page.branchPhone)}
                icon={Phone}
                label={t('callUs')}
                sublabel={<span dir='ltr'>{showPhone(page.branchPhone)}</span>}
              />
            )}
            {install.eligible && (
              <TileButton
                icon={Download}
                label={t('installApp')}
                sublabel={t('installAppSubtitle')}
                onClick={install.run}
              />
            )}
            <TileButton icon={Info} label={t('about')} onClick={() => setAboutOpen(true)} />
          </TileGroup>
        </RiseItem>

        {signedIn && (
          <RiseItem>
            <TileGroup>
              <SignOutButton signOut={page.signOut} pending={page.signingOut} />
            </TileGroup>
          </RiseItem>
        )}

        <RiseItem>
          <p className='text-muted-foreground text-caption text-center'>{t('version', { version: __APP_VERSION__ })}</p>
        </RiseItem>
      </Rise>

      <BranchSheet open={branchesOpen} onOpenChange={setBranchesOpen} />
      <AddressSheet open={addressesOpen} onOpenChange={setAddressesOpen} manage />
      <AboutDialog open={aboutOpen} onOpenChange={setAboutOpen} />
      {install.dialog}
    </NinjaPage>
  )
}

function SignOutButton({ signOut, pending }: { signOut: () => void; pending: boolean }) {
  const t = useT()
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <TileButton icon={LogOut} label={t('signOut')} destructive trailing={null} disabled={pending} />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('signOutQuestion')}</AlertDialogTitle>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={signOut}>{t('signOut')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function AboutDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useT()
  const brandName = useBrandName()
  const wordmark = useBrandWordmark()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('about')}</DialogTitle>
        </DialogHeader>
        <div className='flex flex-col items-center gap-3 pb-2 text-center'>
          {wordmark ? (
            <BrandWordmark className='h-14 max-w-[70vw]' />
          ) : (
            <>
              <BrandMark className='size-20 rounded-2xl text-3xl' />
              <div className='text-headline font-bold'>{brandName}</div>
            </>
          )}
          <Badge variant='secondary'>{t('version', { version: __APP_VERSION__ })}</Badge>
          <PoweredByNinja className='pt-2' />
        </div>
      </DialogContent>
    </Dialog>
  )
}
