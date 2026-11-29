import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { drawItemPhoto, restageItemPhoto } from '@ninja/api/catalog'
import { useT } from '@/lib/i18n'
import type { Draft, Look, StudioItem } from './photo-studio'
import { LOOKS, readableError, STEPS } from './photo-studio-model'

/** The photo studio's state: the look and words picked, the drafts drawn, the one kept, and drawing */
export function usePhotoStudio({
  onOpenChange,
  item,
  onUse,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: StudioItem
  onUse: (file: File, url: string) => void
}) {
  const t = useT()
  const reduce = useReducedMotion()
  const [look, setLook] = useState<Look>('studio')
  const [note, setNote] = useState('')
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [shown, setShown] = useState<number | null>(null)
  const [drawing, setDrawing] = useState(false)
  const [step, setStep] = useState(0)
  const [error, setError] = useState<string | null>(null)
  // From its name (the model draws it) or from the owner's own photo (the model restages it, the label kept)
  const [source, setSource] = useState<'name' | 'photo'>('name')
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
  const nextId = useRef(1)
  const kept = useRef<Set<string>>(new Set())

  // The steps turn while drawing
  useEffect(() => {
    if (!drawing) return
    const timer = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 2600)
    return () => clearInterval(timer)
  }, [drawing])

  // Drafts not kept are let go with the studio
  useEffect(
    () => () => {
      for (const d of drafts) if (!kept.current.has(d.url)) URL.revokeObjectURL(d.url)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // The picked photo is let go when another is picked or the studio closes
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url)
    },
    [photo]
  )

  const current = drafts.find((d) => d.id === shown) ?? null
  const name = item.nameEn || item.nameAr || ''
  const canDraw = source === 'name' ? !!name : !!photo
  const pick = (file: File | undefined) => {
    if (!file) return
    setPhoto({ file, url: URL.createObjectURL(file) })
    setShown(null)
    setError(null)
  }

  const draw = async () => {
    setDrawing(true)
    setStep(0)
    setError(null)
    try {
      const { data } =
        source === 'photo' && photo
          ? await restageItemPhoto({
              body: {
                photo: photo.file as unknown as never,
                nameEn: item.nameEn || undefined,
                nameAr: item.nameAr || undefined,
                style: look,
                note: note.trim() || undefined,
              },
              responseType: 'blob',
              throwOnError: true,
            })
          : await drawItemPhoto({
              body: {
                nameEn: item.nameEn || null,
                nameAr: item.nameAr || null,
                description: item.description || null,
                category: item.category || null,
                style: look,
                note: note.trim() || null,
              },
              responseType: 'blob',
              throwOnError: true,
            })
      const blob = data as Blob
      const file = new File([blob], `item-${look}.webp`, { type: 'image/webp' })
      const draft: Draft = {
        id: nextId.current++,
        url: URL.createObjectURL(file),
        file,
        look,
      }
      setDrafts((prev) => [draft, ...prev].slice(0, 8))
      setShown(draft.id)
    } catch (e) {
      setError(await readableError(e, t))
    } finally {
      setDrawing(false)
    }
  }

  const use = () => {
    if (!current) return
    kept.current.add(current.url)
    onUse(current.file, current.url)
    onOpenChange(false)
  }

  const swatch = LOOKS.find((l) => l.value === look)!.swatch
  return {
    t,
    reduce,
    look,
    setLook,
    note,
    setNote,
    drafts,
    setDrafts,
    shown,
    setShown,
    drawing,
    setDrawing,
    step,
    setStep,
    error,
    setError,
    source,
    setSource,
    photo,
    setPhoto,
    nextId,
    kept,
    current,
    name,
    canDraw,
    pick,
    draw,
    use,
    swatch,
  }
}
