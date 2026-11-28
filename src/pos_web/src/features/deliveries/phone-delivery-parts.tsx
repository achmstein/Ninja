import { type ReactNode } from 'react'
import { AlertTriangle, Check, MapPin, Send, UserRound } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'
import { type Step } from './phone-delivery-form'

/**
 * Where in the three steps the call is, seen at a glance: "Step 1 of 3", then
 * a bar per step with its icon and name, the current one glowing, the ones
 * behind ticked with what was said there (the caller, the street) and a tap
 * away to change it.
 */
export function Stepper({
  step,
  done,
  onGo,
}: {
  step: Step
  /** What each step behind holds, said under its name */
  done: Partial<Record<Step, string>>
  onGo: (step: Step) => void
}) {
  const t = useT()
  const steps: { key: Step; label: string }[] = [
    { key: 'who', label: t('deliveryStepWho') },
    { key: 'where', label: t('deliveryStepWhere') },
    { key: 'check', label: t('deliveryStepCheck') },
  ]
  const at = steps.findIndex((s) => s.key === step)
  const icons = { who: UserRound, where: MapPin, check: Send } as const
  return (
    <nav aria-label={t('deliveryStepOf', { at: at + 1, count: steps.length })} className='flex flex-col gap-2'>
      {/* Said in words first, so a glance knows there is more to come */}
      <span className='text-muted-foreground type-label'>
        {t('deliveryStepOf', { at: at + 1, count: steps.length })}
      </span>
      <ol className='grid grid-cols-3 gap-2'>
        {steps.map((s, i) => {
          const past = i < at
          const now = i === at
          const Icon = past ? Check : icons[s.key]
          const body = (
            <>
              {/* The step's bar: filled behind and now, the current one with a soft glow */}
              <span
                aria-hidden
                className={cn(
                  'h-1.5 w-full rounded-full transition-colors duration-300',
                  past || now ? 'bg-primary' : 'bg-muted'
                )}
              />
              <span className='flex w-full min-w-0 items-center gap-1.5'>
                <Icon
                  className={cn('size-4 shrink-0', past || now ? 'text-primary' : 'text-muted-foreground/60')}
                  strokeWidth={past ? 3 : 2}
                  aria-hidden
                />
                <span
                  className={cn(
                    'type-detail truncate',
                    now
                      ? 'text-foreground font-semibold'
                      : past
                        ? 'text-foreground font-medium'
                        : 'text-muted-foreground'
                  )}
                >
                  {s.label}
                </span>
              </span>
              {past && done[s.key] ? (
                <bdi className='text-muted-foreground type-caption -mt-1 block w-full truncate ps-5.5 text-start'>
                  {done[s.key]}
                </bdi>
              ) : null}
            </>
          )
          return (
            <li key={s.key} className='min-w-0' aria-current={now ? 'step' : undefined}>
              {past ? (
                <button
                  type='button'
                  onClick={() => onGo(s.key)}
                  className='hover:bg-muted/60 -m-1 flex w-[calc(100%+0.5rem)] min-w-0 flex-col items-start gap-2 rounded-md p-1 text-start'
                >
                  {body}
                </button>
              ) : (
                <div className='flex min-w-0 flex-col items-start gap-2'>{body}</div>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function Chip({
  chosen,
  onClick,
  title,
  status,
  free,
}: {
  chosen: boolean
  onClick: () => void
  title: string
  status?: string
  free?: boolean
}) {
  return (
    <button
      type='button'
      role='radio'
      aria-checked={chosen}
      onClick={onClick}
      className={cn(
        'flex min-h-12 flex-col items-start justify-center rounded-lg border px-3 py-1.5 text-start',
        chosen ? 'border-primary bg-primary/5 ring-primary ring-1' : 'hover:bg-muted'
      )}
    >
      <span className='flex items-center gap-1.5 font-medium'>
        {free != null && (
          <span aria-hidden className={cn('size-2 rounded-full', free ? 'bg-emerald-500' : 'bg-muted-foreground')} />
        )}
        {title}
      </span>
      {status && <span className='text-muted-foreground type-caption'>{status}</span>}
    </button>
  )
}

/** A labelled field whose error is announced and tied to its input */
export function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: string | null
  children: (a: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode
}) {
  return (
    <div className='flex flex-col gap-1.5'>
      <Label htmlFor={id}>{label}</Label>
      {children({ id, ...(error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {}) })}
      {error && (
        <p id={`${id}-error`} className='text-destructive type-detail' role='alert'>
          {error}
        </p>
      )}
    </div>
  )
}

export function Warning({ children }: { children: ReactNode }) {
  return (
    <div className='type-detail flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2.5 py-1.5 text-amber-700 dark:text-amber-400'>
      <AlertTriangle className='size-4 shrink-0' aria-hidden />
      {children}
    </div>
  )
}
