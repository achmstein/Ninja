import { useEffect, useRef, useState } from 'react'
import * as ScreenPrimitive from '@radix-ui/react-dialog'
import { useNavigate } from '@tanstack/react-router'
import jsQR from 'jsqr'
import { ArrowLeft, CameraOff, QrCode, ScanLine } from 'lucide-react'
import { useActivePlace } from '@/stores/place-store'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { useActiveStay } from '../stays'

/**
 * The table's id in a scanned code, when the code is one of this business's
 * place links (https://{customer host}/p/{id}); null for anything else. A
 * link to another business, or any other page, is not a table here.
 */
export function placeIdFromCode(text: string, origin: string): number | null {
  let url: URL
  try {
    url = new URL(text.trim())
  } catch {
    return null
  }
  if (url.origin !== origin) return null
  const match = /^\/p\/(\d+)\/?$/.exec(url.pathname)
  return match ? Number(match[1]) : null
}

type Detector = { detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>> }

/** The browser's own QR reader where there is one (Android's Chrome); iOS has none, so jsQR reads the frames. */
function nativeDetector(): Detector | null {
  const Ctor = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector
  try {
    return Ctor ? new Ctor({ formats: ['qr_code'] }) : null
  } catch {
    return null
  }
}

/**
 * Scans a table's code with the camera, in the app, on the whole screen. The phone's own camera
 * opens a scanned link in the browser, which an app installed to the home
 * screen is not (on an iPhone it does not even share its storage), so a
 * guest in the installed app had no way to their table. A code that is one
 * of this business's place links goes where the link would: /p/{id}.
 */
export function TableScanner({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useT()
  const navigate = useNavigate()
  const video = useRef<HTMLVideoElement>(null)
  const [blocked, setBlocked] = useState(false)
  // Each opening starts afresh: reset while rendering, not in the effect
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setBlocked(false)
  }
  // No camera API at all (an old browser, or not a secure page)
  const unsupported = typeof navigator !== 'undefined' && !navigator.mediaDevices

  useEffect(() => {
    if (!open || unsupported) return
    let stream: MediaStream | null = null
    let frame = 0
    let stopped = false
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })
    const detector = nativeDetector()
    // A code that is not a table here says so once, not on every frame
    let refused = ''

    const found = (text: string) => {
      const id = placeIdFromCode(text, window.location.origin)
      if (id == null) {
        if (refused !== text) toast.error(t('invalidQrCode'))
        refused = text
        return false
      }
      stopped = true
      onOpenChange(false)
      navigate({ to: '/p/$placeId', params: { placeId: String(id) } })
      return true
    }

    const read = async () => {
      if (stopped) return
      const el = video.current
      if (el && el.readyState >= el.HAVE_ENOUGH_DATA && el.videoWidth > 0) {
        try {
          if (detector) {
            const codes = await detector.detect(el)
            if (codes.some((c) => found(c.rawValue))) return
          } else if (context) {
            // A smaller copy is plenty for a code held up to the camera, and far quicker to read
            const scale = Math.min(1, 640 / el.videoWidth)
            canvas.width = Math.round(el.videoWidth * scale)
            canvas.height = Math.round(el.videoHeight * scale)
            context.drawImage(el, 0, 0, canvas.width, canvas.height)
            const image = context.getImageData(0, 0, canvas.width, canvas.height)
            const code = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' })
            if (code && found(code.data)) return
          }
        } catch {
          // A frame that could not be read; the next one will do
        }
      }
      frame = requestAnimationFrame(() => void read())
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((s) => {
        if (stopped) {
          s.getTracks().forEach((track) => track.stop())
          return
        }
        stream = s
        const el = video.current
        if (!el) return
        el.srcObject = s
        void el.play().catch(() => {})
        frame = requestAnimationFrame(() => void read())
      })
      .catch(() => setBlocked(true))

    return () => {
      stopped = true
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach((track) => track.stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  return (
    // The camera alone, the whole screen, as the map is for a pin: one thing to do, and all the room
    // for it. Its own layer, over a sheet if one is open, never a small box inside another
    <ScreenPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <ScreenPrimitive.Portal>
        <ScreenPrimitive.Content className='dark fixed inset-0 z-[100] flex flex-col bg-black text-white outline-none'>
          <div className='relative min-h-0 flex-1'>
            {blocked || unsupported ? (
              <div className='text-note absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center text-white/70'>
                <CameraOff className='size-9' />
                {t('cameraBlocked')}
              </div>
            ) : (
              <>
                {/* muted and playsInline: iOS plays a camera stream only inline and silent */}
                <video ref={video} muted playsInline autoPlay className='absolute inset-0 size-full object-cover' />
                {/* Where to hold the code: a square in the middle, the rest dimmed */}
                <div
                  aria-hidden
                  className='pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[min(68vw,18rem)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border-2 border-white/85 shadow-[0_0_0_100vmax_rgb(0_0_0/0.45)]'
                />
              </>
            )}
            <button
              type='button'
              onClick={() => onOpenChange(false)}
              aria-label={t('back')}
              className='absolute start-4 top-[max(1rem,env(safe-area-inset-top))] grid size-11 place-items-center rounded-full bg-black/45 backdrop-blur-sm transition-transform active:scale-95'
            >
              <ArrowLeft className='size-5 rtl:rotate-180' />
            </button>
            <div className='absolute inset-x-0 bottom-0 flex flex-col items-center gap-1 bg-gradient-to-t from-black/80 to-transparent px-6 pt-16 pb-[max(2rem,env(safe-area-inset-bottom))] text-center'>
              <ScreenPrimitive.Title className='text-headline font-bold'>{t('ninjaScanCode')}</ScreenPrimitive.Title>
              <ScreenPrimitive.Description className='text-note text-white/75'>
                {t('ninjaScanCodeHint')}
              </ScreenPrimitive.Description>
            </div>
          </div>
        </ScreenPrimitive.Content>
      </ScreenPrimitive.Portal>
    </ScreenPrimitive.Root>
  )
}

/** The button that opens the scanner, for wherever the customer is told to scan their table. */
export function ScanTableButton({ className }: { className?: string }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size='lg' className={className} onClick={() => setOpen(true)}>
        <QrCode className='h-4 w-4' />
        {t('scanTable')}
      </Button>
      <TableScanner open={open} onOpenChange={setOpen} />
    </>
  )
}

/**
 * The way in from anywhere while the customer is at no place: a round
 * button in the top bar's corner that opens the scanner. A table's code
 * puts them at the table, a room's opens its sheet on the Book tab (to
 * start the clock or join it). Once they are somewhere the dock's row says
 * so, and the button goes.
 */
export function ScanCodeButton() {
  const t = useT()
  const [open, setOpen] = useState(false)
  const place = useActivePlace()
  const stay = useActiveStay()
  if (place || stay) return null
  return (
    <>
      <button
        type='button'
        aria-label={t('ninjaScanCode')}
        onClick={() => setOpen(true)}
        className='bg-muted/80 active:bg-muted grid size-10 place-items-center rounded-full transition-colors'
      >
        <ScanLine className='size-5' />
      </button>
      <TableScanner open={open} onOpenChange={setOpen} />
    </>
  )
}
