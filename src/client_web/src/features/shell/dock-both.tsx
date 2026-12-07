import { ChevronRight } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { type DockRowView } from './dock-row'

/**
 * Two things going on at once (an order on its way while at a table): the dock's row shows the first
 * and never swaps to the other by itself, so a tap on it asks which is meant, here, and opens that one.
 */
export function DockBoth({
  open,
  onOpenChange,
  rows,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  rows: DockRowView[]
  onPick: (row: DockRowView) => void
}) {
  const t = useT()
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{t('dockBoth')}</SheetTitle>
        </SheetHeader>
        <div className='flex flex-col gap-1.5'>
          {rows.map((row) => (
            <button
              key={row.key}
              type='button'
              onClick={() => {
                onOpenChange(false)
                onPick(row)
              }}
              className='bg-muted flex min-h-16 items-center gap-3 rounded-[1.25rem] px-4 py-3 text-start'
            >
              <span className='flex min-w-0 flex-1 flex-col'>
                <span className='text-body truncate font-semibold' dir={row.titleLtr ? 'ltr' : undefined}>
                  {row.title}
                </span>
                {row.caption && (
                  <span className='text-muted-foreground text-caption truncate'>
                    <bdi>{row.caption}</bdi>
                  </span>
                )}
              </span>
              <ChevronRight className='text-muted-foreground size-4 shrink-0 rtl:rotate-180' />
            </button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
