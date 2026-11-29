import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'

/**
 * What a page shows when it broke while drawing or loading: one line and a way to try again, in
 * place of that page alone (the router gives every route this boundary), so the dock, the bar and
 * the other pages stay. Trying again reads the page's data afresh.
 */
export function RouteError({ reset }: ErrorComponentProps) {
  const t = useT()
  const router = useRouter()
  const queries = useQueryErrorResetBoundary()
  return (
    <div role='alert' className='flex min-h-[60svh] flex-col items-center justify-center gap-4 p-6 text-center'>
      <p className='text-lg font-semibold'>{t('toastError')}</p>
      <Button
        onClick={() => {
          queries.reset()
          reset()
          void router.invalidate()
        }}
      >
        {t('tryAgain')}
      </Button>
    </div>
  )
}
