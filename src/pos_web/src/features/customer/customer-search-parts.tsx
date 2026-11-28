import { ArrowLeft } from 'lucide-react'
import { useT } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

/** A column down the middle: across a whole tablet a row would run from one edge to the other */
export function Frame({ children }: { children: React.ReactNode }) {
  return <div className='bg-background flex h-full w-full max-w-2xl flex-col sm:border-x'>{children}</div>
}

export function TopRow({ onBack, children }: { onBack: () => void; children: React.ReactNode }) {
  const t = useT()
  return (
    <div className='flex min-h-16 shrink-0 items-center gap-2 border-b px-2 py-1.5'>
      <Button variant='ghost' size='icon' className='size-12 shrink-0' aria-label={t('goBack')} onClick={onBack}>
        <ArrowLeft className='size-6 rtl:rotate-180' />
      </Button>
      {children}
    </div>
  )
}

export function Caption({ children }: { children: React.ReactNode }) {
  return <div className='text-muted-foreground type-label px-4 pt-3 pb-1'>{children}</div>
}

export function Nothing({ children }: { children: React.ReactNode }) {
  return <p className='text-muted-foreground type-detail px-4 py-6 text-center'>{children}</p>
}

export function RowSkeletons() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        // A name and a number: a customer row's shape
        <div key={i} className='flex min-h-14 items-center gap-3 border-b px-4 py-2'>
          <Skeleton className='h-4 w-2/5' />
          <Skeleton className='ms-auto h-3 w-24' />
        </div>
      ))}
    </>
  )
}
