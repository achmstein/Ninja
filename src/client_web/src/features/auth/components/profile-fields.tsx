import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from 'react-oidc-context'
import { usePhoneRule } from '@/lib/brand'
import { useT } from '@/lib/i18n'
import { formatPhone, isValidPhone, normalizePhone } from '@/lib/phone'
import { getMyProfile, hasWholeName, namePartsOf, updateProfile } from '@/lib/services/identity'
import { Input } from '@/components/ui/input'
import { ORDER_PROFILE } from '../order-profile'
import { usePhoneSignIn } from './phone-gate'

/**
 * What a signed-in account still lacks before an order can go (a phone; a name, from Apple), asked for
 * in the order itself, in the place its send button stands, not in a dialog over it. `knownPhone` is a
 * number just given for this order (the delivery address's): an account lacking only its phone takes
 * that one and is asked nothing. `save` writes what was typed and says whether the order may go.
 */
export function useProfileFields(knownPhone?: string | null) {
  const t = useT()
  const auth = useAuth()
  const { country, placeholder } = usePhoneRule()
  const phoneOffered = usePhoneSignIn()
  const profile = useQuery({
    queryKey: [...ORDER_PROFILE, auth.user?.profile.sub],
    queryFn: getMyProfile,
    enabled: auth.isAuthenticated,
    staleTime: 60_000,
    retry: false,
  })
  const [typedFirst, setFirst] = useState<string | null>(null)
  const [typedLast, setLast] = useState<string | null>(null)
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const data = profile.data
  const names = namePartsOf(data, auth.user?.profile?.name)
  const first = typedFirst ?? names[0]
  const last = typedLast ?? names[1]
  const onFile = data?.phoneNumber?.trim() ?? ''
  const given = knownPhone && isValidPhone(knownPhone, country) ? knownPhone : ''
  // Unread (still loading, or it failed): nothing is asked here, and sending asks as it always did
  const needName = data != null && !hasWholeName(data)
  // Where a code can be sent, a number is only theirs once a code showed it: asked for on a page of its
  // own (the order's sheet turns to it), not as a field here
  const mustProve = phoneOffered && data != null && data.phoneProved === false
  const needPhone = data != null && !mustProve && !isValidPhone(onFile, country) && !given

  const save = async (): Promise<boolean> => {
    if (!needName && !needPhone) return true
    if (needName && (!first.trim() || !last.trim())) {
      setError(t('fillAllFields'))
      return false
    }
    if (needPhone && !isValidPhone(phone, country)) {
      setError(t('invalidPhone'))
      return false
    }
    setError(null)
    setSaving(true)
    try {
      await updateProfile(first.trim(), last.trim(), normalizePhone(needPhone ? phone : given || onFile, country))
      await profile.refetch()
      return true
    } catch {
      setError(t('failedToUpdateProfile'))
      return false
    } finally {
      setSaving(false)
    }
  }

  const fields =
    needName || needPhone ? (
      <div className='flex flex-col gap-2'>
        <p className='text-note text-center font-semibold'>{t('completeToSend')}</p>
        {needName && (
          <div className='grid grid-cols-2 gap-2'>
            <Input
              value={first}
              onChange={(e) => setFirst(e.target.value)}
              placeholder={t('firstName')}
              aria-label={t('firstName')}
              autoComplete='given-name'
            />
            <Input
              value={last}
              onChange={(e) => setLast(e.target.value)}
              placeholder={t('lastName')}
              aria-label={t('lastName')}
              autoComplete='family-name'
            />
          </div>
        )}
        {needPhone && (
          <Input
            value={phone}
            onChange={(e) => setPhone(formatPhone(e.target.value, country))}
            placeholder={placeholder || t('phoneNumber')}
            aria-label={t('phoneNumber')}
            aria-invalid={error === t('invalidPhone') || undefined}
            type='tel'
            inputMode='tel'
            autoComplete='tel'
            // The digits read left to right, but the field sits with the others: on the right in Arabic
            dir='ltr'
            className='rtl:text-right'
          />
        )}
        {error && (
          <p role='alert' className='text-destructive text-caption px-1'>
            {error}
          </p>
        )}
      </div>
    ) : null

  // Read: what it says can be acted on (an order sent for them waits for this)
  return { fields, save, saving, mustProve, ready: data != null }
}
