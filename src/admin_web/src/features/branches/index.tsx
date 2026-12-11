import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, ChefHat, Pencil, Plus, Power, Receipt, Search, Trash2 } from 'lucide-react'
import { type BranchResponse } from '@ninja/api/tenant'
import { useFeatures } from '@/lib/brand'
import { useLocalized, useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/page-header'
import { RowActions } from '@/components/row-actions'
import { SearchInput } from '@/components/unit-input'
import { updateBranchMutation, updateBranchSettingsMutation } from './api/mutations'
import { getAllBranchesOptions, getAllBranchesQueryKey, getBranchesQueryKey } from './api/queries'
import { BranchSheet, type BranchSetting } from './branch-sheet'
import { BranchDialog } from './components/branch-dialog'
import { DeleteBranchDialog } from './components/delete-branch-dialog'
import { DeliveryDialog } from './components/delivery-dialog'
import { DeliveryZonesDialog } from './components/delivery-zones-dialog'
import { KitchenDialog } from './components/kitchen-dialog'
import { PricingDialog } from './components/pricing-dialog'
import { BranchRow, ListSkeleton } from './index-parts'

type Filter = 'all' | 'active' | 'inactive'

/** Search and filters appear once the list is long enough to need them */
const MANY = 4

export function BranchesManagement() {
  const t = useT()
  const features = useFeatures()
  const localized = useLocalized()
  const queryClient = useQueryClient()

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  // The open branch by id, so its sheet follows every save
  const [openId, setOpenId] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingBranch, setEditingBranch] = useState<BranchResponse | null>(null)
  const [pricingBranch, setPricingBranch] = useState<BranchResponse | null>(null)
  const [deliveryBranch, setDeliveryBranch] = useState<BranchResponse | null>(null)
  const [zonesBranch, setZonesBranch] = useState<BranchResponse | null>(null)
  const [kitchenBranch, setKitchenBranch] = useState<BranchResponse | null>(null)
  const [deactivating, setDeactivating] = useState<BranchResponse | null>(null)
  const [deleting, setDeleting] = useState<BranchResponse | null>(null)

  const branchesQuery = useQuery(getAllBranchesOptions())
  const { data: branches = [], isLoading } = branchesQuery
  const openBranch = branches.find((b) => String(b.id) === openId) ?? null

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: getAllBranchesQueryKey() })
    queryClient.invalidateQueries({ queryKey: getBranchesQueryKey() })
  }

  const updateSettings = useMutation({
    ...updateBranchSettingsMutation(),
    onSuccess: () => {
      refresh()
      toast.success(t('branchUpdatedSuccess'))
    },
    onError: () => toast.error(t('failedToSaveBranch')),
  })

  // Activating or deactivating sends the branch back as it is, with only
  // its state changed: the same call its edit form makes
  const updateBranch = useMutation({
    ...updateBranchMutation(),
    onSuccess: () => {
      refresh()
      setDeactivating(null)
      toast.success(t('branchUpdatedSuccess'))
    },
    onError: () => toast.error(t('failedToSaveBranch')),
  })

  const toggleSetting = (branch: BranchResponse, setting: BranchSetting, value: boolean) =>
    updateSettings.mutate({
      path: { branchId: Number(branch.id) },
      body: { [setting]: value },
    })

  const setActive = (branch: BranchResponse, isActive: boolean) =>
    updateBranch.mutate({
      path: { id: Number(branch.id) },
      body: {
        name: branch.name,
        address: branch.address,
        phone: branch.phone,
        taxNumber: branch.taxNumber,
        receiptFooter: branch.receiptFooter,
        isActive,
        displayOrder: branch.displayOrder,
        dayStartTime: branch.dayStartTime,
        isOrderingEnabled: branch.isOrderingEnabled,
        isReservationsEnabled: branch.isReservationsEnabled,
      },
    })

  const askActive = (branch: BranchResponse, isActive: boolean) =>
    isActive ? setActive(branch, true) : setDeactivating(branch)

  const edit = (branch: BranchResponse | null) => {
    setEditingBranch(branch)
    setDialogOpen(true)
  }

  const open = (branch: BranchResponse) => {
    setOpenId(String(branch.id))
    setSheetOpen(true)
  }

  const counts = {
    all: branches.length,
    active: branches.filter((b) => b.isActive).length,
    inactive: branches.filter((b) => !b.isActive).length,
  }

  // The filters show only while some branch is inactive; once none is, all
  const by: Filter = counts.inactive > 0 ? filter : 'all'

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return branches.filter((b) => {
      if (by === 'active' && !b.isActive) return false
      if (by === 'inactive' && b.isActive) return false
      if (!q) return true
      return [b.name?.en, b.name?.ar, b.address?.en, b.address?.ar, b.phone].some((text) =>
        text?.toLowerCase().includes(q)
      )
    })
  }, [branches, by, query])

  const filtered = query.trim() !== '' || by !== 'all'
  const clearFilters = () => {
    setQuery('')
    setFilter('all')
  }

  return (
    <>
      <Main>
        <PageHeader
          title={t('branches')}
          description={t('branchesDescription')}
          actions={
            <Button size='sm' onClick={() => edit(null)}>
              <Plus />
              {t('createBranch')}
            </Button>
          }
        />

        {branchesQuery.isError ? (
          <ErrorState error={branchesQuery.error} onRetry={branchesQuery.refetch} />
        ) : isLoading ? (
          <ListSkeleton />
        ) : branches.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={t('noBranchesYet')}
            description={t('noBranchesYetHint')}
            action={
              <Button onClick={() => edit(null)}>
                <Plus />
                {t('createBranch')}
              </Button>
            }
          />
        ) : (
          <div className='grid gap-3'>
            {branches.length >= MANY && (
              <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
                <SearchInput
                  className='sm:w-72'
                  type='search'
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('searchBranchesPlaceholder')}
                />
                {counts.inactive > 0 && (
                  <div className='flex flex-wrap gap-1'>
                    {(['all', 'active', 'inactive'] as const).map((f) => (
                      <Button
                        key={f}
                        variant={by === f ? 'secondary' : 'ghost'}
                        size='sm'
                        aria-pressed={by === f}
                        onClick={() => setFilter(f)}
                      >
                        {t(f)}
                        <span className='text-muted-foreground ms-1.5 tabular-nums'>{counts[f]}</span>
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {shown.length === 0 ? (
              <EmptyState
                icon={Search}
                title={t('noBranchesFound')}
                action={
                  filtered && (
                    <Button variant='outline' onClick={clearFilters}>
                      {t('clearFilters')}
                    </Button>
                  )
                }
              />
            ) : (
              <ul className='bg-card divide-border/60 divide-y overflow-hidden rounded-xl shadow-sm'>
                {shown.map((branch) => (
                  <li key={String(branch.id)}>
                    <BranchRow
                      branch={branch}
                      onOpen={() => open(branch)}
                      actions={
                        <RowActions
                          actions={[
                            {
                              label: t('editBranch'),
                              icon: Pencil,
                              onSelect: () => edit(branch),
                            },
                            {
                              label: t('kitchenStations'),
                              icon: ChefHat,
                              onSelect: () => setKitchenBranch(branch),
                              hidden: !features.kds,
                            },
                            {
                              label: t('receiptPricing'),
                              icon: Receipt,
                              onSelect: () => setPricingBranch(branch),
                            },
                            branch.isActive
                              ? {
                                  label: t('deactivateBranch'),
                                  icon: Power,
                                  destructive: true,
                                  onSelect: () => askActive(branch, false),
                                }
                              : {
                                  label: t('activateBranch'),
                                  icon: Power,
                                  disabled: updateBranch.isPending,
                                  onSelect: () => askActive(branch, true),
                                },
                            {
                              // Made by mistake: it never opened a shift
                              label: t('deleteBranch'),
                              icon: Trash2,
                              destructive: true,
                              hidden: Boolean(branch.hasOpened) || branches.length < 2,
                              onSelect: () => setDeleting(branch),
                            },
                          ]}
                        />
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Main>

      <BranchSheet
        open={sheetOpen && openBranch != null}
        branch={openBranch}
        onOpenChange={setSheetOpen}
        savingSettings={updateSettings.isPending}
        onToggle={(setting, value) => openBranch && toggleSetting(openBranch, setting, value)}
        onEdit={() => openBranch && edit(openBranch)}
        onKitchen={() => openBranch && setKitchenBranch(openBranch)}
        onPricing={() => openBranch && setPricingBranch(openBranch)}
        onDelivery={() => openBranch && setDeliveryBranch(openBranch)}
        onZones={() => openBranch && setZonesBranch(openBranch)}
        onSetActive={(active) => openBranch && askActive(openBranch, active)}
      />

      <ConfirmDialog
        open={deactivating != null}
        onOpenChange={(o) => {
          if (!o) setDeactivating(null)
        }}
        title={t('deactivateBranchConfirm', {
          name: deactivating ? localized(deactivating.name) : '',
        })}
        desc={t('deactivateBranchHint')}
        confirmText={t('deactivateBranch')}
        destructive
        isLoading={updateBranch.isPending}
        handleConfirm={() => deactivating && setActive(deactivating, false)}
      />

      <DeleteBranchDialog
        branch={deleting}
        onOpenChange={(o) => {
          if (!o) setDeleting(null)
        }}
        onDeleted={refresh}
      />

      <KitchenDialog
        branch={kitchenBranch}
        onOpenChange={(o) => {
          if (!o) setKitchenBranch(null)
        }}
      />

      <DeliveryDialog
        branch={deliveryBranch}
        onOpenChange={(o) => {
          if (!o) setDeliveryBranch(null)
        }}
      />

      <DeliveryZonesDialog
        branch={zonesBranch}
        onOpenChange={(o) => {
          if (!o) setZonesBranch(null)
        }}
      />

      <PricingDialog
        branch={pricingBranch}
        onOpenChange={(o) => {
          if (!o) setPricingBranch(null)
        }}
      />

      <BranchDialog
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o)
          if (!o) setEditingBranch(null)
        }}
        branch={editingBranch}
      />
    </>
  )
}
