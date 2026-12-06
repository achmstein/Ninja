import { useState } from 'react'
import { CreditCard, Smartphone, Wallet, type LucideIcon } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { type PayOptionsView } from '@ninja/api/sales'
import { useT } from '@/lib/i18n'
import { springSoft } from '@/lib/motion'
import { methodsOf, rememberMethod, type PayMethod } from '../pay-methods'

const ICONS: Record<PayMethod, LucideIcon> = { card: CreditCard, wallet: Wallet, applepay: Smartphone }
const LABELS = {
  card: ['payMethodCard', 'payMethodCardNote'],
  wallet: ['payMethodWallet', 'payMethodWalletNote'],
  applepay: ['payMethodApplePay', 'payMethodApplePayNote'],
} as const

/**
 * How to pay, as a row that says it and can be changed ("Change" opens the other ways under it): the
 * checkout then opens on that way alone. Only where the business takes more than one; with one, the
 * provider's page is the only way and there is nothing to choose.
 */
export function MethodRow({
  options,
  method,
  onChange,
}: {
  options: PayOptionsView
  method: PayMethod
  onChange: (method: PayMethod) => void
}) {
  const t = useT()
  const reduced = useReducedMotion()
  const [choosing, setChoosing] = useState(false)
  const ways = methodsOf(options)
  if (ways.length < 2) return null
  const Icon = ICONS[method]
  const [label, note] = LABELS[method]
  return (
    <div className='bg-muted/60 overflow-hidden rounded-2xl'>
      <button
        type='button'
        onClick={() => setChoosing((c) => !c)}
        aria-expanded={choosing}
        className='flex w-full items-center gap-3 px-4 py-3 text-start'
      >
        <Icon className='size-5 shrink-0' />
        <span className='flex min-w-0 flex-1 flex-col'>
          <span className='text-note font-bold'>{t(label)}</span>
          <span className='text-muted-foreground text-caption truncate'>{t(note)}</span>
        </span>
        <span className='text-caption text-muted-foreground font-semibold'>
          {t(choosing ? 'payMethodDone' : 'payMethodChange')}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {choosing && (
          <motion.div
            initial={reduced ? { opacity: 0 } : { height: 0 }}
            animate={reduced ? { opacity: 1 } : { height: 'auto' }}
            exit={reduced ? { opacity: 0 } : { height: 0 }}
            transition={springSoft}
            className='overflow-hidden'
          >
            {ways
              .filter((way) => way !== method)
              .map((way) => {
                const Way = ICONS[way]
                return (
                  <button
                    key={way}
                    type='button'
                    onClick={() => {
                      rememberMethod(way)
                      onChange(way)
                      setChoosing(false)
                    }}
                    className='border-border flex w-full items-center gap-3 border-t px-4 py-3 text-start'
                  >
                    <Way className='size-5 shrink-0 opacity-70' />
                    <span className='text-note flex-1 font-semibold'>{t(LABELS[way][0])}</span>
                  </button>
                )
              })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
