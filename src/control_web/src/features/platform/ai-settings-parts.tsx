import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, ChevronsUpDown, Zap } from 'lucide-react'
import type { AiProviderDto, AiRoleDto, AiSettingsDto, AiTestResult } from '@ninja/api/control'
import { useT } from '@/lib/i18n'
import { problemDetail } from '@/lib/problem'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ProviderLogo } from '@/components/provider-logo'
import { NONE, ROLES } from './ai-settings'
import { saveAiRolesMutation, testAiRoleMutation } from './api/mutations'
import { getAiSettingsQueryKey, getAiUsageOptions, listAiProviderModelsOptions } from './api/queries'

/**
 * Each role pointed at a provider's model, saved as it is picked, like a switch: the next call of every
 * business follows. A role left on "Same as main" is answered by main.
 */
export function RolesCard({ settings }: { settings: AiSettingsDto }) {
  const t = useT()
  const queryClient = useQueryClient()
  const save = useMutation({
    ...saveAiRolesMutation(),
    onSuccess: (saved) => {
      queryClient.setQueryData(getAiSettingsQueryKey(), saved)
      toast.success(t('aiRolesSaved'))
    },
    onError: (e) => toast.error(problemDetail(e) || t('somethingWentWrong')),
  })
  const roleOf = (role: string): AiRoleDto =>
    settings.roles.find((r) => r.role === role) ?? { role, providerId: null, model: null }
  const put = (next: AiRoleDto) =>
    save.mutate({ body: { roles: settings.roles.map((r) => (r.role === next.role ? next : r)) } })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('aiRoles')}</CardTitle>
        <CardDescription>{t('aiRolesHint')}</CardDescription>
      </CardHeader>
      <CardContent className='space-y-5'>
        {ROLES.map(({ role, label, hint }) => (
          <RoleRow
            key={role}
            label={t(label)}
            hint={t(hint)}
            value={roleOf(role)}
            providers={settings.providers}
            canBeEmpty={role !== 'main'}
            busy={save.isPending}
            onChange={put}
          />
        ))}
      </CardContent>
    </Card>
  )
}

function RoleRow({
  label,
  hint,
  value,
  providers,
  canBeEmpty,
  busy,
  onChange,
}: {
  label: string
  hint: string
  value: AiRoleDto
  providers: AiProviderDto[]
  canBeEmpty: boolean
  busy: boolean
  onChange: (role: AiRoleDto) => void
}) {
  const t = useT()
  // The provider picked but no model yet: held here until a model is picked, then saved together
  const [pickedProvider, setPickedProvider] = useState<number | null>(null)
  const providerId = pickedProvider ?? (value.providerId === null ? null : Number(value.providerId))
  const test = useMutation(testAiRoleMutation())

  return (
    <div className='grid gap-2 sm:grid-cols-[10rem_1fr] sm:items-start'>
      <div>
        <div className='text-sm font-medium'>{label}</div>
        <div className='text-muted-foreground text-xs'>{hint}</div>
      </div>
      <div className='space-y-2'>
        <div className='flex flex-wrap items-center gap-2'>
          <Select
            value={providerId === null ? NONE : String(providerId)}
            disabled={busy}
            onValueChange={(v) => {
              if (v === NONE) {
                setPickedProvider(null)
                onChange({ role: value.role, providerId: null, model: null })
              } else {
                setPickedProvider(Number(v))
              }
            }}
          >
            <SelectTrigger className='w-44'>
              <SelectValue placeholder={t('aiPickProvider')} />
            </SelectTrigger>
            <SelectContent>
              {canBeEmpty && <SelectItem value={NONE}>{t('aiSameAsMain')}</SelectItem>}
              {providers.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  <ProviderLogo name={p.name} baseUrl={p.baseUrl} className='size-4' />
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {providerId !== null && (
            <ModelPicker
              providerId={providerId}
              // A model belongs to the provider it was picked under
              value={pickedProvider === null || pickedProvider === Number(value.providerId) ? value.model : null}
              disabled={busy}
              onPick={(model) => {
                setPickedProvider(null)
                onChange({ role: value.role, providerId, model })
              }}
            />
          )}
          <Button
            variant='outline'
            size='sm'
            disabled={test.isPending || (value.providerId === null && value.role === 'main')}
            onClick={() => test.mutate({ body: { role: value.role } })}
          >
            {test.isPending ? <Spinner /> : <Zap />}
            {t('aiTest')}
          </Button>
        </div>
        {test.data && <TestLine result={test.data} />}
      </div>
    </div>
  )
}

/** The provider's models to pick from, searchable; a name not in its list can be typed and used as it is. */
function ModelPicker({
  providerId,
  value,
  disabled,
  onPick,
}: {
  providerId: number
  value: string | null
  disabled: boolean
  onPick: (model: string) => void
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const models = useQuery({
    ...listAiProviderModelsOptions({ path: { id: providerId } }),
    enabled: open,
    staleTime: 5 * 60_000,
  })
  const typed = search.trim()

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant='outline' role='combobox' disabled={disabled} className='w-72 justify-between font-normal'>
          <span className={cn('truncate', !value && 'text-muted-foreground')} dir='ltr'>
            {value ?? t('aiPickModel')}
          </span>
          <ChevronsUpDown className='opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-80 p-0' align='start'>
        <Command>
          <CommandInput placeholder={t('aiSearchModels')} value={search} onValueChange={setSearch} />
          <CommandList>
            {models.isLoading && (
              <div className='flex justify-center p-4'>
                <Spinner />
              </div>
            )}
            {models.isError && (
              <p className='text-destructive p-3 text-xs'>{problemDetail(models.error) || t('aiModelsFailed')}</p>
            )}
            <CommandEmpty>{t('aiNoModelMatch')}</CommandEmpty>
            {typed && !models.data?.includes(typed) && (
              <CommandGroup>
                <CommandItem
                  value={`use:${typed}`}
                  onSelect={() => {
                    onPick(typed)
                    setOpen(false)
                  }}
                >
                  {t('aiUseModel', { model: typed })}
                </CommandItem>
              </CommandGroup>
            )}
            <CommandGroup>
              {(models.data ?? []).map((model) => (
                <CommandItem
                  key={model}
                  value={model}
                  onSelect={() => {
                    onPick(model)
                    setOpen(false)
                  }}
                >
                  <Check className={cn('size-4', model === value ? 'opacity-100' : 'opacity-0')} />
                  <span dir='ltr'>{model}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

function TestLine({ result }: { result: AiTestResult }) {
  const t = useT()
  return (
    <p className={cn('text-xs', result.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive')}>
      {result.ok
        ? t('aiTestOk', {
            provider: result.provider ?? '',
            model: result.model ?? '',
            ms: String(result.milliseconds),
            reply: result.reply ?? '',
          })
        : t('aiTestFailed', { error: result.error ?? '' })}
    </p>
  )
}

/** Calls and tokens over the last 30 days, by business, role and model: what the AI costs and who spends it. */
export function UsageCard() {
  const t = useT()
  const usage = useQuery(getAiUsageOptions({ query: { days: 30 } }))
  const number = (v: number | string) => Number(v).toLocaleString('en-US')
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('aiUsage')}</CardTitle>
        <CardDescription>{t('aiUsageHint')}</CardDescription>
      </CardHeader>
      <CardContent>
        {!usage.data ? (
          <Skeleton className='h-24 w-full' />
        ) : usage.data.length === 0 ? (
          <p className='text-muted-foreground text-sm'>{t('aiNoUsage')}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('aiUsageBusiness')}</TableHead>
                <TableHead>{t('aiUsageRole')}</TableHead>
                <TableHead>{t('aiUsageModel')}</TableHead>
                <TableHead className='text-end'>{t('aiUsageCalls')}</TableHead>
                <TableHead className='text-end'>{t('aiUsageFailures')}</TableHead>
                <TableHead className='text-end'>{t('aiUsageTokens')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usage.data.map((row) => (
                <TableRow key={`${row.slug}-${row.role}-${row.model}`}>
                  <TableCell className='font-medium'>
                    {row.slug === 'platform' ? t('aiUsagePlatform') : row.slug}
                  </TableCell>
                  <TableCell>{row.role}</TableCell>
                  <TableCell dir='ltr'>{row.model}</TableCell>
                  <TableCell className='text-end tabular-nums'>{number(row.requests)}</TableCell>
                  <TableCell className={cn('text-end tabular-nums', Number(row.failures) > 0 && 'text-destructive')}>
                    {number(row.failures)}
                  </TableCell>
                  <TableCell className='text-end tabular-nums'>
                    {number(Number(row.promptTokens) + Number(row.completionTokens))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
