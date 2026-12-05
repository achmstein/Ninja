import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import type { SaveWhatsAppSettingsRequest, WhatsAppSendResult, WhatsAppSettingsDto } from '@ninja/api/control'
import { Alert, AlertDescription, AlertTitle } from '@ninja/ui/alert'
import { Button } from '@ninja/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@ninja/ui/card'
import { Input } from '@ninja/ui/input'
import { Label } from '@ninja/ui/label'
import { useT } from '@/lib/i18n'
import { problemDetail } from '@/lib/problem'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { saveWhatsAppSettingsMutation, testWhatsAppCodeMutation } from './api/mutations'
import { getWhatsAppSettingsOptions, getWhatsAppSettingsQueryKey } from './api/queries'
import { KeyRow, type KeyEdit } from './maps-settings'

/**
 * The phone sign-in's WhatsApp: Ninja's one sending number for every
 * business. Keycloak asks the control plane for each code, and it goes
 * straight through Meta's Cloud API as the approved authentication template;
 * a change here reaches the next code, with no deploy.
 */
export function WhatsAppSettings() {
  const settings = useQuery(getWhatsAppSettingsOptions())
  if (!settings.data) return <Skeleton className='h-96 w-full' />
  // A fresh form for every saved version: what is typed starts empty again
  return <WhatsAppForm key={settings.data.updatedAt ?? 'new'} settings={settings.data} />
}

function WhatsAppForm({ settings }: { settings: WhatsAppSettingsDto }) {
  const t = useT()
  const queryClient = useQueryClient()
  const [enabled, setEnabled] = useState(settings.enabled)
  const [numberId, setNumberId] = useState(settings.phoneNumberId ?? '')
  const [token, setToken] = useState<KeyEdit>({ mode: 'keep' })
  const [template, setTemplate] = useState(settings.template)
  const [arabic, setArabic] = useState(settings.languageAr)
  const [english, setEnglish] = useState(settings.languageEn)
  const [version, setVersion] = useState(settings.apiVersion)

  const save = useMutation({
    ...saveWhatsAppSettingsMutation(),
    onSuccess: (saved) => {
      queryClient.setQueryData(getWhatsAppSettingsQueryKey(), saved)
      toast.success(t('whatsAppSaved'))
    },
    onError: (e) => toast.error(problemDetail(e) || t('somethingWentWrong')),
  })

  const tokenChanged = token.mode === 'clear' || (token.mode === 'replace' && token.value.trim() !== '')
  const dirty =
    tokenChanged ||
    enabled !== settings.enabled ||
    numberId.trim() !== (settings.phoneNumberId ?? '') ||
    template.trim() !== settings.template ||
    arabic.trim() !== settings.languageAr ||
    english.trim() !== settings.languageEn ||
    version.trim() !== settings.apiVersion

  const submit = () => {
    const body: SaveWhatsAppSettingsRequest = {
      enabled,
      phoneNumberId: numberId.trim() || null,
      token: token.mode === 'replace' && token.value.trim() !== '' ? token.value.trim() : null,
      clearToken: token.mode === 'clear',
      template: template.trim(),
      languageAr: arabic.trim(),
      languageEn: english.trim(),
      apiVersion: version.trim(),
    }
    save.mutate({ body })
  }

  return (
    <form
      className='space-y-6'
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      {!settings.ready && (
        <Alert className='border-amber-500/40 bg-amber-500/10'>
          <AlertTitle>{t('whatsAppOff')}</AlertTitle>
          <AlertDescription>{t('whatsAppOffHint')}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t('whatsAppSender')}</CardTitle>
          <CardDescription>{t('whatsAppSenderHint')}</CardDescription>
        </CardHeader>
        <CardContent className='space-y-5'>
          <div className='flex items-center gap-3'>
            <Switch id='whatsapp-enabled' checked={enabled} onCheckedChange={setEnabled} />
            <Label htmlFor='whatsapp-enabled'>{t('whatsAppEnabled')}</Label>
          </div>
          <Field id='whatsapp-number-id' label={t('whatsAppNumberId')} hint={t('whatsAppNumberIdHint')}>
            <Input
              id='whatsapp-number-id'
              dir='ltr'
              inputMode='numeric'
              className='font-mono sm:max-w-sm'
              value={numberId}
              onChange={(e) => setNumberId(e.target.value)}
              placeholder='123456789012345'
            />
          </Field>
          <KeyRow
            id='whatsapp-token'
            label={t('whatsAppToken')}
            hint={t('whatsAppTokenHint')}
            saved={settings.token}
            edit={token}
            onChange={setToken}
          />
          <Field id='whatsapp-template' label={t('whatsAppTemplate')} hint={t('whatsAppTemplateHint')}>
            <Input
              id='whatsapp-template'
              dir='ltr'
              className='font-mono sm:max-w-sm'
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
            />
          </Field>
          <Field id='whatsapp-language-ar' label={t('whatsAppLanguages')} hint={t('whatsAppLanguagesHint')}>
            <div className='flex gap-2'>
              <Input
                id='whatsapp-language-ar'
                dir='ltr'
                className='w-28 font-mono'
                value={arabic}
                onChange={(e) => setArabic(e.target.value)}
                aria-label={t('whatsAppLanguageAr')}
              />
              <Input
                dir='ltr'
                className='w-28 font-mono'
                value={english}
                onChange={(e) => setEnglish(e.target.value)}
                aria-label={t('whatsAppLanguageEn')}
              />
            </div>
          </Field>
          <Field id='whatsapp-version' label={t('whatsAppApiVersion')} hint={t('whatsAppApiVersionHint')}>
            <Input
              id='whatsapp-version'
              dir='ltr'
              className='w-28 font-mono'
              value={version}
              onChange={(e) => setVersion(e.target.value)}
            />
          </Field>
        </CardContent>
      </Card>

      <div className='flex items-center justify-end gap-3'>
        {dirty && <span className='text-muted-foreground text-sm'>{t('mapsUnsaved')}</span>}
        <Button type='submit' disabled={!dirty || save.isPending}>
          {save.isPending && <Spinner />}
          {t('save')}
        </Button>
      </div>

      <TestCard ready={settings.token.set && !!settings.phoneNumberId} />
      <UsageCard settings={settings} />
    </form>
  )
}

function Field({ id, label, hint, children }: { id: string; label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className='grid gap-2 sm:grid-cols-[10rem_1fr] sm:items-start'>
      <Label htmlFor={id} className='pt-2'>
        {label}
      </Label>
      <div className='space-y-1.5'>
        {children}
        <p className='text-muted-foreground text-xs'>{hint}</p>
      </div>
    </div>
  )
}

/** One made-up code to a phone, through the saved settings straight to Meta: whether it arrives, and how fast. */
function TestCard({ ready }: { ready: boolean }) {
  const t = useT()
  const [number, setNumber] = useState('')
  const [language, setLanguage] = useState<'ar' | 'en'>('ar')
  const test = useMutation(testWhatsAppCodeMutation())
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('whatsAppTest')}</CardTitle>
        <CardDescription>{t('whatsAppTestHint')}</CardDescription>
      </CardHeader>
      <CardContent className='space-y-3'>
        <div className='flex flex-wrap items-center gap-2'>
          <Input
            dir='ltr'
            inputMode='tel'
            className='w-56 font-mono'
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder='+201012345678'
            aria-label={t('whatsAppTestNumber')}
          />
          <div className='flex rounded-md border p-0.5'>
            {(['ar', 'en'] as const).map((l) => (
              <button
                key={l}
                type='button'
                onClick={() => setLanguage(l)}
                className={cn('rounded px-3 py-1 text-xs font-medium', language === l && 'bg-muted')}
              >
                {l === 'ar' ? 'العربية' : 'English'}
              </button>
            ))}
          </div>
          <Button
            type='button'
            variant='outline'
            disabled={!ready || number.trim() === '' || test.isPending}
            onClick={() => test.mutate({ body: { number: number.trim(), language } })}
          >
            {test.isPending ? <Spinner /> : <Send />}
            {t('whatsAppTestSend')}
          </Button>
        </div>
        {!ready && <p className='text-muted-foreground text-xs'>{t('whatsAppTestSaveFirst')}</p>}
        {test.data && <TestLine result={test.data} />}
        {test.isError && (
          <p className='text-destructive text-xs'>{problemDetail(test.error) || t('somethingWentWrong')}</p>
        )}
      </CardContent>
    </Card>
  )
}

function TestLine({ result }: { result: WhatsAppSendResult }) {
  const t = useT()
  return (
    <p className={cn('text-xs', result.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive')}>
      {result.ok
        ? t('whatsAppTestOk', { ms: String(result.milliseconds) })
        : t('whatsAppTestFailed', { error: result.error ?? '' })}
    </p>
  )
}

/** Codes by business over the last 30 days: what Meta bills, by whom. */
function UsageCard({ settings }: { settings: WhatsAppSettingsDto }) {
  const t = useT()
  const total = settings.usage.reduce((sum, u) => sum + Number(u.sent), 0)
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('whatsAppUsage')}</CardTitle>
        <CardDescription>{t('whatsAppUsageHint', { count: total })}</CardDescription>
      </CardHeader>
      <CardContent>
        {settings.usage.length === 0 ? (
          <p className='text-muted-foreground text-sm'>{t('whatsAppUsageNone')}</p>
        ) : (
          <table className='w-full max-w-md text-sm'>
            <thead>
              <tr className='text-muted-foreground text-start text-xs'>
                <th className='py-1.5 text-start font-medium'>{t('whatsAppUsageBusiness')}</th>
                <th className='py-1.5 text-end font-medium'>{t('whatsAppUsageSent')}</th>
                <th className='py-1.5 text-end font-medium'>{t('whatsAppUsageFailed')}</th>
              </tr>
            </thead>
            <tbody>
              {settings.usage.map((u) => (
                <tr key={u.slug} className='border-t'>
                  <td className='py-1.5 font-mono'>{u.slug}</td>
                  <td className='py-1.5 text-end tabular-nums'>{Number(u.sent)}</td>
                  <td className={cn('py-1.5 text-end tabular-nums', Number(u.failed) > 0 && 'text-destructive')}>
                    {Number(u.failed)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  )
}
