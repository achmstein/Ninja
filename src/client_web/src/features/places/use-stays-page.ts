import { useSelectedBranch } from '@/lib/branch'
import { businessDayDate } from '@/lib/business-day'
import { useLanguage, useT } from '@/lib/i18n'
import { useMyStays } from './stays'
import { staysByDay } from './stays-by-day'

/**
 * The customer's time at the business's rooms and stations, as any theme draws it: all of it in
 * runs by business day, newest first, each under its day's name (Today, Yesterday, a date).
 */
export function useStaysPage() {
  const t = useT()
  const language = useLanguage((s) => s.language)
  const branch = useSelectedBranch()
  const { data: stays = [], isLoading } = useMyStays()

  const dayOf = (moment: Date): Date => businessDayDate(moment, branch)
  const today = dayOf(new Date())
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const nameOf = (day: Date | null): string => {
    if (!day) return ''
    if (day.getTime() === today.getTime()) return t('today')
    if (day.getTime() === yesterday.getTime()) return t('yesterday')
    return day.toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    })
  }

  const days = staysByDay(stays, dayOf).map((run) => ({ label: nameOf(run.day), stays: run.stays }))
  return { isLoading, days }
}

export type StaysPage = ReturnType<typeof useStaysPage>
