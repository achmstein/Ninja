import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import type { AiProviderDto } from '@ninja/api/control'
import { useT, type TranslationKey } from '@/lib/i18n'
import { problemDetail } from '@/lib/problem'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { ProviderLogo } from '@/components/provider-logo'
import { RolesCard, UsageCard } from './ai-settings-parts'
import { deleteAiProviderMutation, saveAiProviderMutation } from './api/mutations'
import { getAiSettingsOptions, getAiSettingsQueryKey } from './api/queries'

/** The roles the services ask for, in the order they matter, with what each is for */
export const ROLES: { role: string; label: TranslationKey; hint: TranslationKey }[] = [
  { role: 'main', label: 'aiRoleMain', hint: 'aiRoleMainHint' },
  { role: 'fallback', label: 'aiRoleFallback', hint: 'aiRoleFallbackHint' },
  { role: 'vision', label: 'aiRoleVision', hint: 'aiRoleVisionHint' },
  { role: 'image', label: 'aiRoleImage', hint: 'aiRoleImageHint' },
]

/** Services that speak OpenAI's chat API, their base addresses filled in */
const PRESETS: { name: string; baseUrl: string }[] = [
  { name: 'Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/' },
  { name: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
  { name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1' },
  { name: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1/' },
]

export const NONE = '__none'

/**
 * The platform's AI: the providers it may call and which model answers each
 * role. Every business's AI goes through the platform's gateway, so a model
 * picked here answers the next call of every business, nothing restarted.
 */
export function AiSettings() {
  const t = useT()
  const settings = useQuery(getAiSettingsOptions())
  const [editing, setEditing] = useState<AiProviderDto | 'new' | null>(null)

  if (!settings.data) return <Skeleton className='h-96 w-full' />
  const data = settings.data

  return (
    <div className='space-y-6'>
      {!data.configured && (
        <Alert className='border-amber-500/40 bg-amber-500/10'>
          <AlertTitle>{t('aiNotConfigured')}</AlertTitle>
          <AlertDescription>{t('aiNotConfiguredHint')}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className='flex flex-row items-start justify-between gap-4'>
          <div className='space-y-1.5'>
            <CardTitle>{t('aiProviders')}</CardTitle>
            <CardDescription>{t('aiProvidersHint')}</CardDescription>
          </div>
          <Button size='sm' onClick={() => setEditing('new')}>
            <Plus />
            {t('aiAddProvider')}
          </Button>
        </CardHeader>
        <CardContent>
          {data.providers.length === 0 ? (
            <p className='text-muted-foreground text-sm'>{t('aiNoProviders')}</p>
          ) : (
            <div className='divide-y rounded-md border'>
              {data.providers.map((provider) => (
                <ProviderRow key={provider.id} provider={provider} onEdit={() => setEditing(provider)} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <RolesCard settings={data} />
      <UsageCard />

      <ProviderDialog
        key={editing === null ? 'closed' : editing === 'new' ? 'new' : editing.id}
        provider={editing === 'new' ? null : editing}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
      />
    </div>
  )
}

function ProviderRow({ provider, onEdit }: { provider: AiProviderDto; onEdit: () => void }) {
  const t = useT()
  const queryClient = useQueryClient()
  const remove = useMutation({
    ...deleteAiProviderMutation(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: getAiSettingsQueryKey() }),
    onError: (e) => toast.error(problemDetail(e) || t('somethingWentWrong')),
  })
  return (
    <div className='flex flex-wrap items-center gap-3 p-3'>
      <span className='bg-muted grid size-10 shrink-0 place-items-center rounded-lg'>
        <ProviderLogo name={provider.name} baseUrl={provider.baseUrl} className='size-6' />
      </span>
      <div className='min-w-0 flex-1'>
        <div className='font-medium'>{provider.name}</div>
        <div className='text-muted-foreground truncate text-xs'>{provider.baseUrl}</div>
      </div>
      <Badge variant='outline' className='font-mono'>
        ••••{provider.keyHint}
      </Badge>
      <Button variant='ghost' size='icon' className='size-9' onClick={onEdit} aria-label={t('edit')}>
        <Pencil />
      </Button>
      <Button
        variant='ghost'
        size='icon'
        className='text-destructive size-9'
        disabled={remove.isPending}
        onClick={() => {
          if (window.confirm(t('aiDeleteProviderConfirm', { name: provider.name })))
            remove.mutate({ path: { id: Number(provider.id) } })
        }}
        aria-label={t('aiDeleteProvider')}
      >
        <Trash2 />
      </Button>
    </div>
  )
}

/** A provider added or changed: a preset fills the address; the key is asked for once and never shown again. */
function ProviderDialog({
  provider,
  open,
  onOpenChange,
}: {
  provider: AiProviderDto | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const t = useT()
  const queryClient = useQueryClient()
  const [name, setName] = useState(provider?.name ?? '')
  const [baseUrl, setBaseUrl] = useState(provider?.baseUrl ?? '')
  const [apiKey, setApiKey] = useState('')
  const save = useMutation({
    ...saveAiProviderMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getAiSettingsQueryKey() })
      toast.success(t('aiProviderSaved'))
      onOpenChange(false)
    },
    onError: (e) => toast.error(problemDetail(e) || t('somethingWentWrong')),
  })
  const canSave = name.trim() !== '' && baseUrl.trim() !== '' && (provider !== null || apiKey.trim() !== '')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>{provider ? t('aiEditProvider') : t('aiAddProvider')}</DialogTitle>
          <DialogDescription>{t('aiProviderDialogHint')}</DialogDescription>
        </DialogHeader>
        <form
          id='ai-provider'
          className='grid gap-4'
          onSubmit={(e) => {
            e.preventDefault()
            if (!canSave) return
            save.mutate({
              body: {
                id: provider ? Number(provider.id) : null,
                name: name.trim(),
                baseUrl: baseUrl.trim(),
                apiKey: apiKey.trim() || null,
              },
            })
          }}
        >
          {!provider && (
            <div className='flex flex-wrap gap-2'>
              {PRESETS.map((preset) => (
                <Button
                  key={preset.name}
                  type='button'
                  variant={baseUrl === preset.baseUrl ? 'secondary' : 'outline'}
                  size='sm'
                  className={cn(baseUrl === preset.baseUrl && 'ring-primary ring-2')}
                  onClick={() => {
                    setName(preset.name)
                    setBaseUrl(preset.baseUrl)
                  }}
                >
                  <ProviderLogo name={preset.name} baseUrl={preset.baseUrl} className='size-4' />
                  {preset.name}
                </Button>
              ))}
            </div>
          )}
          <div className='grid gap-2'>
            <Label htmlFor='ai-provider-name'>{t('name')}</Label>
            <Input id='ai-provider-name' value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='ai-provider-url'>{t('aiBaseUrl')}</Label>
            <Input
              id='ai-provider-url'
              dir='ltr'
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder='https://…/v1'
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='ai-provider-key'>{t('aiApiKey')}</Label>
            <Input
              id='ai-provider-key'
              type='password'
              dir='ltr'
              autoComplete='off'
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={provider ? t('aiKeyKeep', { hint: provider.keyHint }) : ''}
            />
          </div>
        </form>
        <DialogFooter>
          <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button type='submit' form='ai-provider' disabled={!canSave || save.isPending}>
            {save.isPending && <Spinner />}
            {t('save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
