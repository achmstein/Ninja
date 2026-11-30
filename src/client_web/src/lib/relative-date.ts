import { useState } from 'react'
import { useLanguage, useT } from '@/lib/i18n'

/**
 * A moment as the app words it in a ledger: today, yesterday, so many days ago for the first week,
 * then the month and day. "Now" is taken once, when the page opens (pages here are not long-lived).
 */
export function useRelativeDate(): (iso: string) => string {
  const t = useT()
  const language = useLanguage((s) => s.language)
  const [nowMs] = useState(() => Date.now())
  return (iso: string) => {
    const date = new Date(iso)
    const days = Math.floor((nowMs - date.getTime()) / 86_400_000)
    if (days <= 0) return t('today')
    if (days === 1) return t('yesterday')
    if (days < 7) return t('daysAgo', { days })
    return date.toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', { month: 'short', day: 'numeric' })
  }
}
