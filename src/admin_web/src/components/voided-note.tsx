import { Undo2 } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { When } from '@/components/when'

/**
 * What stands beside anything that was voided: that it was, by whom, when
 * and why. The voided thing itself stays where it was, struck through.
 */
export function VoidedNote({
  by,
  at,
  reason,
  className,
}: {
  by?: string | null
  at?: Date | string | null
  reason?: string | null
  className?: string
}) {
  const t = useT()
  return (
    <div
      className={cn(
        'bg-destructive/10 text-destructive flex items-start gap-2 rounded-lg px-3 py-2 text-sm',
        className
      )}
    >
      <Undo2 className='mt-0.5 size-4 shrink-0' />
      <div className='min-w-0'>
        <p className='font-medium'>
          {by ? t('voidedByName', { name: by }) : t('voidedLabel')}
          {at && (
            <>
              {' · '}
              <When value={at} mode='dateTime' />
            </>
          )}
        </p>
        {reason && <p className='break-words'>{reason}</p>}
      </div>
    </div>
  )
}
