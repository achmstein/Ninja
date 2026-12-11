import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTable } from '@tanstack/react-table'
import { getRealmRoles } from '@/config/oidc-config'
import { ArchiveRestore, Pencil, Store, Trash2, UserPlus } from 'lucide-react'
import { useAuth } from 'react-oidc-context'
import { Switch } from '@ninja/ui/switch'
import { staffKey } from '@/api/keys'
import { useLocale, useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { createAppColumnHelper, DataTable, dataTableFeatures } from '@/components/data-table'
import { EntityAvatar } from '@/components/entity-avatar'
import { ErrorState } from '@/components/error-state'
import { Main } from '@/components/layout/main'
import { ListRow } from '@/components/list-row'
import { PageHeader } from '@/components/page-header'
import { RowActions } from '@/components/row-actions'
import { StatusChip } from '@/components/status-chip'
import { customersService, type Customer, getCustomerDisplayName } from '@/features/customers/public'
import { AddStaffDialog } from './components/add-staff-dialog'
import { EditStaffDialog } from './components/edit-staff-dialog'
import { ManageBranchesDialog } from './components/manage-branches-dialog'
import { RemovedStaffSheet } from './components/removed-staff-sheet'
import { staffError } from './staff-errors'

const columnHelper = createAppColumnHelper<Customer>()

// Owners first, then admins, then cashiers, kitchens and riders
const STAFF_ROLES = ['Owner', 'Admin', 'Cashier', 'Kitchen', 'Rider'] as const
const rank = (user: Customer) => STAFF_ROLES.findIndex((role) => (user.realmRoles ?? []).includes(role))

export function StaffManagement() {
  const t = useT()
  const locale = useLocale()
  const auth = useAuth()
  const queryClient = useQueryClient()
  const [addOpen, setAddOpen] = useState(false)
  const [branchesUser, setBranchesUser] = useState<Customer | null>(null)
  const [editUser, setEditUser] = useState<Customer | null>(null)
  // Switching an account off signs the person out everywhere at once: asked first (on is not)
  const [switchingOff, setSwitchingOff] = useState<Customer | null>(null)
  const [removing, setRemoving] = useState<Customer | null>(null)
  const [showRemoved, setShowRemoved] = useState(false)

  const isOwner = getRealmRoles(auth.user).includes('Owner')

  // Staff = users holding the Owner, Admin, Cashier, Kitchen or Rider realm role
  const staffQuery = useQuery({
    queryKey: staffKey(),
    queryFn: () =>
      customersService.getCustomers({
        role: 'Admin,Owner,Cashier,Kitchen,Rider',
        max: 200,
      }),
  })

  const staff = useMemo(() => [...(staffQuery.data ?? [])].sort((a, b) => rank(a) - rank(b)), [staffQuery.data])

  const toggleEnabled = useMutation({
    mutationFn: (userId: string) => customersService.toggleEnabled(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKey() })
      toast.success(t('accountUpdated'))
    },
    onError: () => toast.error(t('failedToUpdateAccount')),
  })

  const removeStaff = useMutation({
    mutationFn: (userId: string) => customersService.removeStaff(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: staffKey() })
      toast.success(t('staffRemoved'))
    },
    onError: (e) => {
      const why = staffError(e)
      toast.error(why && 'key' in why ? t(why.key) : t('failedToUpdateAccount'))
    },
  })

  const currentUserId = auth.user?.profile?.sub

  const roleLabel = (role: string) =>
    role === 'Owner'
      ? t('owner')
      : role === 'Admin'
        ? t('adminRole')
        : role === 'Kitchen'
          ? t('kitchenRole')
          : role === 'Rider'
            ? t('riderRole')
            : t('cashierRole')

  const rolesOf = (user: (typeof staff)[number]) =>
    STAFF_ROLES.filter((role) => (user.realmRoles ?? []).includes(role)).map(
      // A role is a label, not a state: no status colour (blue and green
      // said "scheduled" and "active" elsewhere). Rank is told by weight in
      // the admin's own slate: the owner solid, an admin outlined, the rest quiet
      (role) =>
        role === 'Owner' ? (
          <Badge key={role} className='rounded-full px-2'>
            {roleLabel(role)}
          </Badge>
        ) : (
          <StatusChip key={role} tone={role === 'Admin' ? 'outline' : 'muted'} dot={false}>
            {roleLabel(role)}
          </StatusChip>
        )
    )

  const enabledSwitch = (user: (typeof staff)[number]) => (
    <Switch
      checked={user.enabled}
      disabled={!isOwner || user.id === currentUserId || toggleEnabled.isPending}
      onCheckedChange={() => (user.enabled ? setSwitchingOff(user) : toggleEnabled.mutate(user.id))}
      aria-label={t('toggleAccountFor', { name: getCustomerDisplayName(user) })}
    />
  )

  // Owners hold every branch implicitly; Admins and Cashiers are assigned theirs.
  // Anyone's own details, an owner's too, are the owner's to change
  const actionsOf = (user: (typeof staff)[number]) => (
    <RowActions
      actions={[
        {
          label: t('edit'),
          icon: Pencil,
          hidden: !isOwner,
          onSelect: () => setEditUser(user),
        },
        {
          label: t('assignedBranches'),
          icon: Store,
          hidden: !isOwner || (user.realmRoles ?? []).includes('Owner'),
          onSelect: () => setBranchesUser(user),
        },
        {
          label: t('removeStaffAccount'),
          icon: Trash2,
          destructive: true,
          hidden: !isOwner || user.id === currentUserId,
          onSelect: () => setRemoving(user),
        },
      ]}
    />
  )

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor((row) => getCustomerDisplayName(row), {
          id: 'name',
          header: t('name'),
          cell: ({ row }) => (
            <div className={cn('flex items-center gap-3', !row.original.enabled && 'opacity-60')}>
              <EntityAvatar name={getCustomerDisplayName(row.original)} />
              <div className='flex min-w-0 flex-col leading-tight'>
                <span className='truncate font-medium'>{getCustomerDisplayName(row.original)}</span>
                {row.original.email && (
                  <span className='text-muted-foreground truncate text-xs'>{row.original.email}</span>
                )}
              </div>
            </div>
          ),
        }),
        columnHelper.display({
          id: 'roles',
          header: t('roles'),
          cell: ({ row }) => <div className='flex flex-wrap gap-1'>{rolesOf(row.original)}</div>,
        }),
        columnHelper.display({
          id: 'enabled',
          header: t('active'),
          cell: ({ row }) => enabledSwitch(row.original),
        }),
        columnHelper.display({
          id: 'actions',
          header: '',
          cell: ({ row }) => actionsOf(row.original),
          meta: { className: 'w-[48px]' },
        }),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isOwner, currentUserId, toggleEnabled.isPending, locale]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: staff,
    columns,
    getRowId: (row) => row.id,
    enableSorting: false,
    // No pager on this page: TanStack v9 would otherwise cap rows at 10
    initialState: {
      pagination: { pageIndex: 0, pageSize: Number.MAX_SAFE_INTEGER },
    },
  })

  return (
    <>
      <Main>
        <PageHeader
          title={t('staffAccounts')}
          actions={
            isOwner && (
              <>
                <Button size='sm' variant='outline' onClick={() => setShowRemoved(true)}>
                  <ArchiveRestore />
                  {t('removedStaffTitle')}
                </Button>
                <Button size='sm' onClick={() => setAddOpen(true)}>
                  <UserPlus />
                  {t('addStaff')}
                </Button>
              </>
            )
          }
        />

        {staffQuery.isError ? (
          <ErrorState error={staffQuery.error} onRetry={staffQuery.refetch} />
        ) : (
          <DataTable
            table={table}
            isLoading={staffQuery.isLoading}
            emptyMessage={t('noAdminsFound')}
            mobileRow={({ original: user }) => (
              <div className='flex items-center gap-2'>
                <ListRow
                  className={cn('flex-1', !user.enabled && 'opacity-60')}
                  leading={<EntityAvatar name={getCustomerDisplayName(user)} />}
                  title={getCustomerDisplayName(user)}
                  meta={rolesOf(user)}
                />
                {enabledSwitch(user)}
                {actionsOf(user)}
              </div>
            )}
          />
        )}
      </Main>

      {isOwner && <RemovedStaffSheet open={showRemoved} onOpenChange={setShowRemoved} />}
      <AddStaffDialog open={addOpen} onOpenChange={setAddOpen} />

      <EditStaffDialog
        user={editUser}
        isSelf={editUser?.id === currentUserId}
        onOpenChange={(open) => {
          if (!open) setEditUser(null)
        }}
      />

      <ManageBranchesDialog
        user={branchesUser}
        onOpenChange={(open) => {
          if (!open) setBranchesUser(null)
        }}
      />

      <ConfirmDialog
        open={removing != null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
        title={t('removeStaffQuestion', { name: removing ? getCustomerDisplayName(removing) : '' })}
        desc={t('removeStaffConsequence')}
        confirmText={t('remove')}
        destructive
        handleConfirm={() => {
          if (removing) removeStaff.mutate(removing.id)
          setRemoving(null)
        }}
      />

      <ConfirmDialog
        open={switchingOff != null}
        onOpenChange={(open) => {
          if (!open) setSwitchingOff(null)
        }}
        title={t('switchOffAccountQuestion', { name: switchingOff ? getCustomerDisplayName(switchingOff) : '' })}
        desc={t('switchOffAccountConsequence')}
        confirmText={t('switchOff')}
        destructive
        handleConfirm={() => {
          if (switchingOff) toggleEnabled.mutate(switchingOff.id)
          setSwitchingOff(null)
        }}
      />
    </>
  )
}
