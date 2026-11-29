import { isAxiosError } from 'axios'
import { type useT, type TranslationKey } from '@/lib/i18n'
import { assistErrorMessage } from '@/features/assistant/assist/errors'
import { type Look } from './photo-studio'

/** Each look as a swatch that hints at it: its surface, its light */
export const LOOKS: {
  value: Look
  key: TranslationKey
  hint: TranslationKey
  swatch: string
}[] = [
  {
    value: 'studio',
    key: 'lookStudio',
    hint: 'lookStudioHint',
    swatch: 'bg-gradient-to-br from-zinc-50 via-white to-zinc-200',
  },
  {
    value: 'rustic',
    key: 'lookRustic',
    hint: 'lookRusticHint',
    swatch: 'bg-gradient-to-br from-amber-200 via-amber-700 to-amber-950',
  },
  {
    value: 'overhead',
    key: 'lookOverhead',
    hint: 'lookOverheadHint',
    swatch: 'bg-[radial-gradient(circle_at_center,white_0_32%,#e7e0d6_33%_100%)]',
  },
  {
    value: 'moody',
    key: 'lookMoody',
    hint: 'lookMoodyHint',
    swatch: 'bg-gradient-to-br from-zinc-600 via-zinc-900 to-black',
  },
  {
    value: 'fresh',
    key: 'lookFresh',
    hint: 'lookFreshHint',
    swatch: 'bg-gradient-to-br from-white via-emerald-50 to-emerald-200',
  },
]

/** What the studio says while the model works, a step every few seconds */
export const STEPS: TranslationKey[] = [
  'studioStepPlating',
  'studioStepLight',
  'studioStepShot',
  'studioStepDeveloping',
]

/** The server's problem out of a blob answer, so the error reads as any other assistant error */
export async function readableError(error: unknown, t: ReturnType<typeof useT>) {
  if (isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      error.response.data = JSON.parse(await error.response.data.text())
    } catch {
      // not JSON: the generic message below
    }
  }
  if (
    isAxiosError(error) &&
    error.response?.status === 503 &&
    (error.response.data as { title?: string } | undefined)?.title === 'No image model'
  )
    return t('studioNoImageModel')
  return assistErrorMessage(error)
}
