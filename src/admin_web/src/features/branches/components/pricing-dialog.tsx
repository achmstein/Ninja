import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Receipt } from 'lucide-react'
import { type PricingView } from '@ninja/api/sales'
import { type BranchResponse } from '@ninja/api/tenant'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@ninja/ui/dialog'
import { allOf } from '@ninja/web-core/query-keys'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Field, FieldGrid, SwitchRow } from '@/components/field'
import { UnitInput } from '@/components/unit-input'
import { setBranchPricingMutation } from '../api/mutations'
import { getBranchPricingOptions, getBranchPricingQueryKey } from '../api/queries'

interface PricingDialogProps {
  branch: BranchResponse | null
  onOpenChange: (open: boolean) => void
}

const toPercent = (rate: number | string | undefined) => String(Math.round(Number(rate ?? 0) * 10000) / 100)

/**
 * How this branch's menu prices become the bill: VAT and whether it already
 * sits inside the prices, the service charge on what is served at tables
 * and rooms, and how much a cashier may take off a bill alone. Sales owns
 * these; they apply to tickets settled from now on and never touch a
 * printed receipt.
 */
export function PricingDialog({ branch, onOpenChange }: PricingDialogProps) {
  const t = useT()
  const branchId = Number(branch?.id ?? 0)

  const pricingQuery = useQuery({
    ...getBranchPricingOptions({
      path: { branchId },
    }),
    enabled: branch != null,
  })

  return (
    <Dialog open={branch != null} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <Receipt className='h-5 w-5' />
            {t('receiptPricing')}
          </DialogTitle>
        </DialogHeader>
        {/* The form starts from what is saved, so it only mounts once that is known */}
        {pricingQuery.data ? (
          <PricingForm
            key={branchId}
            branchId={branchId}
            pricing={pricingQuery.data}
            onClose={() => onOpenChange(false)}
          />
        ) : (
          <div className='space-y-4 py-2'>
            <Skeleton className='h-9' />
            <Skeleton className='h-9' />
            <Skeleton className='h-9' />
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function PricingForm({ branchId, pricing, onClose }: { branchId: number; pricing: PricingView; onClose: () => void }) {
  const t = useT()
  const queryClient = useQueryClient()
  const [vat, setVat] = useState(toPercent(pricing.vatRate))
  const [includesVat, setIncludesVat] = useState(pricing.pricesIncludeVat !== false)
  const [service, setService] = useState(toPercent(pricing.serviceChargeRate))
  const [cap, setCap] = useState(toPercent(pricing.maxCashierDiscountRate))

  const save = useMutation({
    ...setBranchPricingMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: allOf(getBranchPricingQueryKey) })
      toast.success(t('pricingSaved'))
      onClose()
    },
    onError: () => toast.error(t('failedToSavePricing')),
  })

  const submit = () =>
    save.mutate({
      path: { branchId },
      body: {
        vatRate: Number(vat) / 100,
        pricesIncludeVat: includesVat,
        serviceChargeRate: Number(service) / 100,
        maxCashierDiscountRate: Number(cap) / 100,
      },
    })

  return (
    <>
      <div className='space-y-4 py-2'>
        <FieldGrid>
          <Field label={t('vatRatePercent')} htmlFor='vat-rate'>
            <UnitInput
              unit='%'
              id='vat-rate'
              type='number'
              inputMode='decimal'
              min={0}
              max={100}
              step='0.5'
              value={vat}
              onChange={(e) => setVat(e.target.value)}
            />
          </Field>
          <Field label={t('serviceChargePercent')} htmlFor='service-rate'>
            <UnitInput
              unit='%'
              id='service-rate'
              type='number'
              inputMode='decimal'
              min={0}
              max={100}
              step='0.5'
              value={service}
              onChange={(e) => setService(e.target.value)}
            />
          </Field>
        </FieldGrid>

        <SwitchRow title={t('pricesIncludeVat')} checked={includesVat} onCheckedChange={setIncludesVat} />

        <Field label={t('cashierDiscountCap')} htmlFor='cashier-discount-cap'>
          <UnitInput
            unit='%'
            id='cashier-discount-cap'
            type='number'
            inputMode='decimal'
            min={0}
            max={100}
            step='1'
            value={cap}
            onChange={(e) => setCap(e.target.value)}
          />
        </Field>
      </div>

      <DialogFooter>
        <Button type='button' variant='outline' onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button onClick={submit} disabled={save.isPending}>
          {save.isPending && <Spinner />}
          {t('save')}
        </Button>
      </DialogFooter>
    </>
  )
}
