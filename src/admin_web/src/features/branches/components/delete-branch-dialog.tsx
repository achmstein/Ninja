import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type BranchResponse } from '@ninja/api/tenant'
import { useLocalized, useT } from '@/lib/i18n'
import { refusalOf } from '@/lib/refusal'
import { toast } from '@/lib/toast'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { deleteBranchMutation } from '../api/mutations'
import { listPlacesOptions } from '../api/queries'

/**
 * A branch made by mistake is deleted. Offered only for one that never
 * opened a shift (the server refuses any other); its tables and rooms are
 * looked for first, since they would be left without a branch.
 */
export function DeleteBranchDialog({
  branch,
  onOpenChange,
  onDeleted,
}: {
  branch: BranchResponse | null
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}) {
  const t = useT()
  const localized = useLocalized()
  const queryClient = useQueryClient()
  const [checking, setChecking] = useState(false)
  const remove = useMutation({
    ...deleteBranchMutation(),
    onSuccess: () => {
      toast.success(t('branchDeleted'))
      onDeleted()
      onOpenChange(false)
    },
    onError: (error) => toast.error(refusalOf(error) ?? t('somethingWentWrong')),
  })

  const confirm = async () => {
    if (!branch) return
    const id = Number(branch.id)
    setChecking(true)
    try {
      // Asked of that branch by name, and afresh: the answer decides a delete
      const places = await queryClient.fetchQuery({
        ...listPlacesOptions({ headers: { 'X-Branch-Id': String(id) } }),
        staleTime: 0,
      })
      if (places.length > 0) {
        toast.error(t('branchHasPlaces', { count: places.length }))
        return
      }
      remove.mutate({ path: { id } })
    } catch {
      toast.error(t('somethingWentWrong'))
    } finally {
      setChecking(false)
    }
  }

  return (
    <ConfirmDialog
      open={branch != null}
      onOpenChange={onOpenChange}
      destructive
      title={t('deleteBranchQuestion', { name: branch ? localized(branch.name) : '' })}
      desc={t('deleteBranchConsequence')}
      confirmText={t('deleteBranch')}
      isLoading={checking || remove.isPending}
      handleConfirm={confirm}
    />
  )
}
