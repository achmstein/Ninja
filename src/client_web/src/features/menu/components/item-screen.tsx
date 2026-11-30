import { Coffee } from 'lucide-react'
import { MotionConfig } from 'motion/react'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { NinjaPage } from '@/components/ninja/page/page'
import { Empty } from '@/components/ninja/page/parts'
import type { ItemPage } from '../use-item-page'
import { Tune } from './tune'

/**
 * Ninja's item page: the menu's own card opened in place, filling the screen as it does over the
 * menu, with its options under the photo and the price rolling on the one button.
 */
export function ItemScreen({ item, isLoading, canOrder, add, close }: ItemPage) {
  const t = useT()

  if (!isLoading && !item) {
    return (
      <NinjaPage title={t('menu')} back='/'>
        <Empty icon={Coffee} title={t('itemNotFound')}>
          <Button className='rounded-full px-8' onClick={close}>
            {t('browseMenu')}
          </Button>
        </Empty>
      </NinjaPage>
    )
  }

  return (
    <MotionConfig reducedMotion='user'>
      {/* Over everything, the dock included, as the card is over the menu */}
      <div className='bg-background fixed inset-0 z-50'>
        <div className='relative mx-auto h-full max-w-lg overflow-hidden'>
          {item ? (
            <Tune item={item} canOrder={canOrder} onClose={close} onAdd={add} />
          ) : (
            <div className='flex flex-col gap-5'>
              <Skeleton className='h-[34svh] max-h-80 w-full rounded-none' />
              <div className='flex flex-col gap-3 px-5'>
                <Skeleton className='h-8 w-2/3' />
                <Skeleton className='h-4 w-full' />
                <Skeleton className='h-12 w-full rounded-2xl' />
              </div>
            </div>
          )}
        </div>
      </div>
    </MotionConfig>
  )
}
