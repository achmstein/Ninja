import { useBrand, useBrandName } from '@ninja/web-core/brand'
import { cn } from '@ninja/web-core/cn'
import { useTheme } from '@ninja/web-core/theme'

/**
 * The business's mark on a staff surface: its logo when one is uploaded (the
 * dark one on a dark page), otherwise a neutral tile with the name's first
 * letter. The staff apps keep the neutral theme, so the tile is ink on
 * paper rather than the brand colour. Square; size it with className.
 */
export function BrandMark({ className }: { className?: string }) {
  const brand = useBrand()
  const name = useBrandName()
  const { resolvedTheme } = useTheme()
  const darkLogo = resolvedTheme === 'dark' ? brand?.logoDarkUrl : null
  const logo = darkLogo ?? brand?.logoUrl ?? null

  if (logo) {
    // A light-page logo on a dark page sits on a paper chip so dark ink stays visible
    const chip = resolvedTheme === 'dark' && !darkLogo
    return (
      <img
        src={logo}
        alt=''
        className={cn('shrink-0 object-contain', chip && 'rounded-md bg-white p-0.5', className)}
      />
    )
  }

  return (
    <span
      aria-hidden
      className={cn(
        'bg-foreground text-background grid shrink-0 place-items-center rounded-md leading-none font-semibold',
        className
      )}
    >
      {name.trim().charAt(0).toUpperCase() || '·'}
    </span>
  )
}
