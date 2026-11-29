import { lazy, Suspense, useState } from 'react'
import { useController, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Bike, PenLine } from 'lucide-react'
import { type BranchResponse } from '@ninja/api/tenant'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { Input } from '@ninja/ui/input'
import { useCurrencyLabel } from '@/lib/currency'
import { useT } from '@/lib/i18n'
import { areaOf, areaProblem, areaToApi, type AreaProblem, type DeliveryArea } from '@/lib/maps'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Field, FieldGrid } from '@/components/field'
import { StatusChip } from '@/components/status-chip'
import { updateBranchMutation } from '../api/mutations'
import { getAllBranchesQueryKey, getBranchesQueryKey } from '../api/queries'
import {
  deliverySettingsSchema,
  parseDeliverySettings,
  stopsDelivering,
  type DeliverySettings,
  type DeliverySettingsInput,
} from '../delivery-settings'
import { Waiting } from './branch-map'

/** The map the area is drawn on, with terra-draw and the map library, in a chunk of its own */
const DeliveryAreaMap = lazy(() => import('./delivery-area-map'))

const AREA_PROBLEM_TEXT = {
  tooFew: 'deliveryAreaTooFew',
  tooMany: 'deliveryAreaTooMany',
  crosses: 'deliveryAreaCrosses',
  tooFar: 'deliveryAreaTooFar',
} as const satisfies Record<AreaProblem, string>

interface DeliveryDialogProps {
  branch: BranchResponse | null
  onOpenChange: (open: boolean) => void
}

const asText = (value: number | string | null | undefined) =>
  value == null || Number(value) === 0 ? '' : String(Number(value))

/**
 * How far this branch's riders go and what a delivery asks: one radius
 * from where the branch is on the map, or an area drawn on the map round
 * the streets they reach (which, drawn, decides instead of the radius); one
 * fee wherever it goes, and the least the items must come to. Saved with the
 * branch, through the same call its edit form makes.
 */
export function DeliveryDialog({ branch, onOpenChange }: DeliveryDialogProps) {
  const t = useT()

  return (
    <Dialog open={branch != null} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <Bike className='h-5 w-5' />
            {t('deliverySettings')}
          </DialogTitle>
        </DialogHeader>
        {branch && <DeliveryForm key={String(branch.id)} branch={branch} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function DeliveryForm({ branch, onClose }: { branch: BranchResponse; onClose: () => void }) {
  const t = useT()
  const currency = useCurrencyLabel()
  const queryClient = useQueryClient()
  // The three typed amounts are the form (delivery-settings.ts says what each may be); what is wrong
  // shows once Save is tried, and from then on as it is typed
  const form = useForm<DeliverySettingsInput, unknown, DeliverySettings>({
    resolver: zodResolver(deliverySettingsSchema),
    defaultValues: {
      radius: asText(branch.deliveryRadiusKm),
      fee: asText(branch.deliveryFee),
      minimum: asText(branch.deliveryMinimumOrder),
    },
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  })
  const errors = {
    radius: !!form.formState.errors.radius,
    fee: !!form.formState.errors.fee,
    minimum: !!form.formState.errors.minimum,
  }
  // The radius can be greyed out under a drawn area; a controller keeps its value in the form all the same
  const radius = useController({ control: form.control, name: 'radius' })
  const [area, setArea] = useState<DeliveryArea | null>(() => areaOf(branch.deliveryArea))
  const [drawingArea, setDrawingArea] = useState(false)
  // Clearing the radius of a branch that delivers stops it: asked once more
  const [confirming, setConfirming] = useState(false)

  // As typed, for the circle the map draws
  const parsed = parseDeliverySettings(form.watch())
  const centre =
    branch.latitude != null && branch.longitude != null
      ? { lat: Number(branch.latitude), lng: Number(branch.longitude) }
      : null
  const problem = area && centre ? areaProblem(area, centre) : null

  const save = useMutation({
    ...updateBranchMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getAllBranchesQueryKey() })
      queryClient.invalidateQueries({ queryKey: getBranchesQueryKey() })
      toast.success(t('branchUpdatedSuccess'))
      onClose()
    },
    onError: () => toast.error(t('failedToSaveBranch')),
  })

  const submit = form.handleSubmit((value) => {
    if (problem) return
    if (!confirming && stopsDelivering(branch.isDeliveryEnabled, value, area != null)) {
      setConfirming(true)
      return
    }
    send(value)
  })

  // The branch goes back as it is, with only how it delivers changed
  const send = (value: DeliverySettings) =>
    save.mutate({
      path: { id: Number(branch.id) },
      body: {
        name: branch.name,
        address: branch.address,
        phone: branch.phone,
        taxNumber: branch.taxNumber,
        receiptFooter: branch.receiptFooter,
        isActive: branch.isActive,
        displayOrder: branch.displayOrder,
        dayStartTime: branch.dayStartTime,
        deliveryRadiusKm: value.radius,
        deliveryFee: value.fee,
        deliveryMinimumOrder: value.minimum,
        // Empty takes a drawn area away
        deliveryArea: areaToApi(area),
      },
    })

  return (
    <>
      <div className='space-y-4 py-2'>
        {/* A drawn area decides where the branch delivers: the distance is greyed out and says
            so where it is read, not behind the hint, and comes back when the area is removed */}
        <Field
          label={t('deliveryRadiusKm')}
          htmlFor='delivery-radius'
          hint={area ? undefined : t('deliveryRadiusHint')}
          end={
            area ? (
              <StatusChip tone='muted' dot={false}>
                {t('deliveryRadiusNotUsed')}
              </StatusChip>
            ) : undefined
          }
          error={errors.radius ? <span id='delivery-radius-error'>{t('deliveryRadiusInvalid')}</span> : undefined}
        >
          <Input
            id='delivery-radius'
            type='number'
            inputMode='decimal'
            min={0}
            max={100}
            step='0.5'
            ref={radius.field.ref}
            name={radius.field.name}
            value={radius.field.value}
            onBlur={radius.field.onBlur}
            // Still open when it holds something unreadable, so it can be put right
            disabled={area != null && !errors.radius}
            aria-invalid={errors.radius || undefined}
            aria-describedby={errors.radius ? 'delivery-radius-error' : area ? 'delivery-radius-unused' : undefined}
            onChange={(e) => {
              radius.field.onChange(e.target.value)
              setConfirming(false)
            }}
          />
          {area && (
            <p id='delivery-radius-unused' className='text-muted-foreground text-xs'>
              {t('deliveryRadiusUnusedHint')}
            </p>
          )}
        </Field>
        <div className='space-y-2'>
          <div className='flex items-center justify-between gap-2'>
            <span className='text-sm font-medium'>{t('deliveryAreaTitle')}</span>
            {area && !drawingArea && (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={() => {
                  setArea(null)
                  setConfirming(false)
                }}
              >
                {t('deliveryAreaRemove')}
              </Button>
            )}
          </div>
          {!centre ? (
            <p className='text-muted-foreground text-xs'>{t('deliveryAreaNeedsLocation')}</p>
          ) : drawingArea ? (
            <Suspense
              fallback={
                <div className='bg-muted relative h-64 rounded-lg border'>
                  <Waiting />
                </div>
              }
            >
              <DeliveryAreaMap
                centre={centre}
                radiusKm={parsed.ok ? parsed.value.radius : 0}
                initial={area}
                onChange={(next) => {
                  setArea(next)
                  setConfirming(false)
                }}
              />
            </Suspense>
          ) : (
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <p className='text-muted-foreground text-xs'>
                {area ? t('deliveryAreaDrawn', { n: area.length }) : t('deliveryAreaNone')}
              </p>
              <Button type='button' variant='outline' size='sm' onClick={() => setDrawingArea(true)}>
                <PenLine />
                {area ? t('deliveryAreaEdit') : t('deliveryAreaDraw')}
              </Button>
            </div>
          )}
          {problem && (
            <p role='alert' className='text-destructive text-sm'>
              {t(AREA_PROBLEM_TEXT[problem])}
            </p>
          )}
        </div>
        <FieldGrid>
          <Field
            label={`${t('deliveryFee')} (${currency})`}
            htmlFor='delivery-fee'
            error={errors.fee ? <span id='delivery-fee-error'>{t('deliveryAmountInvalid')}</span> : undefined}
          >
            <Input
              id='delivery-fee'
              type='number'
              inputMode='decimal'
              min={0}
              step='1'
              placeholder='0'
              {...form.register('fee')}
              aria-invalid={errors.fee || undefined}
              aria-describedby={errors.fee ? 'delivery-fee-error' : undefined}
            />
          </Field>
          <Field
            label={`${t('deliveryMinimumOrder')} (${currency})`}
            htmlFor='delivery-minimum'
            error={errors.minimum ? <span id='delivery-minimum-error'>{t('deliveryAmountInvalid')}</span> : undefined}
          >
            <Input
              id='delivery-minimum'
              type='number'
              inputMode='decimal'
              min={0}
              step='1'
              placeholder='0'
              {...form.register('minimum')}
              aria-invalid={errors.minimum || undefined}
              aria-describedby={errors.minimum ? 'delivery-minimum-error' : undefined}
            />
          </Field>
        </FieldGrid>
        {confirming && (
          <p role='alert' className='rounded-md bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400'>
            {t('deliveryClearRadiusConfirm')}
          </p>
        )}
      </div>

      <DialogFooter>
        <Button type='button' variant='outline' onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button
          onClick={() => void submit()}
          disabled={save.isPending}
          variant={confirming ? 'destructive' : 'default'}
        >
          {save.isPending && <Spinner />}
          {confirming ? t('deliveryStopDelivering') : t('save')}
        </Button>
      </DialogFooter>
    </>
  )
}
