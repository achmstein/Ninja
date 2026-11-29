import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ShieldCheck, Smartphone, Sparkles } from 'lucide-react'
import type { TenantAppStatus, TenantDetail } from '@ninja/api/control'
import { Button } from '@ninja/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@ninja/ui/card'
import { allOf } from '@ninja/web-core/query-keys'
import { useFormat } from '@/lib/format'
import { useT, type TranslationKey } from '@/lib/i18n'
import { problemDetail } from '@/lib/problem'
import { toast } from '@/lib/toast'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { checkTenantAppMutation, linkFirebaseAppsMutation, setUpTenantAppMutation } from '../api/mutations'
import { getTenantAppOptions, getTenantAppQueryKey, getTenantQueryKey } from '../api/queries'
import { AppBuildCard } from '../app-build'
import { AndroidKeyCard, AppleCard, GoogleSignInCard, IconsCard, PlayCard } from './app-cards'
import { CheckLine, Item } from './app-parts'
import { GiveOwnApp, OwnAppRecord } from './app-record'

export const CHECK_LABELS: Record<string, TranslationKey> = {
  'android-key': 'appAndroidKey',
  play: 'appPlay',
  apple: 'appApple',
  'firebase-android': 'appFirebaseAndroid',
  'firebase-ios': 'appFirebaseIos',
  icon: 'appIcons',
  'apple-team': 'appleTeamId',
  'app-links': 'androidFingerprints',
  'google-sign-in': 'appGoogleSignIn',
}

/**
 * A business's own customer app: what its builds sign and upload with, kept
 * here so nothing is set per business in GitHub. One card per thing to give,
 * each saying whether it is there; Check all tries the keys from the server.
 * A key is never shown again, only that it is set.
 */
export function AppTab({ tenant }: { tenant: TenantDetail }) {
  const path = { slug: tenant.slug }
  const app = useQuery({ ...getTenantAppOptions({ path }), enabled: !!tenant.appId })

  if (!tenant.appId) return <GiveOwnApp tenant={tenant} />
  if (!app.data) return <Skeleton className='h-96 w-full' />
  return <AppCards tenant={tenant} app={app.data} />
}

function AppCards({ tenant, app }: { tenant: TenantDetail; app: TenantAppStatus }) {
  const t = useT()
  const format = useFormat()
  const queryClient = useQueryClient()
  const path = { slug: tenant.slug }

  const onSaved = (status: TenantAppStatus, message: string) => {
    queryClient.setQueryData(getTenantAppQueryKey({ path }), status)
    // The upload key's fingerprint joins the record's
    queryClient.invalidateQueries({ queryKey: allOf(getTenantQueryKey) })
    toast.success(message)
  }
  const onError = (e: unknown) => toast.error(problemDetail(e) || t('somethingWentWrong'))

  const check = useMutation({ ...checkTenantAppMutation(), onSuccess: (s) => onSaved(s, t('appChecked')), onError })
  const setup = useMutation({
    ...setUpTenantAppMutation(),
    onSuccess: (r) => {
      queryClient.setQueryData(getTenantAppQueryKey({ path }), r.app)
      queryClient.invalidateQueries({ queryKey: allOf(getTenantQueryKey) })
      const failed = r.steps.filter((s) => !s.ok)
      if (failed.length === 0) toast.success(t('appSetUpDone'))
      else toast.warning(failed.map((s) => s.detail).join(' · '))
    },
    onError,
  })
  const firebase = useMutation({
    ...linkFirebaseAppsMutation(),
    onSuccess: (r) => onSaved(r.app, r.done.join(' · ')),
    onError,
  })

  const done = [
    app.androidKey.set,
    app.play.set,
    app.apple.set,
    app.icons.icon,
    app.firebase.androidFile && app.firebase.iosFile,
  ]
  const ready = done.filter(Boolean).length

  return (
    <div className='flex flex-col gap-4'>
      <Card>
        <CardHeader className='flex flex-row flex-wrap items-start justify-between gap-3'>
          <div className='space-y-1.5'>
            <CardTitle className='flex items-center gap-2'>
              <Smartphone className='size-4' />
              <span dir='ltr'>{tenant.appId}</span>
            </CardTitle>
            <CardDescription>{t('appReady', { done: ready, total: done.length })}</CardDescription>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button disabled={setup.isPending} onClick={() => setup.mutate({ path })}>
              {setup.isPending ? <Spinner /> : <Sparkles />}
              {t('appSetUp')}
            </Button>
            <Button
              variant='outline'
              disabled={check.isPending || setup.isPending}
              onClick={() => check.mutate({ path })}
            >
              {check.isPending ? <Spinner /> : <ShieldCheck />}
              {t('appCheckAll')}
            </Button>
          </div>
        </CardHeader>
        {app.checks.length > 0 && (
          <CardContent className='space-y-2'>
            {app.checks.map((c) => (
              <CheckLine key={c.item} check={c} />
            ))}
            {app.checkedAt && (
              <p className='text-muted-foreground pt-1 text-xs'>
                {t('appCheckedAt', { when: format.dateTime(app.checkedAt) })}
              </p>
            )}
          </CardContent>
        )}
      </Card>

      <AppBuildCard slug={tenant.slug} />
      <OwnAppRecord
        key={`${tenant.appId}-${tenant.appleTeamId}-${(tenant.androidCertFingerprints ?? []).join(',')}`}
        tenant={tenant}
        uploadSha256={app.androidKey.sha256}
      />

      {/* Two columns that stack each on its own, so a short card never leaves a gap beside a tall one */}
      <div className='grid items-start gap-4 lg:grid-cols-2'>
        <div className='flex flex-col gap-4'>
          <AndroidKeyCard tenant={tenant} app={app} onSaved={onSaved} onError={onError} />
          <AppleCard tenant={tenant} app={app} onSaved={onSaved} onError={onError} />
          <Item
            title={t('appFirebase')}
            set={app.firebase.androidFile && app.firebase.iosFile}
            hint={app.firebase.platformReady ? t('appFirebaseHint') : t('appFirebaseNoAccount')}
          >
            {(app.firebase.androidAppId || app.firebase.iosAppId) && (
              <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs'>
                <dt className='text-muted-foreground'>Android</dt>
                <dd className='truncate font-mono' dir='ltr'>
                  {app.firebase.androidAppId ?? '—'}
                </dd>
                <dt className='text-muted-foreground'>iOS</dt>
                <dd className='truncate font-mono' dir='ltr'>
                  {app.firebase.iosAppId ?? '—'}
                </dd>
              </dl>
            )}
            <Button
              size='sm'
              variant={app.firebase.androidFile ? 'outline' : 'default'}
              disabled={!app.firebase.platformReady || firebase.isPending}
              onClick={() => firebase.mutate({ path })}
            >
              {firebase.isPending && <Spinner />}
              {app.firebase.androidFile ? t('appFirebaseAgain') : t('appFirebaseLink')}
            </Button>
          </Item>
        </div>
        <div className='flex flex-col gap-4'>
          <PlayCard tenant={tenant} app={app} onSaved={onSaved} onError={onError} />
          <IconsCard tenant={tenant} app={app} onSaved={onSaved} onError={onError} />
          {app.googleSignIn.project && (
            <GoogleSignInCard
              key={`${app.googleSignIn.iosClientId}-${app.googleSignIn.playSigningSha1}`}
              tenant={tenant}
              app={app}
              onSaved={onSaved}
              onError={onError}
            />
          )}
        </div>
      </div>
    </div>
  )
}
