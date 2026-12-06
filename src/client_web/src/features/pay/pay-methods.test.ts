import { describe, expect, it } from 'vitest'
import { type PayOptionsView } from '@ninja/api/sales'
import { methodsOf } from './pay-methods'

const options = (o: Partial<PayOptionsView>) =>
  ({ card: false, wallet: false, applePay: false, ...o }) as PayOptionsView

describe('methodsOf', () => {
  it('lists the ways the business takes, Apple Pay only on an Apple browser', () => {
    expect(methodsOf(options({ card: true, wallet: true, applePay: true }), false)).toEqual(['card', 'wallet'])
    expect(methodsOf(options({ card: true, applePay: true }), true)).toEqual(['card', 'applepay'])
  })

  it('a demo business pays by its pretend card alone', () => {
    expect(methodsOf(options({ card: true, wallet: true, simulated: true }), true)).toEqual(['card'])
  })
})
