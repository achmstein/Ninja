import { ItemPhoto } from '../../../menu/components/item-photo'
import { type traySummary } from './tray-model'

/** The newest items' photos, stacked on the tray's row, and how many more there are */
export function Thumbs({ summary }: { summary: ReturnType<typeof traySummary> }) {
  return (
    // space-x is logical in Tailwind v4: it overlaps the right way in Arabic without a reverse
    <span className='relative flex items-center -space-x-3'>
      {summary.thumbs.map((thumb) => (
        <span
          key={thumb.key}
          data-thumb={thumb.key}
          className='bg-background/15 ring-foreground relative size-11 shrink-0 overflow-hidden rounded-full ring-2'
        >
          <ItemPhoto src={thumb.pictureUrl} />
        </span>
      ))}
      {summary.more > 0 && (
        <span className='bg-primary text-primary-foreground ring-foreground text-micro absolute -end-1.5 -bottom-1 z-10 grid h-5 min-w-5 place-items-center rounded-full px-1 font-bold ring-2'>
          +{summary.more}
        </span>
      )}
    </span>
  )
}
