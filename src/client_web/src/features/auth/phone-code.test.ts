import { beforeEach, describe, expect, it, vi } from 'vitest'

// The number's code answered for a customer already in by Google or Apple: what each answer leads to
const session = vi.hoisted(() => ({ provePhone: vi.fn(), signInByCode: vi.fn() }))
const identity = vi.hoisted(() => ({ mergeIntoProvedNumber: vi.fn() }))
vi.mock('@/lib/phone-session', () => session)
vi.mock('@/lib/services/identity', () => identity)

const { provePhoneCode } = await import('./phone-code')

const fields = { phone: '+201012345678', code: '123456' }

describe('provePhoneCode', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    session.signInByCode.mockResolvedValue('ok')
  })

  it('a number proved on their own account is done', async () => {
    session.provePhone.mockResolvedValue('proved')
    expect(await provePhoneCode(fields, 'en')).toBe('ok')
    expect(session.signInByCode).not.toHaveBeenCalled()
  })

  it('a used account folds into the number’s, then the number signs in with the same code', async () => {
    session.provePhone.mockResolvedValue('merge')
    identity.mergeIntoProvedNumber.mockResolvedValue(true)
    expect(await provePhoneCode(fields, 'en')).toBe('ok')
    expect(identity.mergeIntoProvedNumber).toHaveBeenCalledOnce()
    expect(session.signInByCode).toHaveBeenCalledWith({ phone: fields.phone, code: fields.code }, 'en')
  })

  it('a fold refused leaves them where they are, told the number has another account', async () => {
    session.provePhone.mockResolvedValue('merge')
    identity.mergeIntoProvedNumber.mockResolvedValue(false)
    expect(await provePhoneCode(fields, 'en')).toBe('taken')
    expect(session.signInByCode).not.toHaveBeenCalled()
  })

  it('a just-made empty account joined signs the number in without a fold', async () => {
    session.provePhone.mockResolvedValue('joined')
    expect(await provePhoneCode(fields, 'en')).toBe('ok')
    expect(identity.mergeIntoProvedNumber).not.toHaveBeenCalled()
  })
})
