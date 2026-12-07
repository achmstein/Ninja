import { beforeEach, describe, expect, it } from 'vitest'
import { useDeliveryStore } from '@/stores/delivery-store'
import { deliveryProblem, servingBranch } from './delivery'

describe('deliveryProblem', () => {
  const ok = { active: true, hasAddress: true, quoted: true, quoteFailed: false, inRange: true, short: 0 }

  it('is nothing when the order is not to be brought, or nothing stands in the way', () => {
    expect(deliveryProblem({ ...ok, active: false, hasAddress: false })).toBeNull()
    expect(deliveryProblem(ok)).toBeNull()
  })

  it('says what stands in the way, in the order the customer meets it', () => {
    expect(deliveryProblem({ ...ok, hasAddress: false, quoted: false })).toBe('address')
    expect(deliveryProblem({ ...ok, quoted: false })).toBe('checking')
    expect(deliveryProblem({ ...ok, quoted: false, quoteFailed: true })).toBe('quoteFailed')
    expect(deliveryProblem({ ...ok, inRange: false, short: 20 })).toBe('range')
    expect(deliveryProblem({ ...ok, short: 20 })).toBe('minimum')
  })

  it('says an area the branch switched off after too far and before too little', () => {
    expect(deliveryProblem({ ...ok, zoneOff: true })).toBe('areaOff')
    expect(deliveryProblem({ ...ok, zoneOff: true, short: 20 })).toBe('areaOff')
    expect(deliveryProblem({ ...ok, zoneOff: true, inRange: false })).toBe('range')
    expect(deliveryProblem({ ...ok, zoneOff: true, quoted: false })).toBe('checking')
    expect(deliveryProblem({ ...ok, zoneOff: false })).toBeNull()
  })

  it('asks a guest to sign in before anything else where the branch delivers to accounts only', () => {
    expect(deliveryProblem({ ...ok, needsSignIn: true })).toBe('signIn')
    expect(deliveryProblem({ ...ok, needsSignIn: true, hasAddress: false, quoted: false })).toBe('signIn')
    // A guest is told what the branch says of their door before being asked to sign in
    expect(deliveryProblem({ ...ok, needsSignIn: true, inRange: false })).toBe('range')
    expect(deliveryProblem({ ...ok, needsSignIn: true, short: 20 })).toBe('minimum')
    expect(deliveryProblem({ ...ok, active: false, needsSignIn: true })).toBeNull()
  })

  it('never leaves a quote that failed as "checking" for ever', () => {
    expect(deliveryProblem({ ...ok, quoted: false, quoteFailed: true })).not.toBe('checking')
  })
})

describe('the delivery choice on a shared device', () => {
  const home = { id: 4, latitude: 30.06, longitude: 31.47, address: 'Qasr El Nil St', phone: '01001234567' }

  beforeEach(() => {
    useDeliveryStore.setState({ wanted: true, address: null, owner: null })
  })

  it('belongs to whoever chose it: another account, or a sign-out, starts clean', () => {
    useDeliveryStore.getState().claim('user-a')
    useDeliveryStore.getState().setAddress(home)
    useDeliveryStore.getState().setWanted(false)

    useDeliveryStore.getState().claim('user-a')
    expect(useDeliveryStore.getState().address).toEqual(home)

    useDeliveryStore.getState().claim('guest')
    expect(useDeliveryStore.getState().address).toBeNull()
    expect(useDeliveryStore.getState().wanted).toBe(true)
  })

  it('a guest who signs in keeps the door they pinned', () => {
    useDeliveryStore.getState().claim('guest')
    useDeliveryStore.getState().setAddress({ ...home, id: undefined })
    useDeliveryStore.getState().claim('user-a')
    expect(useDeliveryStore.getState().address?.address).toBe(home.address)
  })
})

describe('servingBranch', () => {
  const reach = (branchId: number, distanceMeters: number) => ({
    branchId,
    distanceMeters,
    fee: 0,
    minimumOrder: 0,
  })
  const branch = (id: number, extra: object = {}) =>
    ({ id, isActive: true, isOrderingEnabled: true, ...extra }) as never

  it('is the nearest branch that reaches the address and takes orders', () => {
    expect(servingBranch([reach(2, 900), reach(1, 2500)], [branch(1), branch(2)])).toEqual({ branchId: 2, meters: 900 })
    expect(
      servingBranch([reach(2, 900), reach(1, 2500)], [branch(1), branch(2, { isOrderingEnabled: false })])
    ).toEqual({ branchId: 1, meters: 2500 })
  })

  it('skips a branch the customer cannot see, and is none when nothing reaches', () => {
    expect(servingBranch([reach(9, 100)], [branch(1)])).toBeNull()
    expect(servingBranch([], [branch(1)])).toBeNull()
  })

  it('passes over a branch that stopped delivering to the area when another reaches it', () => {
    const off = (branchId: number, distanceMeters: number) => ({ ...reach(branchId, distanceMeters), zoneOff: true })
    expect(servingBranch([off(2, 900), reach(1, 2500)], [branch(1), branch(2)])).toEqual({ branchId: 1, meters: 2500 })
    expect(servingBranch([off(2, 900), reach(1, 2500)], [branch(1, { isOrderingEnabled: false }), branch(2)])).toEqual({
      branchId: 2,
      meters: 900,
    })
    expect(servingBranch([off(2, 900)], [branch(1), branch(2)])).toEqual({ branchId: 2, meters: 900 })
  })
})
