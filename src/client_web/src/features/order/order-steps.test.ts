import { describe, expect, it } from 'vitest'
import { currentStep, stepTrack } from './order-steps'

describe('order steps', () => {
  it('signing in comes first, then the address, then sending', () => {
    expect(currentStep({ block: 'account', delivering: true, addressMissing: true })).toBe('signIn')
    expect(currentStep({ block: null, delivering: true, addressMissing: true })).toBe('address')
    expect(currentStep({ block: null, delivering: false, addressMissing: true })).toBe('send')
    expect(currentStep({ block: 'table', delivering: false, addressMissing: false })).toBe('send')
  })

  it('the track keeps every step met since the order opened, sending last', () => {
    expect(stepTrack(new Set(['send']))).toEqual(['order', 'send'])
    expect(stepTrack(new Set(['address', 'signIn']))).toEqual(['order', 'signIn', 'address', 'send'])
  })
})
