import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { usePhoneRule } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { formatPhone, isValidPhone } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { pillAction } from '@/components/ui/ninja-sheet'

/**
 * The number asked for, and the button that sends its code. In a sheet of its own it stands as a
 * column; `inline` (the foot of the order's sheet, where the ways in just stood) it is one line, a back
 * arrow at its start to the other ways in, and nothing opens over the order.
 */
export function PhoneAsk({
  onPhone,
  inline = false,
  onBack,
}: {
  onPhone: (phone: string) => void
  inline?: boolean
  onBack?: () => void
}) {
  const t = useT()
  const { country, placeholder } = usePhoneRule()
  const [phone, setPhone] = useState(() => formatPhone('', country))
  const [leaving, setLeaving] = useState(false)
  const phoneOk = isValidPhone(phone, country)
  return (
    <form
      className={cn('flex gap-2', inline ? 'items-center' : 'flex-col gap-3')}
      onSubmit={(e) => {
        e.preventDefault()
        if (!phoneOk || leaving) return
        setLeaving(true)
        onPhone(phone)
      }}
    >
      {inline && onBack && (
        <button
          type='button'
          onClick={onBack}
          aria-label={t('back')}
          className='bg-muted grid size-11 shrink-0 place-items-center rounded-full transition-transform active:scale-95'
        >
          <ArrowLeft className='size-4 rtl:rotate-180' />
        </button>
      )}
      <Input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder={placeholder || t('phoneNumber')}
        aria-label={t('phoneNumber')}
        type='tel'
        inputMode='tel'
        autoComplete='tel'
        // Asked for by a tap on "my phone number": the keyboard is what they came for
        autoFocus={inline}
        // The digits read left to right, but the field sits with the others: on the right in Arabic
        dir='ltr'
        className={cn('rtl:text-right', inline && 'h-11 min-w-0 flex-1 rounded-full px-4')}
      />
      <button
        type='submit'
        className={cn(pillAction, inline ? 'h-11 w-auto shrink-0 px-5' : 'h-14')}
        disabled={!phoneOk || leaving}
      >
        {t('phoneGateSend')}
      </button>
    </form>
  )
}
