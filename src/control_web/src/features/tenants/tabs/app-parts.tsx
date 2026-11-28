import { useEffect, useState, type ReactNode } from 'react'
import { CheckCircle2, Circle, Smartphone, XCircle } from 'lucide-react'
import type { AppCheck } from '@ninja/api/control'
import { apiClient } from '@/lib/api-client'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { CopyButton } from '@/components/copy-button'
import { CHECK_LABELS } from './app'

/** A saved icon, fetched with the bearer token like the app config download, and a picker for a new one */
export function IconPick({
  slug,
  which,
  label,
  set,
  busy,
  onPick,
}: {
  slug: string
  which: 'icon' | 'foreground'
  label: string
  set: boolean
  busy: boolean
  onPick: (f: File) => void
}) {
  const [url, setUrl] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!set) return
    let revoke: string | null = null
    apiClient
      .get<Blob>(`/api/control/tenants/${encodeURIComponent(slug)}/app/icons/${which}`, { responseType: 'blob' })
      .then((res) => {
        revoke = URL.createObjectURL(res.data)
        setUrl(revoke)
      })
      .catch(() => setUrl(null))
    return () => {
      if (revoke) URL.revokeObjectURL(revoke)
    }
  }, [slug, which, set, version])

  return (
    <label className='flex cursor-pointer flex-col items-center gap-1.5'>
      <span
        className={cn(
          'bg-muted flex size-20 items-center justify-center overflow-hidden rounded-2xl border',
          busy && 'opacity-50'
        )}
      >
        {set && url ? (
          <img src={url} alt='' className='size-full object-cover' />
        ) : (
          <Smartphone className='text-muted-foreground size-6' />
        )}
      </span>
      <span className='text-muted-foreground text-xs'>{label}</span>
      <input
        type='file'
        accept='image/png'
        className='sr-only'
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) {
            onPick(f)
            setVersion((v) => v + 1)
          }
          e.target.value = ''
        }}
      />
    </label>
  )
}

export function Item({
  title,
  set,
  hint,
  mono,
  children,
}: {
  title: string
  set: boolean
  hint: string
  mono?: boolean
  children: ReactNode
}) {
  return (
    <Card className='gap-4'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-sm'>
          {set ? (
            <CheckCircle2 className='size-4 text-emerald-600' />
          ) : (
            <Circle className='text-muted-foreground size-4' />
          )}
          {title}
        </CardTitle>
        <CardDescription className={cn('break-words', mono && 'font-mono text-xs')} dir={mono ? 'ltr' : undefined}>
          {hint}
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-3'>{children}</CardContent>
    </Card>
  )
}

export function CheckLine({ check }: { check: AppCheck }) {
  const t = useT()
  const label = CHECK_LABELS[check.item]
  return (
    <div className='flex items-start gap-2 text-sm'>
      {check.ok ? (
        <CheckCircle2 className='mt-0.5 size-4 shrink-0 text-emerald-600' />
      ) : (
        <XCircle className='text-destructive mt-0.5 size-4 shrink-0' />
      )}
      <span className='font-medium'>{label ? t(label) : check.item}</span>
      <span className='text-muted-foreground min-w-0 break-words'>{check.detail}</span>
    </div>
  )
}

export function Fingerprint({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex items-center gap-2 text-xs'>
      <span className='text-muted-foreground w-14 shrink-0'>{label}</span>
      <span className='min-w-0 truncate font-mono' dir='ltr'>
        {value}
      </span>
      <CopyButton value={value} />
    </div>
  )
}

export function Field({
  id,
  label,
  value,
  onChange,
  secret,
  placeholder,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  secret?: boolean
  placeholder?: string
}) {
  return (
    <div className='space-y-1'>
      <Label htmlFor={id} className='text-xs'>
        {label}
      </Label>
      <Input
        id={id}
        dir='ltr'
        type={secret ? 'password' : 'text'}
        autoComplete='off'
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

export function FilePick({
  id,
  accept,
  label,
  busy,
  onPick,
}: {
  id: string
  accept: string
  label: string
  busy: boolean
  onPick: (f: File) => void
}) {
  return (
    <div className='space-y-1'>
      <Label htmlFor={id} className='text-xs'>
        {label}
      </Label>
      <div className='flex items-center gap-2'>
        <Input
          id={id}
          type='file'
          accept={accept}
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onPick(f)
            e.target.value = ''
          }}
        />
        {busy && <Spinner />}
      </div>
    </div>
  )
}
