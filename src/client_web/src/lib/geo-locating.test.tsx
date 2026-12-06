// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMyLocation } from './geo'

type Fix = (pos: { coords: { latitude: number; longitude: number; accuracy: number } }) => void

describe('finding the door', () => {
  let fix: Fix = () => {}

  beforeEach(() => {
    vi.useFakeTimers()
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
    Object.defineProperty(navigator, 'permissions', {
      value: { query: () => Promise.resolve({ state: 'granted' }) },
      configurable: true,
    })
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        watchPosition: (ok: Fix) => {
          fix = ok
          return 1
        },
        clearWatch: vi.fn(),
        getCurrentPosition: vi.fn(),
      },
      configurable: true,
    })
  })

  afterEach(() => vi.useRealTimers())

  it('stops saying it is looking at the first fix, and a closer one moves the pin quietly', async () => {
    const { result } = renderHook(() => useMyLocation(true, { precise: true }))
    await act(async () => {
      await Promise.resolve()
    })
    expect(result.current.locating).toBe(true)

    act(() => fix({ coords: { latitude: 30, longitude: 31, accuracy: 200 } }))
    expect(result.current.locating).toBe(false)
    expect(result.current.here).toEqual({ lat: 30, lng: 31 })

    act(() => fix({ coords: { latitude: 30.001, longitude: 31.001, accuracy: 40 } }))
    expect(result.current.locating).toBe(false)
    expect(result.current.here).toEqual({ lat: 30.001, lng: 31.001 })
  })
})
