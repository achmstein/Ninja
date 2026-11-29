import { Camera, Check, Wand2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { NinjaMark } from '@/components/ninja-mark'
import { LOOKS, STEPS } from './photo-studio-model'
import { usePhotoStudio } from './use-photo-studio'

export type StudioItem = {
  nameEn?: string
  nameAr?: string
  description?: string
  category?: string
}

export type Look = 'studio' | 'rustic' | 'overhead' | 'moody' | 'fresh'

export type Draft = { id: number; url: string; file: File; look: Look }

/**
 * A photo studio for one item: pick a look (studio, rustic, overhead,
 * moody, fresh), add a word if you like, and the image model draws it.
 * While it works the frame breathes and says what it is doing; the photo
 * then develops out of a blur. Every draw stays on a strip below to
 * compare, and the one kept goes into the form like a picked file, saved
 * with the item.
 */
export function PhotoStudio(props: {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: StudioItem
  onUse: (file: File, url: string) => void
}) {
  const { open, onOpenChange } = props
  const f = usePhotoStudio(props)
  return (
    <Dialog open={open} onOpenChange={(next) => !f.drawing && onOpenChange(next)}>
      {/* Wide on a desk: the photo on one side, what shapes it beside it. Block flow, not the dialog's grid:
          a grid row under a capped height let the square stage spill over the lines below it */}
      <DialogContent className='block max-h-[92dvh] overflow-y-auto sm:max-w-lg md:max-w-[58rem]'>
        <DialogHeader className='mb-4'>
          <DialogTitle className='flex items-center gap-2'>
            <NinjaMark className='text-primary size-4' />
            {f.t('photoStudio')}
          </DialogTitle>
          <DialogDescription className='truncate'>{f.name || f.t('photoStudioHint')}</DialogDescription>
        </DialogHeader>

        <div className='grid gap-5 md:grid-cols-[minmax(0,1fr)_22rem]'>
          <div className='min-w-0 space-y-3'>
            {/* The stage: the look's surface while idle, a breathing frame while drawing, the photo developing */}
            <div
              className={cn('relative aspect-square w-full overflow-hidden rounded-xl border', !f.current && f.swatch)}
            >
              <AnimatePresence mode='popLayout'>
                {f.current && !f.drawing && (
                  <motion.img
                    key={f.current.id}
                    src={f.current.url}
                    alt=''
                    className='absolute inset-0 size-full object-cover'
                    initial={f.reduce ? { opacity: 0 } : { opacity: 0, scale: 1.08, filter: 'blur(24px)' }}
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    exit={{ opacity: 0 }}
                    transition={{
                      duration: f.reduce ? 0.2 : 1.1,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                )}
              </AnimatePresence>

              {f.drawing && (
                <div className={cn('absolute inset-0', f.swatch)}>
                  {!f.reduce && (
                    <>
                      <motion.div
                        aria-hidden
                        className='bg-primary/30 absolute size-2/3 rounded-full blur-3xl'
                        animate={{
                          x: ['-10%', '60%', '20%', '-10%'],
                          y: ['0%', '30%', '60%', '0%'],
                        }}
                        transition={{
                          duration: 6,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      />
                      <motion.div
                        aria-hidden
                        className='absolute size-1/2 rounded-full bg-amber-300/40 blur-3xl'
                        animate={{
                          x: ['70%', '10%', '50%', '70%'],
                          y: ['60%', '20%', '0%', '60%'],
                        }}
                        transition={{
                          duration: 7,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      />
                      {/* A sweep of light across, as a flash would */}
                      <motion.div
                        aria-hidden
                        className='absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent'
                        animate={{ x: ['-150%', '350%'] }}
                        transition={{
                          duration: 2.2,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          repeatDelay: 0.6,
                        }}
                      />
                    </>
                  )}
                  <div className='absolute inset-x-0 bottom-0 flex justify-center p-4'>
                    <AnimatePresence mode='wait'>
                      <motion.span
                        key={f.step}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className='bg-background/85 text-foreground rounded-full px-3 py-1 text-xs font-medium shadow-sm backdrop-blur'
                        role='status'
                      >
                        {f.t(STEPS[f.step])}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {/* From a photo: the owner's photo waits on the stage, or a way to take one */}
              {f.source === 'photo' &&
                !f.current &&
                !f.drawing &&
                (f.photo ? (
                  <>
                    <img src={f.photo.url} alt='' className='absolute inset-0 size-full object-cover' />
                    <div className='absolute inset-x-0 bottom-0 flex justify-center p-4'>
                      <span className='bg-background/85 rounded-full px-3 py-1 text-xs font-medium shadow-sm backdrop-blur'>
                        {f.t('studioPhotoReady')}
                      </span>
                    </div>
                  </>
                ) : (
                  <label className='absolute inset-0 grid cursor-pointer place-items-center p-6 text-center'>
                    <input
                      type='file'
                      accept='image/*'
                      className='sr-only'
                      onChange={(e) => f.pick(e.target.files?.[0])}
                    />
                    <span className='bg-background/85 flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-3 shadow-sm backdrop-blur'>
                      <Camera className='text-primary size-5' />
                      <span className='text-sm font-medium'>{f.t('studioPickPhoto')}</span>
                    </span>
                  </label>
                ))}

              {f.source === 'name' && !f.current && !f.drawing && (
                <div className='absolute inset-0 grid place-items-center p-6 text-center'>
                  <div className='bg-background/85 flex flex-col items-center gap-2 rounded-xl px-4 py-3 shadow-sm backdrop-blur'>
                    <Wand2 className='text-primary size-5' />
                    <span className='text-sm font-medium'>{f.t('studioIdle')}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Every draw, to compare and go back to */}
            {f.drafts.length > 1 && (
              <div className='-mx-1 flex gap-2 overflow-x-auto px-1 py-1'>
                {f.drafts.map((d) => (
                  <button
                    key={d.id}
                    type='button'
                    onClick={() => f.setShown(d.id)}
                    disabled={f.drawing}
                    aria-label={f.t(LOOKS.find((l) => l.value === d.look)!.key)}
                    className={cn(
                      'size-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all',
                      d.id === f.shown ? 'border-primary scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                    )}
                  >
                    <img src={d.url} alt='' className='size-full object-cover' />
                  </button>
                ))}
              </div>
            )}

            {f.source === 'photo' && f.photo && (
              <label className='text-primary inline-flex cursor-pointer items-center gap-1.5 self-start text-sm font-medium hover:underline'>
                <input
                  type='file'
                  accept='image/*'
                  className='sr-only'
                  disabled={f.drawing}
                  onChange={(e) => f.pick(e.target.files?.[0])}
                />
                <Camera className='size-4' />
                {f.t('studioChangePhoto')}
              </label>
            )}
          </div>

          <div className='flex min-w-0 flex-col gap-4'>
            {/* From its name, or from the owner's own photo (a branded can keeps its label) */}
            <div role='radiogroup' className='bg-muted grid grid-cols-2 rounded-full p-1'>
              {(['name', 'photo'] as const).map((s) => (
                <button
                  key={s}
                  type='button'
                  role='radio'
                  aria-checked={f.source === s}
                  disabled={f.drawing}
                  onClick={() => {
                    f.setSource(s)
                    f.setError(null)
                  }}
                  className={cn(
                    'flex h-9 items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors',
                    f.source === s
                      ? 'bg-background text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {s === 'photo' ? <Camera className='size-4' /> : <Wand2 className='size-4' />}
                  {f.t(s === 'photo' ? 'studioFromPhoto' : 'studioFromName')}
                </button>
              ))}
            </div>
            {f.source === 'photo' && (
              <p className='text-muted-foreground -mt-2 text-xs'>{f.t('studioFromPhotoHint')}</p>
            )}

            <div className='space-y-2'>
              <div>
                <span className='text-sm font-medium'>{f.t('studioLook')}</span>
                <p className='text-muted-foreground text-xs'>{f.t('studioLookHint')}</p>
              </div>
              {/* Two to a row, so the column is no taller than the photo beside it; what the chosen
                  look is reads under them */}
              <div className='grid grid-cols-2 gap-1.5'>
                {LOOKS.map((l) => (
                  <button
                    key={l.value}
                    type='button'
                    onClick={() => f.setLook(l.value)}
                    disabled={f.drawing}
                    aria-pressed={f.look === l.value}
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl border p-1.5 text-start text-sm transition-colors',
                      f.look === l.value
                        ? 'border-primary bg-primary/5 font-medium'
                        : 'hover:bg-muted/60 border-transparent'
                    )}
                  >
                    <span className={cn('relative size-9 shrink-0 rounded-full border shadow-xs', l.swatch)}>
                      {f.look === l.value && (
                        <Check className='bg-primary text-primary-foreground absolute -end-1 -top-1 size-4 rounded-full p-0.5' />
                      )}
                    </span>
                    <span className='min-w-0 truncate'>{f.t(l.key)}</span>
                  </button>
                ))}
              </div>
              <p className='text-muted-foreground text-xs' aria-live='polite'>
                {f.t(LOOKS.find((l) => l.value === f.look)!.hint)}
              </p>
            </div>

            <div className='space-y-1.5'>
              <label htmlFor='studio-note' className='text-sm font-medium'>
                {f.t('studioNote')}
              </label>
              {/* Room to say it in a sentence or two; Enter is a new line, Ctrl or Cmd with it draws */}
              <Textarea
                id='studio-note'
                rows={3}
                value={f.note}
                onChange={(e) => f.setNote(e.target.value.slice(0, 200))}
                placeholder={f.t('studioNotePlaceholder')}
                disabled={f.drawing}
                className='min-h-20 resize-none'
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !f.drawing && f.canDraw) {
                    e.preventDefault()
                    void f.draw()
                  }
                }}
              />
            </div>

            {f.error && <p className='text-destructive text-sm'>{f.error}</p>}

            <div className='flex flex-col-reverse gap-2 sm:flex-row md:mt-auto [&>button]:sm:flex-1'>
              <Button
                type='button'
                variant={f.current ? 'outline' : 'default'}
                disabled={f.drawing || !f.canDraw}
                onClick={() => void f.draw()}
              >
                <NinjaMark />
                {f.drawing
                  ? f.t('studioDrawing')
                  : f.current
                    ? f.t('studioDrawAgain')
                    : f.source === 'photo'
                      ? f.t('studioRestage')
                      : f.t('studioDraw')}
              </Button>
              {f.current && (
                <Button type='button' disabled={f.drawing} onClick={f.use}>
                  <Check />
                  {f.t('studioUse')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
