import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { usePhoneRule } from '@/lib/brand'
import { useLanguage, useT, type TranslationKey } from '@/lib/i18n'
import { formatPhone, isValidPhone, normalizePhone } from '@/lib/phone'
import { type CodeAnswer } from '@/lib/phone-session'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { pillAction } from '@/components/ui/ninja-sheet'
import { provePhoneCode, sendPhoneCode } from '../phone-code'

const CODE_DIGITS = 6
/** Between two sendings to one number, as the sign-in holds it (keycloak-phone RESEND_WAIT), seconds */
const RESEND_WAIT = 60

/** The time now, ms: read in the answers' handlers, never while drawing */
const clock = () => Date.now()

/** What is said when the sign-in turns a number or a code down */
const SAID: Partial<Record<CodeAnswer, TranslationKey>> = {
  invalid: 'invalidPhone',
  tooSoon: 'phoneTooSoon',
  tooMany: 'phoneTooMany',
  unavailable: 'phoneUnavailable',
  wrong: 'phoneCodeWrong',
  gone: 'phoneCodeGone',
  failed: 'phoneFailed',
}

/**
 * Signing in by phone where the customer is: their name and number, then the six digits sent to the
 * number on WhatsApp (a name left out is asked for after, when the account is made now). Nothing opens and no page
 * is left; signed in, whatever stands round this (the order's foot) carries on by itself. `others`
 * are the other ways in, shown small under the number and gone once a code is on its way. A sign-in
 * that does not take a number on the page yet hands the number to `onElsewhere` (its own page).
 */
export function PhoneSteps({
  initialPhone,
  others,
  onElsewhere,
  autoFocus = false,
  prove = false,
  onDone,
}: {
  initialPhone?: string | null
  others?: ReactNode
  onElsewhere?: (phone: string) => void
  autoFocus?: boolean
  /** Already signed in (by Google or Apple): only the number is asked, and proved on their account */
  prove?: boolean
  /** Signed in, or the number (given) proved */
  onDone?: (phone: string) => void
}) {
  const t = useT()
  const language = useLanguage((s) => s.language)
  const { country, placeholder } = usePhoneRule()
  const [step, setStep] = useState<'number' | 'code' | 'name'>('number')
  const [phone, setPhone] = useState(() => formatPhone(initialPhone ?? '', country))
  const [code, setCode] = useState('')
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState<TranslationKey | null>(null)
  const [shake, setShake] = useState(0)
  const [sentAt, setSentAt] = useState(0)
  const number = normalizePhone(phone, country)
  const wait = useCountdown(sentAt, RESEND_WAIT)
  // The keyboard comes once the page has slid in, not through its slide
  const firstField = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!autoFocus) return
    const id = window.setTimeout(() => firstField.current?.focus(), 400)
    return () => window.clearTimeout(id)
  }, [autoFocus])

  const ask = async (fields: { code?: string; first_name?: string; last_name?: string } = {}) => {
    if (busy) return
    setBusy(true)
    setSaid(null)
    const answer = prove
      ? await provePhoneCode({ phone: number, code: fields.code }, language)
      : await sendPhoneCode({ phone: number, ...fields }, language)
    setBusy(false)
    switch (answer) {
      case 'ok':
        onDone?.(number)
        return
      case 'taken':
        setCode('')
        setSaid('phoneTaken')
        return
      case 'sent':
        setCode('')
        setSentAt(clock())
        setStep('code')
        return
      case 'tooSoon':
        // One is already on its way to this number: on to typing it
        if (step === 'number') setStep('code')
        setSaid('phoneTooSoon')
        return
      case 'nameNeeded':
        setStep('name')
        return
      case 'gone':
        setCode('')
        setSaid('phoneCodeGone')
        void (prove ? provePhoneCode({ phone: number }, language) : sendPhoneCode({ phone: number }, language)).then(
          (again) => again === 'sent' && setSentAt(clock())
        )
        return
      case 'wrong':
        setCode('')
        setShake((n) => n + 1)
        setSaid('phoneCodeWrong')
        return
      case 'failed':
        // A business whose sign-in does not take the number here yet: its own page does
        if (step === 'number' && onElsewhere) {
          onElsewhere(number)
          return
        }
        setSaid('phoneFailed')
        return
      default:
        setSaid(SAID[answer] ?? 'phoneFailed')
    }
  }

  const error = said && (
    <p role='alert' className='text-destructive text-caption text-center'>
      {t(said)}
    </p>
  )

  const typedName = first.trim() && last.trim() ? { first_name: first.trim(), last_name: last.trim() } : {}

  if (step === 'number')
    return (
      <div className='flex w-full flex-col gap-3'>
        <form
          className='flex flex-col gap-2.5'
          onSubmit={(e) => {
            e.preventDefault()
            if (isValidPhone(phone, country)) void ask()
            else setSaid('invalidPhone')
          }}
        >
          {/* The name with the number, as any delivery asks: an account made now takes it, one there already keeps its own */}
          {!prove && (
            <div className='grid grid-cols-2 gap-2.5'>
              <Input
                value={first}
                onChange={(e) => setFirst(e.target.value)}
                placeholder={t('firstName')}
                aria-label={t('firstName')}
                ref={firstField}
                autoComplete='given-name'
                className='h-13 rounded-2xl px-4'
              />
              <Input
                value={last}
                onChange={(e) => setLast(e.target.value)}
                placeholder={t('lastName')}
                aria-label={t('lastName')}
                autoComplete='family-name'
                className='h-13 rounded-2xl px-4'
              />
            </div>
          )}
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={placeholder || t('phoneNumber')}
            aria-label={t('phoneNumber')}
            type='tel'
            inputMode='tel'
            autoComplete='tel'
            // The digits read left to right, but the field sits with the others: on the right in Arabic
            ref={prove ? firstField : undefined}
            dir='ltr'
            className='h-13 rounded-2xl px-4 rtl:text-right'
          />
          {error ?? <p className='text-muted-foreground text-caption text-center'>{t('phoneGateHint')}</p>}
          <button type='submit' className={cn(pillAction, 'h-14 w-full')} disabled={busy}>
            {busy ? <Loader2 className='size-4 animate-spin' /> : t('phoneGateSend')}
          </button>
        </form>
        {others}
      </div>
    )

  if (step === 'code')
    return (
      <div className='flex w-full flex-col items-center gap-4 pt-2'>
        <p className='text-note text-center font-semibold'>
          {t('phoneCodeSentTo', { phone: '' })}
          <bdi dir='ltr'>{formatPhone(number, country)}</bdi>
        </p>
        <CodeBoxes
          key={shake}
          value={code}
          busy={busy}
          shaken={shake > 0 && said === 'phoneCodeWrong'}
          label={t('phoneCodeLabel')}
          onChange={(next) => {
            setCode(next)
            if (next.length === CODE_DIGITS) void ask({ code: next, ...typedName })
          }}
        />
        {error}
        <div className='text-caption flex items-center gap-4'>
          <button
            type='button'
            className='font-semibold underline underline-offset-4'
            onClick={() => {
              setStep('number')
              setSaid(null)
            }}
          >
            {t('phoneChangeNumber')}
          </button>
          <button
            type='button'
            disabled={wait > 0 || busy}
            className='disabled:text-muted-foreground font-semibold underline underline-offset-4 disabled:no-underline'
            onClick={() => void ask()}
          >
            {wait > 0 ? t('phoneResendIn', { s: wait }) : t('phoneResend')}
          </button>
        </div>
      </div>
    )

  // Only for an account made now by someone who gave no name with their number
  return (
    <form
      className='flex w-full flex-col gap-3'
      onSubmit={(e) => {
        e.preventDefault()
        if (first.trim() && last.trim()) void ask({ code, ...typedName })
        else setSaid('fillAllFields')
      }}
    >
      <p className='text-body text-center font-semibold'>{t('phoneNameAsk')}</p>
      <div className='grid grid-cols-2 gap-2.5'>
        <Input
          value={first}
          onChange={(e) => setFirst(e.target.value)}
          placeholder={t('firstName')}
          aria-label={t('firstName')}
          autoComplete='given-name'
          autoFocus
          className='h-13 rounded-2xl px-4'
        />
        <Input
          value={last}
          onChange={(e) => setLast(e.target.value)}
          placeholder={t('lastName')}
          aria-label={t('lastName')}
          autoComplete='family-name'
          className='h-13 rounded-2xl px-4'
        />
      </div>
      {error}
      <button type='submit' className={cn(pillAction, 'h-14 w-full')} disabled={busy}>
        {busy ? <Loader2 className='size-4 animate-spin' /> : t('phoneNameDone')}
      </button>
    </form>
  )
}

/**
 * The code as six boxes over one real field: the keyboard is the numbers', a code copied or offered by
 * the phone lands whole, and the sixth digit is the press. Wrong, the boxes shake and empty.
 */
function CodeBoxes({
  value,
  busy,
  shaken,
  label,
  onChange,
}: {
  value: string
  busy: boolean
  shaken: boolean
  label: string
  onChange: (value: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])
  return (
    <div
      dir='ltr'
      className={cn(
        'relative flex gap-2',
        shaken && 'animate-[code-shake_0.35s_ease-in-out] motion-reduce:animate-none'
      )}
    >
      {Array.from({ length: CODE_DIGITS }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={cn(
            'bg-muted text-headline grid h-13 w-11 place-items-center rounded-2xl font-bold tabular-nums',
            i === value.length && !busy && 'ring-primary ring-2',
            busy && 'opacity-60'
          )}
        >
          {value[i] ?? ''}
        </span>
      ))}
      <input
        ref={input}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, CODE_DIGITS))}
        disabled={busy}
        aria-label={label}
        inputMode='numeric'
        autoComplete='one-time-code'
        pattern='[0-9]*'
        maxLength={CODE_DIGITS}
        // Over the boxes, unseen: they show what it holds
        className='absolute inset-0 size-full cursor-pointer opacity-0'
      />
      {busy && <Loader2 className='absolute -end-7 top-1/2 size-4 -translate-y-1/2 animate-spin' />}
    </div>
  )
}

/** Seconds left of a wait that began at `since`, counted down; 0 when over (or never begun) */
function useCountdown(since: number, seconds: number): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!since) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [since])
  return since ? Math.max(0, Math.ceil(seconds - (now - since) / 1000)) : 0
}
