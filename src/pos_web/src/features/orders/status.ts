import type { Urgency } from '@ninja/web-core/urgency'
import type { useT } from '@/lib/i18n'

type Translate = ReturnType<typeof useT>

export function relativeTime(value: string | undefined, nowMs: number, t: Translate, locale: string): string {
  if (!value) return ''
  const minutes = Math.round((nowMs - new Date(value).getTime()) / 60_000)
  if (minutes < 1) return t('justNow')
  if (minutes < 60) return t('minutesAgo', { minutes })
  const hours = Math.round(minutes / 60)
  return hours < 24 ? t('hoursAgo', { hours }) : new Date(value).toLocaleDateString(locale)
}

// How late a waiting order is: the same tiers as the admin board (web-core's urgency)
export { orderUrgency } from '@ninja/web-core/urgency'

/** Colouring for an order's age text — the one place colour means something on the floor. */
export function urgencyTextClass(urgency: Urgency): string {
  return urgency === 'delayed'
    ? 'text-destructive font-medium'
    : urgency === 'warning'
      ? 'font-medium text-amber-600 dark:text-amber-500'
      : 'text-muted-foreground'
}
