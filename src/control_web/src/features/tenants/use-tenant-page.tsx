import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useT } from '@/lib/i18n'
import { problemDetail } from '@/lib/problem'
import { isBusy, tenantStatus } from '@/lib/tenant'
import { toast } from '@/lib/toast'
import {
  bringBackTenantMutation,
  convertTenantMutation,
  destroyTenantMutation,
  forgetTenantMutation,
  dismissTenantErrorMutation,
  extendDemoMutation,
  fillDemoDataMutation,
  generateItemPhotosMutation,
  impersonateOwnerMutation,
  provisionTenantMutation,
  resendWelcomeEmailMutation,
  resumeTenantMutation,
  rollbackTenantMutation,
  moveTenantMutation,
  secureTenantMutation,
  startTenantMutation,
  stopTenantMutation,
  upgradeTenantMutation,
} from './api/mutations'
import { getTenantOptions, getTenantQueryKey, listTenantsQueryKey, listNodesOptions } from './api/queries'
import { OpenDialog, TenantTab } from './tenant-page'

/** The tenant page's state: the tenant, the dialog open, the running jobs and the actions on the stack */
export function useTenantPage({ slug }: { slug: string; tab: TenantTab }) {
  const t = useT()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const query = useQuery({
    ...getTenantOptions({ path: { slug } }),
    // While the stack moves, and while a job waits to move it: an upgrade is
    // Running when queued, Upgrading a few seconds later and Running again
    // twenty seconds after that; polling on the status alone shows none of it
    refetchInterval: (q) => {
      const d = q.state.data
      return d && (isBusy(tenantStatus(d.status)) || d.jobs.length > 0) ? 3_000 : false
    },
  })

  const [dialog, setDialog] = useState<OpenDialog>(null)

  const tenantKey = getTenantQueryKey({ path: { slug } })
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: tenantKey })
    queryClient.invalidateQueries({ queryKey: listTenantsQueryKey() })
  }
  const queued = () => {
    toast.success(t('actionQueued'))
    setDialog(null)
    refresh()
  }
  const failed = (e: unknown) => toast.error(problemDetail(e) || t('somethingWentWrong'))

  const provision = useMutation({ ...provisionTenantMutation(), onSuccess: queued, onError: failed })
  const stop = useMutation({ ...stopTenantMutation(), onSuccess: queued, onError: failed })
  const start = useMutation({ ...startTenantMutation(), onSuccess: queued, onError: failed })
  const upgrade = useMutation({ ...upgradeTenantMutation(), onSuccess: queued, onError: failed })
  const secure = useMutation({ ...secureTenantMutation(), onSuccess: queued, onError: failed })
  const resume = useMutation({ ...resumeTenantMutation(), onSuccess: queued, onError: failed })
  const rollback = useMutation({ ...rollbackTenantMutation(), onSuccess: queued, onError: failed })
  const move = useMutation({ ...moveTenantMutation(), onSuccess: queued, onError: failed })
  // Moving is only offered once there is somewhere to move to
  const nodeCount = useQuery(listNodesOptions()).data?.filter((n) => n.status !== 'Retired').length ?? 0
  const dismiss = useMutation({ ...dismissTenantErrorMutation(), onSuccess: refresh, onError: failed })
  const resendWelcome = useMutation({
    ...resendWelcomeEmailMutation(),
    onSuccess: () => {
      toast.success(t('welcomeQueued'))
      refresh()
    },
    onError: failed,
  })
  const destroy = useMutation({ ...destroyTenantMutation(), onSuccess: queued, onError: failed })
  const bringBack = useMutation({ ...bringBackTenantMutation(), onSuccess: queued, onError: failed })
  // A month of a business's life in a demo, once; the steps say what landed
  const fillDemo = useMutation({ ...fillDemoDataMutation(), onSuccess: queued, onError: failed })
  const photos = useMutation({ ...generateItemPhotosMutation(), onSuccess: queued, onError: failed })
  // The record is gone: back to the list, which no longer has it
  const forget = useMutation({
    ...forgetTenantMutation(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: listTenantsQueryKey() })
      toast.success(t('forgotten'))
      navigate({ to: '/' })
    },
    onError: failed,
  })
  const extend = useMutation({
    ...extendDemoMutation(),
    onSuccess: (detail) => {
      queryClient.setQueryData(tenantKey, detail)
      queryClient.invalidateQueries({ queryKey: listTenantsQueryKey() })
      toast.success(t('extended'))
      setDialog(null)
    },
    onError: failed,
  })
  const convert = useMutation({
    ...convertTenantMutation(),
    onSuccess: (detail) => {
      queryClient.setQueryData(tenantKey, detail)
      queryClient.invalidateQueries({ queryKey: listTenantsQueryKey() })
      toast.success(t('converted'))
      setDialog(null)
    },
    onError: failed,
  })
  const impersonate = useMutation(impersonateOwnerMutation())

  // The tab is opened before the call, while the click is still a user
  // gesture; otherwise popup blockers eat it. The link then lands in it.
  const signInAsOwner = async () => {
    const w = window.open('', '_blank')
    try {
      const link = await impersonate.mutateAsync({ path: { slug } })
      if (w) w.location.href = link.url
      else window.open(link.url, '_blank')
    } catch (e) {
      w?.close()
      toast.error(problemDetail(e) || t('signInLinkFailed'))
    }
  }
  return {
    t,
    navigate,
    queryClient,
    query,
    dialog,
    setDialog,
    tenantKey,
    refresh,
    queued,
    failed,
    provision,
    stop,
    start,
    upgrade,
    secure,
    resume,
    rollback,
    move,
    nodeCount,
    dismiss,
    resendWelcome,
    destroy,
    bringBack,
    fillDemo,
    photos,
    forget,
    extend,
    convert,
    impersonate,
    signInAsOwner,
  }
}
