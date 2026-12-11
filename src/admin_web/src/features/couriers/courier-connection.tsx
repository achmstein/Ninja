import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy, Plug } from 'lucide-react'
import { Input } from '@ninja/ui/input'
import { allOf } from '@ninja/web-core/query-keys'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { ErrorState } from '@/components/error-state'
import { Field } from '@/components/field'
import { newCourierWebhookSecretMutation, setCourierConnectionMutation } from './api/mutations'
import { getCourierConnectionOptions, getCourierConnectionQueryKey, getCourierProvidersQueryKey } from './api/queries'
import { CourierTestKit } from './courier-account'
import { refusal } from './index'

/**
 * The company's own system, connected through Ninja's courier API: a delivery
 * given to it reaches its system as a job, and its courier's steps come back on
 * their own. The key it gave the business and the secret it signs with are
 * never shown again once saved; the secret is shown the once it is made.
 */
export function CourierConnection({ providerId }: { providerId: number }) {
  const t = useT()
  const queryClient = useQueryClient()
  const path = { providerId }
  const connection = useQuery(getCourierConnectionOptions({ path }))
  const [address, setAddress] = useState<string | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [secret, setSecret] = useState<string | null>(null)
  // Both forget something the company's system needs to be given again: asked first
  const [asking, setAsking] = useState<'disconnect' | 'renew' | null>(null)

  const refresh = () => {
    queryClient.invalidateQueries({
      queryKey: allOf(getCourierConnectionQueryKey),
    })
    queryClient.invalidateQueries({
      queryKey: getCourierProvidersQueryKey(),
    })
  }
  const save = useMutation({
    ...setCourierConnectionMutation(),
    onSuccess: (view) => {
      refresh()
      setApiKey('')
      setAddress(null)
      if (!view.connected) setSecret(null)
      toast.success(t(view.connected ? 'courierConnectionSaved' : 'courierDisconnected'))
    },
    onError: (e) => toast.error(refusal(e) ?? t('somethingWentWrong')),
  })
  const makeSecret = useMutation({
    ...newCourierWebhookSecretMutation(),
    onSuccess: (made) => {
      refresh()
      setSecret(made.secret)
    },
    onError: (e) => toast.error(refusal(e) ?? t('somethingWentWrong')),
  })

  if (connection.isError) return <ErrorState error={connection.error} onRetry={connection.refetch} />
  if (!connection.data) return <Skeleton className='h-24' />
  const view = connection.data
  const shownAddress = address ?? view.apiBaseUrl ?? ''
  const busy = save.isPending || makeSecret.isPending

  const copy = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success(t('courierCopied'))
  }

  return (
    <div className='space-y-4'>
      <p className='text-muted-foreground text-sm'>{t('courierConnectionHint')}</p>
      {!view.canKeepSecrets && <p className='text-warning text-sm'>{t('courierCannotKeepSecrets')}</p>}
      <form
        id='courier-connection'
        className='space-y-4'
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate({
            path,
            body: {
              apiBaseUrl: shownAddress.trim(),
              apiKey: apiKey.trim() || null,
            },
          })
        }}
      >
        <Field label={t('courierApiAddress')} htmlFor='courier-api-address'>
          <Input
            id='courier-api-address'
            value={shownAddress}
            onChange={(e) => setAddress(e.target.value)}
            placeholder='https://'
            maxLength={500}
            inputMode='url'
            dir='ltr'
            disabled={!view.canKeepSecrets}
          />
        </Field>
        <Field
          label={t('courierApiKey')}
          htmlFor='courier-api-key'
          hint={view.hasApiKey ? t('courierApiKeyKept') : undefined}
        >
          <Input
            id='courier-api-key'
            type='password'
            autoComplete='off'
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            maxLength={500}
            dir='ltr'
            disabled={!view.canKeepSecrets}
          />
        </Field>
        <div className='flex flex-wrap gap-2'>
          <Button type='submit' variant='outline' disabled={busy || !view.canKeepSecrets || shownAddress.trim() === ''}>
            {save.isPending && <Spinner />}
            <Plug />
            {view.connected ? t('save') : t('courierConnect')}
          </Button>
          {view.connected && (
            <Button type='button' variant='ghost' disabled={busy} onClick={() => setAsking('disconnect')}>
              {t('courierDisconnect')}
            </Button>
          )}
        </div>
      </form>

      {view.connected && (
        <div className='space-y-4 border-t pt-4'>
          <Field label={t('courierStatusUrl')} htmlFor='courier-status-url' hint={t('courierStatusUrlHint')}>
            <div className='flex gap-2'>
              <Input
                id='courier-status-url'
                value={view.statusUrl}
                readOnly
                dir='ltr'
                className='font-mono text-xs'
                onFocus={(e) => e.target.select()}
              />
              <Button type='button' variant='outline' onClick={() => copy(view.statusUrl)}>
                <Copy />
                {t('copy')}
              </Button>
            </div>
          </Field>
          {secret ? (
            <Field label={t('courierSigningSecret')} htmlFor='courier-secret' hint={t('courierSigningSecretOnce')}>
              <div className='flex gap-2'>
                <Input
                  id='courier-secret'
                  value={secret}
                  readOnly
                  dir='ltr'
                  className='font-mono text-xs'
                  onFocus={(e) => e.target.select()}
                />
                <Button type='button' variant='outline' onClick={() => copy(secret)}>
                  <Copy />
                  {t('copy')}
                </Button>
              </div>
            </Field>
          ) : (
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <span className='text-muted-foreground text-sm'>
                {t(view.hasWebhookSecret ? 'courierSigningSecretKept' : 'courierSigningSecretNone')}
              </span>
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={busy}
                onClick={() => (view.hasWebhookSecret ? setAsking('renew') : makeSecret.mutate({ path }))}
              >
                {makeSecret.isPending && <Spinner />}
                {t(view.hasWebhookSecret ? 'courierSigningSecretRenew' : 'courierSigningSecretMake')}
              </Button>
            </div>
          )}
          <CourierTestKit providerId={providerId} />
        </div>
      )}

      <ConfirmDialog
        open={asking != null}
        onOpenChange={(open) => {
          if (!open) setAsking(null)
        }}
        title={t(asking === 'renew' ? 'courierRenewSecretQuestion' : 'courierDisconnectQuestion')}
        desc={t(asking === 'renew' ? 'courierRenewSecretConsequence' : 'courierDisconnectConsequence')}
        confirmText={t(asking === 'renew' ? 'courierSigningSecretRenew' : 'courierDisconnect')}
        destructive
        handleConfirm={() => {
          if (asking === 'renew') makeSecret.mutate({ path })
          else save.mutate({ path, body: { apiBaseUrl: '' } })
          setAsking(null)
        }}
      />
    </div>
  )
}
