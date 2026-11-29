import { useEffect, useMemo, useRef } from 'react'
import { IMAGE_SLOTS, type ImageSlot } from '@/lib/brand-slots'
import { COUNTRIES, type Country } from '@/lib/locale'
import type { TenantSeedName } from '@/lib/tenant'
import { type SlotFiles } from './new-tenant'

/**
 * An object URL per picked file, made once per file and revoked when the
 * file leaves the form or the form unmounts.
 */
export function useObjectUrls(files: SlotFiles): Partial<Record<ImageSlot, string>> {
  const cache = useRef(new Map<File, string>())
  const urls = useMemo(() => {
    const next: Partial<Record<ImageSlot, string>> = {}
    const live = new Set<File>()
    for (const slot of IMAGE_SLOTS) {
      const file = files[slot]
      if (!file) continue
      live.add(file)
      let url = cache.current.get(file)
      if (!url) {
        url = URL.createObjectURL(file)
        cache.current.set(file, url)
      }
      next[slot] = url
    }
    for (const [file, url] of cache.current) {
      if (!live.has(file)) {
        URL.revokeObjectURL(url)
        cache.current.delete(file)
      }
    }
    return next
  }, [files])
  useEffect(() => {
    const held = cache.current
    return () => {
      held.forEach((url) => URL.revokeObjectURL(url))
      held.clear()
    }
  }, [])
  return urls
}

export const FIRST_COUNTRY: Country = COUNTRIES[0]

/** The sample menu first: it is what a demo wants and the toggle reads left to right */
export const SEED_ORDER: TenantSeedName[] = ['Sample', 'None']
