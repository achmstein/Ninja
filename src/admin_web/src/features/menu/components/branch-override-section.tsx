import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type CatalogItemDto } from '@ninja/api/catalog'
import { Switch } from '@ninja/ui/switch'
import { useAllowedBranches } from '@ninja/web-core/branches'
import { allOf } from '@ninja/web-core/query-keys'
import { useBranchStore } from '@/stores/branch-store'
import { useT } from '@/lib/i18n'
import { formatEgp, toNumber } from '@/lib/money'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { SheetActions } from '@/components/entity-sheet'
import { Field, FieldGrid } from '@/components/field'
import { MoneyInput } from '@/components/unit-input'
import { removeBranchItemOverrideMutation, setBranchItemOverrideMutation } from '../api/mutations'
import { getBranchOverridesOptions, getBranchOverridesQueryKey, listItemsQueryKey } from '../api/queries'

/** The footer's Save sits outside the form and submits it by this id */
const FORM_ID = 'branch-override-form'

type BranchOverrideSectionProps = {
  item: CatalogItemDto
}

/**
 * The active branch's own price and offer for this item, on top of the
 * chain-wide values in the details form. Blank means "same as the menu".
 * Availability at the branch is the switch on the menu row, not here.
 */
export function BranchOverrideSection({ item }: BranchOverrideSectionProps) {
  const queryClient = useQueryClient()
  const branchId = useBranchStore((s) => s.branchId)
  const { branches } = useAllowedBranches()
  const branch = branches.find((b) => toNumber(b.id) === branchId)
  const catalogItemId = toNumber(item.id)
  const base = item.base ?? item

  const overrides = useQuery({
    ...getBranchOverridesOptions({
      path: { branchId: branchId ?? 0 },
    }),
    enabled: branchId != null,
  })
  const override = overrides.data?.find((o) => toNumber(o.catalogItemId) === catalogItemId)

  // Keyed on the override so a refetch resets the fields to the saved state
  const key = `${override?.id ?? 'none'}-${override?.priceOverride ?? ''}-${override?.offerPriceOverride ?? ''}-${override?.isOnOfferOverride ?? ''}`

  if (!branch) return null
  if (overrides.isLoading) return <Skeleton className='h-9 w-64' />

  return (
    <OverrideForm
      key={key}
      branchId={toNumber(branch.id)}
      catalogItemId={catalogItemId}
      basePrice={toNumber(base.price)}
      isAvailable={override?.isAvailable ?? item.isAvailable ?? true}
      initial={{
        price: override?.priceOverride != null ? String(toNumber(override.priceOverride)) : '',
        onOffer: override?.isOnOfferOverride ?? null,
        offerPrice: override?.offerPriceOverride != null ? String(toNumber(override.offerPriceOverride)) : '',
      }}
      hasOverride={
        !!override &&
        (override.priceOverride != null || override.offerPriceOverride != null || override.isOnOfferOverride != null)
      }
      onChanged={() =>
        Promise.all([
          queryClient.invalidateQueries({
            queryKey: allOf(getBranchOverridesQueryKey),
          }),
          queryClient.invalidateQueries({ queryKey: listItemsQueryKey() }),
        ])
      }
    />
  )
}

type OverrideFormProps = {
  branchId: number
  catalogItemId: number
  basePrice: number
  /** The branch's manual availability, carried through untouched */
  isAvailable: boolean
  initial: { price: string; onOffer: boolean | null; offerPrice: string }
  hasOverride: boolean
  onChanged: () => Promise<unknown>
}

function OverrideForm({
  branchId,
  catalogItemId,
  basePrice,
  isAvailable,
  initial,
  hasOverride,
  onChanged,
}: OverrideFormProps) {
  const t = useT()
  const [price, setPrice] = useState(initial.price)
  const [onOffer, setOnOffer] = useState(initial.onOffer === true)
  const [offerPrice, setOfferPrice] = useState(initial.offerPrice)

  // The branch's prices as they were before this change, sent again from the toast's Undo
  const path = { branchId, itemId: catalogItemId }
  const before = {
    isAvailable,
    priceOverride: initial.price.trim() === '' ? null : parseFloat(initial.price),
    isOnOfferOverride: initial.onOffer === true ? true : null,
    offerPriceOverride:
      initial.onOffer === true && initial.offerPrice.trim() !== '' ? parseFloat(initial.offerPrice) : null,
  }
  const putBackSet = useMutation({
    ...setBranchItemOverrideMutation(),
    onSuccess: async () => {
      await onChanged()
      toast.success(t('restored'))
    },
    onError: () => toast.error(t('failedToRestore')),
  })
  const putBackClear = useMutation({
    ...removeBranchItemOverrideMutation(),
    onSuccess: async () => {
      await onChanged()
      toast.success(t('restored'))
    },
    onError: () => toast.error(t('failedToRestore')),
  })
  const undo = {
    label: t('undo'),
    onClick: () => (hasOverride ? putBackSet.mutate({ path, body: before }) : putBackClear.mutate({ path })),
  }

  const setOverride = useMutation({
    ...setBranchItemOverrideMutation(),
    onSuccess: async () => {
      await onChanged()
      toast.success(t('branchPriceSaved'), { action: undo, duration: 10000 })
    },
    onError: () => toast.error(t('somethingWentWrong')),
  })
  const clearOverride = useMutation({
    ...removeBranchItemOverrideMutation(),
    onSuccess: async () => {
      await onChanged()
      toast.success(t('branchPriceCleared'), { action: undo, duration: 10000 })
    },
    onError: () => toast.error(t('somethingWentWrong')),
  })
  const isPending = setOverride.isPending || clearOverride.isPending || putBackSet.isPending || putBackClear.isPending

  const dirty = price !== initial.price || onOffer !== (initial.onOffer === true) || offerPrice !== initial.offerPrice

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedPrice = price.trim() === '' ? null : parseFloat(price)
    const parsedOffer = offerPrice.trim() === '' ? null : parseFloat(offerPrice)
    if (parsedPrice != null && !(parsedPrice >= 0)) return
    if (onOffer && !(parsedOffer != null && parsedOffer > 0)) {
      toast.error(t('offerPriceRequired'))
      return
    }
    setOverride.mutate({
      path: { branchId, itemId: catalogItemId },
      body: {
        isAvailable,
        priceOverride: parsedPrice,
        isOnOfferOverride: onOffer ? true : null,
        offerPriceOverride: onOffer ? parsedOffer : null,
      },
    })
  }

  return (
    <form id={FORM_ID} onSubmit={save}>
      <FieldGrid>
        <Field label={t('priceAtBranch')} htmlFor='override-price'>
          <MoneyInput
            id='override-price'
            type='number'
            step='0.01'
            min='0'
            placeholder={formatEgp(basePrice)}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </Field>
        <Field
          label={t('offerAtBranch')}
          htmlFor='override-offer'
          end={<Switch id='override-offer' checked={onOffer} onCheckedChange={setOnOffer} />}
        >
          <MoneyInput
            type='number'
            step='0.01'
            min='0'
            disabled={!onOffer}
            aria-label={t('offerPrice')}
            placeholder={t('offerPrice')}
            value={offerPrice}
            onChange={(e) => setOfferPrice(e.target.value)}
          />
        </Field>
      </FieldGrid>
      <SheetActions>
        {hasOverride && (
          <Button
            type='button'
            variant='ghost'
            size='sm'
            className='text-muted-foreground'
            disabled={isPending}
            onClick={() =>
              clearOverride.mutate({
                path: { branchId, itemId: catalogItemId },
              })
            }
          >
            {t('clearOverride')}
          </Button>
        )}
        <Button type='submit' form={FORM_ID} size='sm' disabled={!dirty || isPending}>
          {isPending && <Spinner />}
          {t('save')}
        </Button>
      </SheetActions>
    </form>
  )
}
