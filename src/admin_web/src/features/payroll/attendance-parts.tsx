import { useState } from 'react'
import { Check, Minus, Umbrella, X } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ATTENDANCE } from './format'

/**
 * The hours worked past the shift on one day. Saved as typed; zero clears
 * them.
 */
export function OvertimePopover({
  hours,
  onSave,
  children,
}: {
  hours: number
  onSave: (hours: number) => void
  children: React.ReactNode
}) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(String(hours))

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const next = parseFloat(value)
    if (Number.isFinite(next) && next >= 0 && next <= 16) {
      onSave(next)
      setOpen(false)
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setValue(String(hours))
        setOpen(next)
      }}
    >
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className='w-48 p-3' align='center'>
        <form onSubmit={save} className='flex flex-col gap-2'>
          <Label htmlFor='overtime-hours'>{t('overtimeHours')}</Label>
          <div className='flex items-center gap-2'>
            <Input
              id='overtime-hours'
              type='number'
              min='0'
              max='16'
              step='0.5'
              inputMode='decimal'
              className='h-8'
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoFocus
            />
            <span className='text-muted-foreground text-sm'>{t('hoursAbbr')}</span>
          </div>
          <div className='flex justify-end gap-1'>
            {hours > 0 && (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='h-7 px-2'
                onClick={() => {
                  onSave(0)
                  setOpen(false)
                }}
              >
                {t('clear')}
              </Button>
            )}
            <Button type='submit' size='sm' className='h-7 px-2'>
              {t('save')}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}

export function DayCell({
  status,
  hours = 0,
  disabled,
  today,
  onClick,
  ...rest
}: {
  status: number | null
  hours?: number
  disabled: boolean
  today: boolean
  onClick?: () => void
} & Omit<React.ComponentProps<'button'>, 'onClick'>) {
  const t = useT()
  const label =
    status === ATTENDANCE.present
      ? t('present')
      : status === ATTENDANCE.halfDay
        ? t('halfDay')
        : status === ATTENDANCE.dayOff
          ? t('dayOff')
          : status === ATTENDANCE.absent
            ? t('absent')
            : t('unmarked')
  return (
    <button
      type='button'
      {...rest}
      disabled={disabled}
      aria-label={hours > 0 ? `${label} +${hours}${t('hoursAbbr')}` : label}
      title={hours > 0 ? `${label} +${hours}${t('hoursAbbr')}` : label}
      onClick={onClick}
      className={cn(
        'relative mx-auto flex size-8 items-center justify-center rounded-md border transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-30',
        status === null && 'hover:bg-accent border-dashed',
        status === ATTENDANCE.present && 'bg-success/15 border-success/40 text-success',
        status === ATTENDANCE.halfDay && 'bg-warning/15 border-warning/40 text-warning',
        status === ATTENDANCE.dayOff && 'bg-primary/10 border-primary/40 text-primary',
        status === ATTENDANCE.absent && 'bg-destructive/10 border-destructive/40 text-destructive',
        today && status === null && 'border-primary/50'
      )}
    >
      {status === ATTENDANCE.present && <Check className='h-4 w-4' />}
      {status === ATTENDANCE.halfDay && <Minus className='h-4 w-4' />}
      {status === ATTENDANCE.dayOff && <Umbrella className='h-4 w-4' />}
      {status === ATTENDANCE.absent && <X className='h-4 w-4' />}
      {hours > 0 && (
        <span className='bg-primary text-primary-foreground absolute -end-1 -top-1 rounded-full px-1 text-[9px] leading-3 font-semibold tabular-nums'>
          +{hours}
        </span>
      )}
    </button>
  )
}
