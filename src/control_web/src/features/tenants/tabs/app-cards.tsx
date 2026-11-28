import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { KeyRound } from 'lucide-react'
import type { TenantAppStatus, TenantDetail } from '@ninja/api/control'
import { readFileBase64, readFileText } from '@/lib/files'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import {
  generateAndroidKeyMutation,
  importAndroidKeyMutation,
  setAppIconsFromBrandMutation,
  setAppIconsMutation,
  setAppleKeyMutation,
  setAppGoogleSignInMutation,
  setPlayKeyMutation,
} from '../api/mutations'
import { Field, FilePick, Fingerprint, IconPick, Item } from './app-parts'

type CardProps = {
  tenant: TenantDetail
  app: TenantAppStatus
  onSaved: (status: TenantAppStatus, message: string) => void
  onError: (e: unknown) => void
}

export function AndroidKeyCard({ tenant, app, onSaved, onError }: CardProps) {
  const t = useT()
  const path = { slug: tenant.slug }
  const [importing, setImporting] = useState(false)
  const [confirm, setConfirm] = useState<'generate' | 'import' | null>(null)
  const [file, setFile] = useState<string | null>(null)
  const [alias, setAlias] = useState('upload')
  const [storePassword, setStorePassword] = useState('')
  const [keyPassword, setKeyPassword] = useState('')

  const generate = useMutation({
    ...generateAndroidKeyMutation(),
    onSuccess: (s) => onSaved(s, t('appAndroidKeyMade')),
    onError,
  })
  const take = useMutation({
    ...importAndroidKeyMutation(),
    onSuccess: (s) => {
      setImporting(false)
      setFile(null)
      setStorePassword('')
      setKeyPassword('')
      onSaved(s, t('appAndroidKeyImported'))
    },
    onError,
  })
  const doImport = (replace: boolean) =>
    file &&
    take.mutate({
      path,
      body: { keystore: file, alias, storePassword, keyPassword: keyPassword || null, confirm: replace },
    })

  const key = app.androidKey
  return (
    <Item
      title={t('appAndroidKey')}
      set={key.set}
      hint={
        key.set
          ? key.format === 'jks'
            ? t('appAndroidKeyJks')
            : t('appAndroidKeySet', { alias: key.alias ?? '' })
          : t('appAndroidKeyHint')
      }
    >
      {key.sha256 && <Fingerprint label='SHA-256' value={key.sha256} />}
      {key.sha1 && <Fingerprint label='SHA-1' value={key.sha1} />}
      {importing ? (
        <div className='space-y-3'>
          <Input
            type='file'
            accept='.jks,.keystore,.p12,.pfx'
            onChange={async (e) => setFile(e.target.files?.[0] ? await readFileBase64(e.target.files[0]) : null)}
          />
          <div className='grid gap-2 sm:grid-cols-3'>
            <Field id='key-alias' label={t('appKeyAlias')} value={alias} onChange={setAlias} />
            <Field
              id='key-store'
              label={t('appStorePassword')}
              value={storePassword}
              onChange={setStorePassword}
              secret
            />
            <Field
              id='key-pass'
              label={t('appKeyPassword')}
              value={keyPassword}
              onChange={setKeyPassword}
              secret
              placeholder={t('appKeyPasswordSame')}
            />
          </div>
          <div className='flex gap-2'>
            <Button
              size='sm'
              disabled={!file || !storePassword || take.isPending}
              onClick={() => (key.set ? setConfirm('import') : doImport(false))}
            >
              {take.isPending && <Spinner />}
              {t('appImport')}
            </Button>
            <Button size='sm' variant='ghost' onClick={() => setImporting(false)}>
              {t('cancel')}
            </Button>
          </div>
        </div>
      ) : (
        <div className='flex flex-wrap gap-2'>
          <Button
            size='sm'
            variant={key.set ? 'outline' : 'default'}
            disabled={generate.isPending}
            onClick={() => (key.set ? setConfirm('generate') : generate.mutate({ path, body: {} }))}
          >
            {generate.isPending ? <Spinner /> : <KeyRound />}
            {t('appGenerate')}
          </Button>
          <Button size='sm' variant='outline' onClick={() => setImporting(true)}>
            {t('appImportExisting')}
          </Button>
        </div>
      )}

      <AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('appReplaceKeyTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('appReplaceKeyHint')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirm === 'generate') generate.mutate({ path, body: { confirm: true } })
                else doImport(true)
                setConfirm(null)
              }}
            >
              {t('appReplaceKey')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Item>
  )
}

/**
 * Google sign-in in the app: Google answers only an app whose own clients are
 * in the platform sign-in client's Google Cloud project. Android's is made by
 * Firebase once it has the SHA-1 of the key Play signs with; iOS's is made by
 * hand there and its id given here.
 */
export function GoogleSignInCard({ tenant, app, onSaved, onError }: CardProps) {
  const t = useT()
  const google = app.googleSignIn
  const [ios, setIos] = useState(google.iosClientGiven ? (google.iosClientId ?? '') : '')
  const [playSha1, setPlaySha1] = useState(google.playSigningSha1 ?? '')
  const save = useMutation({
    ...setAppGoogleSignInMutation(),
    onSuccess: (s) => onSaved(s, t('appGoogleSignInSaved')),
    onError,
  })
  const dirty =
    ios.trim() !== (google.iosClientGiven ? (google.iosClientId ?? '') : '') ||
    playSha1.trim() !== (google.playSigningSha1 ?? '')
  return (
    <Item
      title={t('appGoogleSignIn')}
      set={google.iosClientInProject && !!google.playSigningSha1}
      hint={t('appGoogleSignInHint', { project: google.project ?? '' })}
    >
      <div className='space-y-1'>
        <Field
          id='google-play-sha1'
          label={t('appPlaySigningSha1')}
          value={playSha1}
          onChange={setPlaySha1}
          placeholder='AA:BB:…'
        />
        <p className='text-muted-foreground text-xs'>{t('appPlaySigningSha1Hint')}</p>
      </div>
      <div className='space-y-1'>
        <Field
          id='google-ios'
          label={t('appGoogleIosClient')}
          value={ios}
          onChange={setIos}
          placeholder={google.iosClientId ?? `${google.project}-….apps.googleusercontent.com`}
        />
        <p className={cn('text-xs', google.iosClientInProject ? 'text-muted-foreground' : 'text-destructive')}>
          {google.iosClientInProject
            ? t('appGoogleIosClientOk')
            : t('appGoogleIosClientHint', { project: google.project ?? '', bundle: tenant.appId ?? '' })}
        </p>
      </div>
      <Button
        size='sm'
        disabled={!dirty || save.isPending}
        onClick={() =>
          save.mutate({
            path: { slug: tenant.slug },
            body: { iosClientId: ios.trim() || null, playSigningSha1: playSha1.trim() || null },
          })
        }
      >
        {save.isPending && <Spinner />}
        {t('save')}
      </Button>
    </Item>
  )
}

export function PlayCard({ tenant, app, onSaved, onError }: CardProps) {
  const t = useT()
  const save = useMutation({ ...setPlayKeyMutation(), onSuccess: (s) => onSaved(s, t('appPlaySaved')), onError })
  return (
    <Item
      title={t('appPlay')}
      set={app.play.set}
      hint={app.play.clientEmail ?? t('appPlayHint')}
      mono={!!app.play.clientEmail}
    >
      <FilePick
        id='play-key'
        accept='application/json,.json'
        label={app.play.set ? t('appReplaceFile') : t('appPlayFile')}
        busy={save.isPending}
        onPick={async (f) =>
          save.mutate({ path: { slug: tenant.slug }, body: { serviceAccountJson: await readFileText(f) } })
        }
      />
    </Item>
  )
}

export function AppleCard({ tenant, app, onSaved, onError }: CardProps) {
  const t = useT()
  const [keyId, setKeyId] = useState(app.apple.keyId ?? '')
  const [issuerId, setIssuerId] = useState(app.apple.issuerId ?? '')
  const [p8, setP8] = useState<string | null>(null)
  const save = useMutation({
    ...setAppleKeyMutation(),
    onSuccess: (s) => {
      setP8(null)
      onSaved(s, t('appAppleSaved'))
    },
    onError,
  })
  return (
    <Item
      title={t('appApple')}
      set={app.apple.set}
      hint={app.apple.set ? t('appAppleSet', { keyId: app.apple.keyId ?? '' }) : t('appAppleHint')}
    >
      <div className='grid gap-2 sm:grid-cols-2'>
        <Field id='asc-key' label={t('appAppleKeyId')} value={keyId} onChange={setKeyId} />
        <Field id='asc-issuer' label={t('appAppleIssuerId')} value={issuerId} onChange={setIssuerId} />
      </div>
      <Input
        type='file'
        accept='.p8'
        aria-label={t('appAppleP8')}
        onChange={async (e) => setP8(e.target.files?.[0] ? await readFileText(e.target.files[0]) : null)}
      />
      <Button
        size='sm'
        disabled={!p8 || !keyId.trim() || !issuerId.trim() || save.isPending}
        onClick={() => p8 && save.mutate({ path: { slug: tenant.slug }, body: { keyId, issuerId, privateKey: p8 } })}
      >
        {save.isPending && <Spinner />}
        {t('save')}
      </Button>
    </Item>
  )
}

export function IconsCard({ tenant, app, onSaved, onError }: CardProps) {
  const t = useT()
  const path = { slug: tenant.slug }
  const save = useMutation({ ...setAppIconsMutation(), onSuccess: (s) => onSaved(s, t('appIconsSaved')), onError })
  const brand = useMutation({
    ...setAppIconsFromBrandMutation(),
    onSuccess: (s) => onSaved(s, t('appIconsFromBrandDone')),
    onError,
  })
  const busy = save.isPending || brand.isPending
  return (
    <Item title={t('appIcons')} set={app.icons.icon} hint={t('appIconsHint')}>
      <Button
        size='sm'
        variant={app.icons.icon ? 'outline' : 'default'}
        disabled={busy}
        onClick={() => brand.mutate({ path })}
      >
        {brand.isPending && <Spinner />}
        {t('appIconsFromBrand')}
      </Button>
      <div className='flex flex-wrap items-start gap-4'>
        <IconPick
          slug={tenant.slug}
          which='icon'
          label={t('appIcon')}
          set={app.icons.icon}
          busy={busy}
          onPick={async (f) => save.mutate({ path, body: { icon: await readFileBase64(f) } })}
        />
        <IconPick
          slug={tenant.slug}
          which='foreground'
          label={t('appIconForeground')}
          set={app.icons.foreground}
          busy={busy}
          onPick={async (f) => save.mutate({ path, body: { foreground: await readFileBase64(f) } })}
        />
      </div>
    </Item>
  )
}
