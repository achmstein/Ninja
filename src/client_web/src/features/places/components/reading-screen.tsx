import { motion, useReducedMotion } from 'motion/react'
import { springSoft } from '@/lib/motion'
import { BrandWordmark } from '@/components/brand/brand-mark'
import type { PlaceLinkPage } from '../use-place-link'

/** The business's wordmark, breathing while the place loads: the café's own, not a spinner; still under reduced motion */
export function ReadingScreen({ label }: PlaceLinkPage) {
  const reduced = useReducedMotion()
  return (
    <div role='status' aria-label={label} className='flex h-[70svh] items-center justify-center px-8'>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={reduced ? { opacity: 1, scale: 1 } : { opacity: [0.55, 1, 0.55], scale: 1 }}
        transition={
          reduced ? springSoft : { opacity: { duration: 1.8, ease: 'easeInOut', repeat: Infinity }, scale: springSoft }
        }
        className='flex max-w-full flex-col items-center gap-3 [--wordmark-h:3rem]'
      >
        <BrandWordmark markClassName='size-16 text-2xl rounded-2xl' textClassName='text-xl' />
      </motion.div>
    </div>
  )
}
