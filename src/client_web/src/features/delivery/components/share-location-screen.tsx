import { Link2Off, Loader2, MapPin } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useT } from '@/lib/i18n'
import { blurSwap } from '@/lib/motion'
import { Button } from '@/components/ui/button'
import { DrawnCheck } from '@/components/motion/morph-button'
import { NinjaPage, Rise, RiseItem } from '@/components/ninja/page/page'
import { Empty, Slab } from '@/components/ninja/page/parts'
import type { ShareLocationPage } from '../use-share-location-page'

/** Ninja's page for sharing where the caller is: one slab, one button, the check when it is in */
export function ShareLocationScreen({ name, status, busy, problem, start }: ShareLocationPage) {
  const t = useT()
  const reduced = useReducedMotion()
  const title = t('shareLocationTitle')

  if (status === 'loading')
    return (
      <NinjaPage title={title}>
        <div className='flex justify-center py-16'>
          <Loader2 className='text-muted-foreground size-6 animate-spin' aria-hidden />
        </div>
      </NinjaPage>
    )

  if (status === 'expired')
    return (
      <NinjaPage title={title}>
        <Empty icon={Link2Off} title={t('shareLocationExpired', { name })} />
      </NinjaPage>
    )

  const done = status === 'done'
  const swap = blurSwap(reduced)

  return (
    <NinjaPage title={title}>
      <Rise className='flex flex-col gap-4'>
        <RiseItem>
          <Slab className='flex flex-col items-center gap-4 px-6 py-8 text-center'>
            <AnimatePresence mode='popLayout' initial={false}>
              {done ? (
                <motion.div key='done' className='flex flex-col items-center gap-3' {...swap}>
                  <span className='bg-primary text-primary-foreground flex size-16 items-center justify-center rounded-full'>
                    <DrawnCheck reduced={!!reduced} className='size-8' />
                  </span>
                  <p className='text-title font-bold'>{t('shareLocationDone')}</p>
                  <p className='text-muted-foreground text-note'>{t('shareLocationDoneHint', { name })}</p>
                </motion.div>
              ) : (
                <motion.div key='ask' className='flex flex-col items-center gap-3' {...swap}>
                  <span className='bg-primary/10 text-primary flex size-16 items-center justify-center rounded-full'>
                    <MapPin className='size-8' aria-hidden />
                  </span>
                  <p className='text-title font-bold'>{t('shareLocationAsk', { name })}</p>
                  <p className='text-muted-foreground text-note'>{t('shareLocationWhy')}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {!done && (
              <Button
                size='lg'
                className='mt-2 h-14 w-full max-w-sm rounded-full text-base font-bold'
                onClick={start}
                disabled={busy}
              >
                {busy ? (
                  <Loader2 className='size-5 animate-spin' aria-hidden />
                ) : (
                  <MapPin className='size-5' aria-hidden />
                )}
                {busy ? t('shareLocationFinding') : t('shareLocationButton')}
              </Button>
            )}

            {problem && (
              <p className='text-destructive text-note' role='alert'>
                {problem === 'denied'
                  ? t('shareLocationDenied')
                  : problem === 'unavailable'
                    ? t('shareLocationUnavailable')
                    : t('shareLocationFailed')}
              </p>
            )}
          </Slab>
        </RiseItem>
      </Rise>
    </NinjaPage>
  )
}
