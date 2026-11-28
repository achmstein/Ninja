import { Check, UserRound } from 'lucide-react'
import type { RiderView } from '@ninja/api/ordering/types.gen'
import { useT } from '@/lib/i18n'
import { toNumber } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

export function Confirm({
  text,
  destructive,
  busy,
  onConfirm,
  onCancel,
}: {
  text?: string
  destructive?: boolean
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const t = useT()
  return (
    <div className='flex flex-col gap-2' role='group'>
      {text && <p className='type-detail font-medium'>{text}</p>}
      <div className='grid grid-cols-2 gap-2'>
        <Button variant='outline' className='h-11' disabled={busy} onClick={onCancel}>
          {t('goBack')}
        </Button>
        <Button
          variant={destructive ? 'destructive' : 'default'}
          className='h-11'
          disabled={busy}
          onClick={onConfirm}
          autoFocus
        >
          {t('confirmAction')}
        </Button>
      </div>
    </div>
  )
}

export function RiderRow({
  rider,
  current,
  disabled,
  onPick,
}: {
  rider: RiderView & { userId: string }
  current: boolean
  disabled: boolean
  onPick: () => void
}) {
  const t = useT()
  const out = toNumber(rider.out)
  const status = !rider.signedIn
    ? t('riderNotSignedIn')
    : rider.onDuty
      ? out > 0
        ? t('riderOut', { count: out })
        : t('riderFree')
      : t('riderOffDuty')
  return (
    <button
      type='button'
      disabled={disabled || current}
      onClick={onPick}
      aria-pressed={current}
      className={cn(
        'flex h-14 items-center gap-3 rounded-lg border px-3 text-start transition-colors',
        current ? 'border-primary bg-primary/5' : 'hover:bg-muted'
      )}
    >
      <span className='relative'>
        <UserRound className='size-5' aria-hidden />
        <span
          aria-hidden
          className={cn(
            'ring-background absolute -end-0.5 -bottom-0.5 size-2.5 rounded-full ring-2',
            rider.onDuty ? 'bg-emerald-500' : 'bg-muted-foreground'
          )}
        />
      </span>
      <span className='min-w-0 flex-1'>
        <span className='block truncate font-medium'>{rider.name}</span>
        {/* Off duty or not signed in is said in words, not only by a dot or a fade */}
        <span
          className={cn(
            'type-caption block',
            rider.onDuty ? 'text-muted-foreground' : 'text-amber-700 dark:text-amber-400'
          )}
        >
          {status}
        </span>
      </span>
      {current && <Check className='text-primary size-5' aria-hidden />}
    </button>
  )
}
