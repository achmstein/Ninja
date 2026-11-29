import {
  DARK_SURFACE,
  LIGHT_SURFACE,
  adaptTo,
  contentBox,
  crop,
  detectBackground,
  needsAdapting,
  removeBackground,
  type Pixels,
  type Rgb,
} from './logo-pixels'

// Cleaning a logo in the browser: decode the file, take out its background
// and make it read on the light and dark surfaces (logo-pixels.ts does the
// pixel work), then encode the results as PNG. Shared by the back office and
// the console (components/brand/logo-cleanup.tsx in each).

/** A file to save, with a URL to show it by. */
export type LogoImage = {
  file: File
  url: string
  width: number
  height: number
}

/** One way the logo can be saved, and the logo made to read on each surface where that one does not. */
export type LogoChoice = LogoImage & {
  /** Made to read on the dark surface; null when it reads there already (or has its own background) */
  onDark: LogoImage | null
  /** Made to read on the light surface (a white mark); null when it reads there already */
  onLight: LogoImage | null
}

export type CleanedLogo = {
  /** What the logo sat on: a plain colour (taken out), nothing (already cut out), or neither (kept as it is) */
  background: 'solid' | 'transparent' | 'none'
  /** The file as picked (an SVG drawn as a PNG, since the server takes no vectors) */
  original: LogoChoice
  /** The background taken out from the edge, then cropped; null when there was no plain background */
  outside: LogoChoice | null
  /** The background taken out inside the shapes too; null when that changes nothing more */
  inside: LogoChoice | null
}

/** Revokes every URL a cleaned logo holds. */
export function releaseLogo(logo: CleanedLogo) {
  for (const choice of [logo.original, logo.outside, logo.inside]) {
    if (!choice) continue
    for (const image of [choice, choice.onDark, choice.onLight]) if (image) URL.revokeObjectURL(image.url)
  }
}

async function loadImage(
  file: File,
  maxSide: number
): Promise<{
  source: CanvasImageSource
  width: number
  height: number
  close: () => void
}> {
  if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      let { naturalWidth: width, naturalHeight: height } = img
      if (!width || !height) {
        // An SVG with only a viewBox has no size of its own: read the box
        const box = new DOMParser()
          .parseFromString(await file.text(), 'image/svg+xml')
          .documentElement.getAttribute('viewBox')
          ?.split(/[\s,]+/)
          .map(Number)
        width = box?.[2] || maxSide
        height = box?.[3] || maxSide
      }
      // A vector draws sharp at any size: draw it at the largest the slot keeps
      const scale = maxSide / Math.max(width, height)
      return {
        source: img,
        width: width * scale,
        height: height * scale,
        close: () => URL.revokeObjectURL(url),
      }
    } catch (e) {
      URL.revokeObjectURL(url)
      throw e
    }
  }
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  })
  return {
    source: bitmap,
    width: bitmap.width,
    height: bitmap.height,
    close: () => bitmap.close(),
  }
}

function readPixels(source: CanvasImageSource, width: number, height: number): Pixels {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  const image = context.getImageData(0, 0, canvas.width, canvas.height)
  return { data: image.data, width: image.width, height: image.height }
}

async function toImage(px: Pixels, name: string): Promise<LogoImage> {
  const canvas = document.createElement('canvas')
  canvas.width = px.width
  canvas.height = px.height
  canvas.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px.data), px.width, px.height), 0, 0)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('The browser could not encode the image.')
  const file = new File([blob], name.replace(/\.[^.]+$/, '') + '.png', {
    type: 'image/png',
  })
  return {
    file,
    url: URL.createObjectURL(file),
    width: px.width,
    height: px.height,
  }
}

function cropped(px: Pixels): Pixels {
  const box = contentBox(px)
  return box ? crop(px, box) : px
}

/** A cut-out logo, with what it becomes on each surface that would swallow it. */
async function toChoice(px: Pixels, name: string, image?: LogoImage): Promise<LogoChoice> {
  const adapted = async (surface: Rgb) =>
    needsAdapting(px, surface) ? toImage(adaptTo(px, surface).pixels, name) : null
  return {
    ...(image ?? (await toImage(px, name))),
    onDark: await adapted(DARK_SURFACE),
    onLight: await adapted(LIGHT_SURFACE),
  }
}

/**
 * The picked file read, its background found and the ways to save it made.
 * `maxSide` is the most the server keeps for the slot: anything larger is
 * drawn down to it first, which keeps the work quick.
 */
export async function cleanLogo(file: File, maxSide: number): Promise<CleanedLogo> {
  const image = await loadImage(file, maxSide)
  try {
    const scale = Math.min(1, maxSide / Math.max(image.width, image.height))
    const px = readPixels(image.source, image.width * scale, image.height * scale)
    const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)

    const background = detectBackground(px)
    // A logo already cut out is saved cropped to what shows (its clear margins gone) and made again for a
    // surface that would swallow it; one on its own background, or a photo, goes as it is (an SVG drawn)
    const original =
      background?.kind === 'transparent'
        ? await toChoice(cropped(px), file.name)
        : {
            ...(isSvg
              ? await toImage(cropped(px), file.name)
              : { file, url: URL.createObjectURL(file), width: px.width, height: px.height }),
            onDark: null,
            onLight: null,
          }
    if (background?.kind !== 'solid')
      return { background: background?.kind ?? 'none', original, outside: null, inside: null }

    const outside = removeBackground(px, background.color, false)
    const inside = removeBackground(px, background.color, true)
    return {
      background: 'solid',
      original,
      outside: await toChoice(cropped(outside.pixels), file.name),
      // Holes in the shapes (the inside of an "o") are what the second pass adds; a logo with none needs no choice
      inside:
        inside.removed - outside.removed > px.width * px.height * 0.001
          ? await toChoice(cropped(inside.pixels), file.name)
          : null,
    }
  } finally {
    image.close()
  }
}
