export type Scheme = 'light' | 'dark'

export type Oklch = { l: number; c: number; h: number }

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function linearToSrgb(c: number): number {
  const v = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055
  return Math.min(1, Math.max(0, v))
}

/** "#rrggbb" to OKLCH; null when the string is not a colour. */
export function hexToOklch(hex: string): Oklch | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  const r = srgbToLinear(((n >> 16) & 255) / 255)
  const g = srgbToLinear(((n >> 8) & 255) / 255)
  const b = srgbToLinear((n & 255) / 255)

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)

  const L = 0.2104542553 * l + 0.793617785 * m_ - 0.0040720468 * s
  const a = 1.9779984951 * l - 2.428592205 * m_ + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m_ - 0.808675766 * s

  const c = Math.hypot(a, bb)
  const h = c < 1e-4 ? 0 : ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360
  return { l: L, c, h }
}

/** OKLCH to linear sRGB, clipped to the gamut. */
function toLinearRgb({ l, c, h }: Oklch): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  const clip = (v: number) => Math.min(1, Math.max(0, v))
  return [
    clip(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    clip(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    clip(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  ]
}

/** OKLCH to "#rrggbb" (for places that cannot read oklch(), such as the theme-color meta). */
export function oklchToHex(color: Oklch): string {
  return (
    '#' +
    toLinearRgb(color)
      .map((v) =>
        Math.round(linearToSrgb(v) * 255)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  )
}

/** WCAG relative luminance. */
function luminance(color: Oklch): number {
  const [r, g, b] = toLinearRgb(color)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two colours, 1 to 21. */
export function contrastRatio(a: Oklch, b: Oklch): number {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

export const oklch = ({ l, c, h }: Oklch) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export const WHITE: Oklch = { l: 0.985, c: 0, h: 0 }

/** Ink for a fill of this hue: near-black with a trace of it. */
const inkOn = (h: number): Oklch => ({ l: 0.15, c: 0.02, h })

/**
 * The colour as text on a page: its own hue, darkened on a light page (lightened on a dark one) only as
 * far as it takes to read there. A pale brand (a bright yellow) set as text on white is otherwise lost.
 */
export function readableOn(color: Oklch, page: Oklch, min = 4.5): Oklch {
  const darken = page.l >= 0.5
  let text = color
  for (let i = 0; i < 100 && contrastRatio(text, page) < min; i++) {
    const l = clamp(text.l + (darken ? -0.01 : 0.01), 0.05, 0.98)
    if (l === text.l) break
    text = { ...text, l }
  }
  return text
}

/** White or near-black, whichever contrasts more with the fill. */
export function textOn(fill: Oklch): Oklch {
  const ink = inkOn(fill.h)
  return contrastRatio(fill, WHITE) >= contrastRatio(fill, ink) ? WHITE : ink
}
