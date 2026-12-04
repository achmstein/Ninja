/**
 * The tenant's theme, as the customer app's design tokens: the back office
 * and the console share this one (the customer site keeps its own, with the
 * dock's slab colour).
 *
 * A brand supplies seeds, not values: a primary, an optional accent, an
 * optional surface tint, a corner radius and a font per script. Each seed
 * becomes a tonal scale in OKLCH and each scheme takes its steps by role,
 * so light and dark are two mappings of the same semantic tokens and the
 * text on any fill is chosen by contrast rather than stored. A brand that
 * needs a specific dark fill or page gives it under `dark`; everything
 * else is derived. Whatever the brand leaves unset keeps the neutral
 * palette in styles/theme.css.
 *
 * The tokens are the CSS variables shadcn's components read, injected as
 * one <style> after the theme file: same specificity, later in the
 * cascade, so they win in both :root and .dark without touching either.
 * The same maths feeds the previews, and the Flutter customer app carries
 * a port of it, so every surface derives the same colours from the same
 * seeds.
 */
import { ARABIC_FONTS, fontStylesheetUrl, knownFont, LATIN_FONTS } from './brand-fonts'
import { presetOf, withStyleDefaults } from './brand-styles'
import {
  clamp,
  contrastRatio,
  hexToOklch,
  oklch,
  oklchToHex,
  readableOn,
  textOn,
  WHITE,
  type Oklch,
  type Scheme,
} from './oklch'

const STYLE_ID = 'brand-theme'
const FONT_LINK_ID = 'brand-font'

export type BrandThemeDark = {
  primary?: string | null
  accent?: string | null
  surface?: string | null
}

export type BrandThemeInput = {
  primaryColor?: string | null
  theme?: {
    accent?: string | null
    /** The page's colour, light scheme; its hue tints every neutral in both schemes */
    surface?: string | null
    radius?: string | null
    /** How tall the header is, and with it the wordmark: "sm" (the default), "md" or "lg" */
    headerSize?: string | null
    fontLatin?: string | null
    fontArabic?: string | null
    /** What the dark scheme must use instead of what is derived */
    dark?: BrandThemeDark | null
    /** The style (lib/styles.ts): Ninja for now, whatever is stored; its defaults fill the seeds left unset */
    style?: string | null
  } | null
}

export const RADII: Record<string, string> = {
  none: '0rem',
  sm: '0.375rem',
  md: '0.625rem',
  lg: '1rem',
  xl: '1.5rem',
}

/** A chip or a pill button under each corner seed: square corners get square chips, a small radius a
 *  small one, and from "md" up they are the full pills the neutral theme draws. Circles (dots, avatars,
 *  icon buttons) are not corners and never follow this. */
export const PILL_RADII: Record<string, string> = {
  none: '0rem',
  sm: '0.375rem',
  md: '9999px',
  lg: '9999px',
  xl: '9999px',
}

/** The customer app's header height and the wordmark's height inside it, per seed. */
export const HEADER_SIZES: Record<string, { header: string; wordmark: string }> = {
  sm: { header: '3.5rem', wordmark: '1.75rem' },
  md: { header: '4.5rem', wordmark: '2.75rem' },
  lg: { header: '5.5rem', wordmark: '3.75rem' },
}

export {
  ARABIC_FONT_CATALOG,
  ARABIC_FONTS,
  DEFAULT_FONT_ARABIC,
  DEFAULT_FONT_LATIN,
  LATIN_FONT_CATALOG,
  LATIN_FONTS,
  fontStylesheetUrl,
  knownFont,
  type BrandFont,
} from './brand-fonts'

// ---------------------------------------------------------------- colour maths

// The oklch maths, contrast and the ink on a fill are web-core's, shared with the staff apps
export { contrastRatio, hexToOklch, oklchToHex, type Oklch, type Scheme }

// ---------------------------------------------------------------- tokens

/** The colours a scheme resolves to, by role; only the roles the seeds set. */
export type SchemeColors = Partial<
  Record<
    | 'background'
    | 'foreground'
    | 'card'
    | 'cardForeground'
    | 'popover'
    | 'popoverForeground'
    | 'muted'
    | 'mutedForeground'
    | 'border'
    | 'input'
    | 'primary'
    | 'primaryForeground'
    | 'primaryText'
    | 'ring'
    | 'secondary'
    | 'secondaryForeground'
    | 'accent'
    | 'accentForeground',
    Oklch
  >
>

const seed = (value: string | null | undefined): Oklch | null => (value ? hexToOklch(value) : null)

/** The neutral scale: the page and everything that sits quietly on it, tinted by the surface's hue. */
function neutrals(surface: Oklch | null, darkSurface: Oklch | null): { light: SchemeColors; dark: SchemeColors } {
  const light: SchemeColors = {}
  const dark: SchemeColors = {}

  if (surface) {
    const h = surface.h
    const c = Math.min(surface.c, 0.03)
    // The page is the colour given, kept light enough to be a page
    const background: Oklch = { l: clamp(surface.l, 0.9, 1), c, h }
    light.background = background
    light.card = background
    light.popover = background
    light.foreground = { l: 0.17, c: Math.min(c, 0.02), h }
    light.cardForeground = light.foreground
    light.popoverForeground = light.foreground
    light.muted = { l: 0.955, c: c * 0.7, h }
    light.mutedForeground = { l: 0.52, c: Math.min(c, 0.02), h }
    light.border = { l: 0.9, c: c * 0.7, h }
    light.input = light.border
  }

  const darkSeed = darkSurface ?? surface
  if (darkSeed) {
    const h = darkSeed.h
    const c = Math.min(darkSeed.c, 0.02)
    // Given a dark page, it is used as such; derived, it is the light page's hue at night
    const background: Oklch = darkSurface ? { l: clamp(darkSurface.l, 0.1, 0.3), c, h } : { l: 0.16, c, h }
    dark.background = background
    dark.foreground = { l: 0.985, c: c * 0.3, h }
    dark.card = { l: background.l + 0.05, c, h }
    dark.cardForeground = dark.foreground
    dark.popover = dark.card
    dark.popoverForeground = dark.foreground
    dark.muted = { l: background.l + 0.12, c, h }
    dark.mutedForeground = { l: 0.72, c: Math.min(c, 0.015), h }
  }

  return { light, dark }
}

/** Every role each scheme resolves to from these seeds; empty when nothing is set. */
export function brandColors(input: BrandThemeInput | null | undefined): { light: SchemeColors; dark: SchemeColors } {
  const theme = input?.theme
  const { light, dark } = neutrals(seed(theme?.surface), seed(theme?.dark?.surface))

  const primary = seed(input?.primaryColor)
  if (primary) {
    // Kept off the extremes so it still reads as a fill; lifted and calmed on dark unless the brand said otherwise
    const l: Oklch = { ...primary, l: clamp(primary.l, 0.25, 0.85) }
    const given = seed(theme?.dark?.primary)
    const d: Oklch = given ?? { l: Math.max(primary.l, 0.74), c: Math.min(primary.c, 0.17), h: primary.h }
    light.primary = l
    light.primaryForeground = textOn(l)
    light.ring = l
    dark.primary = d
    dark.primaryForeground = textOn(d)
    dark.ring = d
    // Set as text on the page (an offer's price), the colour a shade that reads there
    light.primaryText = readableOn(l, light.background ?? NEUTRAL.light.background)
    dark.primaryText = readableOn(d, dark.background ?? NEUTRAL.dark.background)
  }

  const accent = seed(theme?.accent)
  if (accent) {
    // Chips, badges and secondary buttons carry it; hovers get a tint of it
    const l: Oklch = { ...accent, l: clamp(accent.l, 0.3, 0.9) }
    const given = seed(theme?.dark?.accent)
    const d: Oklch = given ?? { l: 0.32, c: Math.min(accent.c, 0.09), h: accent.h }
    light.secondary = l
    light.secondaryForeground = textOn(l)
    light.accent = { l: 0.95, c: Math.min(accent.c, 0.05), h: accent.h }
    light.accentForeground = { l: 0.2, c: 0.03, h: accent.h }
    dark.secondary = d
    dark.secondaryForeground = textOn(d)
    dark.accent = { l: 0.26, c: Math.min(accent.c, 0.05), h: accent.h }
    dark.accentForeground = WHITE
  }

  return { light, dark }
}

const VAR_OF: Record<keyof SchemeColors, string> = {
  background: '--background',
  foreground: '--foreground',
  card: '--card',
  cardForeground: '--card-foreground',
  popover: '--popover',
  popoverForeground: '--popover-foreground',
  muted: '--muted',
  mutedForeground: '--muted-foreground',
  border: '--border',
  input: '--input',
  primary: '--primary',
  primaryForeground: '--primary-foreground',
  primaryText: '--primary-text',
  ring: '--ring',
  secondary: '--secondary',
  secondaryForeground: '--secondary-foreground',
  accent: '--accent',
  accentForeground: '--accent-foreground',
}

export type BrandTokens = {
  light: Record<string, string>
  dark: Record<string, string>
  /** The families to load, when the tenant chose them. */
  fontLatin: string | null
  fontArabic: string | null
  /** A family only headings use, when the style has one. */
  fontHeading: string | null
}

/** The variables each scheme gets from these seeds; empty when nothing is set. */
export function brandTokens(input: BrandThemeInput | null | undefined): BrandTokens {
  const colors = brandColors(input)
  const light: Record<string, string> = {}
  const dark: Record<string, string> = {}
  for (const [role, value] of Object.entries(colors.light)) light[VAR_OF[role as keyof SchemeColors]] = oklch(value)
  for (const [role, value] of Object.entries(colors.dark)) dark[VAR_OF[role as keyof SchemeColors]] = oklch(value)

  // The style's defaults fill whatever seed the business left unset
  const theme = withStyleDefaults(input?.theme)
  if (theme?.radius && RADII[theme.radius]) {
    light['--radius'] = RADII[theme.radius]
    light['--radius-pill'] = PILL_RADII[theme.radius]
  }
  if (theme?.headerSize && HEADER_SIZES[theme.headerSize]) {
    light['--header-h'] = HEADER_SIZES[theme.headerSize].header
    light['--wordmark-h'] = HEADER_SIZES[theme.headerSize].wordmark
  }

  const fontLatin = knownFont(theme?.fontLatin, LATIN_FONTS)
  const fontArabic = knownFont(theme?.fontArabic, ARABIC_FONTS)
  if (fontLatin) light['--font-latin'] = `'${fontLatin}'`
  if (fontArabic) light['--font-arabic'] = `'${fontArabic}'`

  // Headings as the style sets them
  const h = presetOf(theme).headings
  const fontHeading = h.font
  if (h.font) light['--font-heading'] = `'${h.font}'`
  light['--heading-weight'] = String(h.weight)
  light['--heading-scale'] = String(h.scale)
  light['--heading-transform'] = h.uppercase ? 'uppercase' : 'none'
  light['--heading-tracking'] = `${h.tracking}em`

  return { light, dark, fontLatin, fontArabic, fontHeading }
}

// ---------------------------------------------------------------- contrast

/** What the neutral theme resolves to when the seeds leave a role unset (styles/theme.css). */
const NEUTRAL: Record<Scheme, Required<Pick<SchemeColors, 'background' | 'foreground'>>> = {
  light: { background: { l: 1, c: 0, h: 0 }, foreground: { l: 0.129, c: 0.042, h: 264.7 } },
  dark: { background: { l: 0.129, c: 0.042, h: 264.7 }, foreground: { l: 0.984, c: 0.003, h: 247.9 } },
}

/** WCAG AA for normal text. */
export const MIN_CONTRAST = 4.5

export type ContrastIssue = {
  scheme: Scheme
  /** The pair that fails: text on the page, on the primary fill, on the secondary fill. */
  pair: 'foreground' | 'primary' | 'secondary'
  ratio: number
}

/** Every text-on-fill pair these seeds produce that reads below AA, in either scheme. */
export function contrastIssues(input: BrandThemeInput | null | undefined): ContrastIssue[] {
  const colors = brandColors(input)
  const issues: ContrastIssue[] = []
  for (const scheme of ['light', 'dark'] as const) {
    const c = colors[scheme]
    const pairs: [ContrastIssue['pair'], Oklch | undefined, Oklch | undefined][] = [
      ['foreground', c.background ?? NEUTRAL[scheme].background, c.foreground ?? NEUTRAL[scheme].foreground],
      ['primary', c.primary, c.primaryForeground],
      ['secondary', c.secondary, c.secondaryForeground],
    ]
    for (const [pair, fill, text] of pairs) {
      if (!fill || !text) continue
      const ratio = contrastRatio(fill, text)
      if (ratio < MIN_CONTRAST) issues.push({ scheme, pair, ratio: Math.round(ratio * 10) / 10 })
    }
  }
  return issues
}

// ---------------------------------------------------------------- the page

const block = (selector: string, vars: Record<string, string>) =>
  Object.keys(vars).length
    ? `${selector}{${Object.entries(vars)
        .map(([k, v]) => `${k}:${v}`)
        .join(';')}}`
    : ''

/** The CSS for these seeds, or null when they set nothing. */
export function brandThemeCss(input: BrandThemeInput | null | undefined): string | null {
  const { light, dark } = brandTokens(input)
  const css = [block(':root', light), block('.dark', dark)].filter(Boolean).join('\n')
  return css || null
}

/** The page colour behind a scheme, for the browser's chrome (theme-color); null keeps the neutral one. */
export function brandThemeColor(input: BrandThemeInput | null | undefined, scheme: Scheme): string | null {
  const background = brandColors(input)[scheme].background
  return background ? oklchToHex(background) : null
}

/** Loads the tenant's families once; a family already on the page is left alone, a dropped one is removed. */
export function ensureFontsLoaded(families: { latin: string | null; arabic: string | null; heading?: string | null }) {
  for (const [script, family] of Object.entries(families)) {
    const id = `${FONT_LINK_ID}-${script}`
    const existing = document.getElementById(id) as HTMLLinkElement | null
    if (!family) {
      existing?.remove()
      continue
    }
    const href = fontStylesheetUrl(family)
    if (existing?.getAttribute('href') === href) continue
    const link = existing ?? document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = href
    if (!existing) document.head.appendChild(link)
  }
}

/** The theme on the page, for the chrome colour to follow when the scheme changes. */
let applied: BrandThemeInput | null = null

/** The browser's chrome takes the page's colour: the brand's when it set one, the neutral theme's otherwise. */
export function applyThemeColor(scheme: Scheme) {
  const meta = document.head.querySelector<HTMLMetaElement>("meta[name='theme-color']")
  if (!meta) return
  const color = brandThemeColor(applied, scheme) ?? oklchToHex(NEUTRAL[scheme].background)
  if (meta.content !== color) meta.content = color
}

/** Puts the tenant's theme on the page, or takes it off when there is none. */
export function applyBrandTheme(input: BrandThemeInput | null | undefined) {
  applied = input ?? null
  applyThemeColor(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  const existing = document.getElementById(STYLE_ID)
  // No theme is the neutral staff theme (styles/theme.css), not the customer style's defaults:
  // those would round every button into a pill and swap the admin's fonts
  if (!input) {
    existing?.remove()
    return
  }
  const tokens = brandTokens(input)
  ensureFontsLoaded({ latin: tokens.fontLatin, arabic: tokens.fontArabic, heading: tokens.fontHeading })
  const css = brandThemeCss(input)
  if (!css) {
    existing?.remove()
    return
  }
  const style = existing ?? document.createElement('style')
  style.id = STYLE_ID
  if (style.textContent !== css) style.textContent = css
  if (!existing) document.head.appendChild(style)
}
