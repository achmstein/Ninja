import { useMutation, useQueryClient } from '@tanstack/react-query'
import { v4 as uuidv4 } from 'uuid'
import {
  type GeneratePayslipsRequest,
  type HireEmployeeRequest,
  type LedgerEntryRequest,
  type MarkAttendanceRequest,
  type PayPayslipRequest,
  type PayTermsRequest,
  type UpdateEmployeeRequest,
} from '@ninja/api/payroll'
import { allOf } from '@ninja/web-core/query-keys'
import { useT } from '@/lib/i18n'
import { toast } from '@/lib/toast'
import { domainMessage } from '@/features/inventory/public'
import {
  deleteEmployeeMutation,
  deletePayslipMutation,
  generatePayslipsMutation,
  hireEmployeeMutation,
  leaveEmployeeMutation,
  markAttendanceMutation,
  payPayslipMutation,
  postLedgerEntryMutation,
  rehireEmployeeMutation,
  removePayTermsMutation,
  setPayTermsMutation,
  undoLeaveEmployeeMutation,
  unpayPayslipMutation,
  updateEmployeeMutation,
  voidLedgerEntryMutation,
} from './api/mutations'
import {
  getAttendanceQueryKey,
  getEmployeeLedgerQueryKey,
  getEmployeeQueryKey,
  getEmployeesQueryKey,
  getPayslipQueryKey,
  getPayslipsQueryKey,
} from './api/queries'

/**
 * Every write to Payroll.API: idempotency keys on the posts, query
 * invalidation, and toasts (a 400 carries the domain message, shown as-is).
 * Dialogs await these and close on success; failures are toasted here.
 */
export function usePayrollActions() {
  const t = useT()
  const queryClient = useQueryClient()

  const refresh = (...builders: Parameters<typeof allOf>[0][]) => {
    for (const builder of builders) {
      queryClient.invalidateQueries({ queryKey: allOf(builder) })
    }
  }

  // Anything that changes what the month is worth also refreshes its
  // draft payslip on the server, so the lists and ledgers move together
  const invalidateEmployees = () =>
    refresh(getEmployeesQueryKey, getEmployeeQueryKey, getEmployeeLedgerQueryKey, getPayslipsQueryKey)
  const invalidatePayslips = () =>
    refresh(getPayslipsQueryKey, getPayslipQueryKey, getEmployeeLedgerQueryKey, getEmployeesQueryKey)

  const idempotent = () => ({ headers: { 'x-requestid': uuidv4() } })
  const fail = (key: Parameters<typeof t>[0]) => (error: unknown) => toast.error(domainMessage(error, t(key)))

  const hire = useMutation({
    ...hireEmployeeMutation(),
    onSuccess: () => {
      invalidateEmployees()
      toast.success(t('employeeAdded'))
    },
    onError: fail('failedToSaveEmployee'),
  })

  const update = useMutation({
    ...updateEmployeeMutation(),
    onSuccess: () => {
      invalidateEmployees()
      toast.success(t('employeeSaved'))
    },
    onError: fail('failedToSaveEmployee'),
  })

  const setTerms = useMutation({
    ...setPayTermsMutation(),
    onSuccess: () => {
      invalidateEmployees()
      toast.success(t('payTermsSaved'))
    },
    onError: fail('failedToSaveEmployee'),
  })

  const leave = useMutation({
    ...leaveEmployeeMutation(),
    onSuccess: () => {
      invalidateEmployees()
      toast.success(t('employeeLeft'))
    },
    onError: fail('failedToSaveEmployee'),
  })

  const removeEmployee = useMutation({
    ...deleteEmployeeMutation(),
    onSuccess: () => {
      invalidateEmployees()
      refresh(getAttendanceQueryKey)
      toast.success(t('employeeDeleted'))
    },
    onError: fail('failedToDeleteEmployee'),
  })

  const rehire = useMutation({
    ...rehireEmployeeMutation(),
    onSuccess: () => {
      invalidateEmployees()
      toast.success(t('employeeRehired'))
    },
    onError: fail('failedToSaveEmployee'),
  })

  const undoLeave = useMutation({
    ...undoLeaveEmployeeMutation(),
    onSuccess: () => {
      invalidateEmployees()
      toast.success(t('employeeRehired'))
    },
    onError: fail('failedToSaveEmployee'),
  })

  const removeTerms = useMutation({
    ...removePayTermsMutation(),
    onSuccess: () => {
      invalidateEmployees()
      toast.success(t('payChangeRemoved'))
    },
    onError: fail('failedToSaveEmployee'),
  })

  const voidEntry = useMutation({
    ...voidLedgerEntryMutation(),
    onSuccess: () => {
      invalidateEmployees()
      toast.success(t('ledgerEntryVoided'))
    },
    onError: fail('failedToVoidLedgerEntry'),
  })

  const unpay = useMutation({
    ...unpayPayslipMutation(),
    onSuccess: () => {
      invalidatePayslips()
      toast.success(t('payslipUnpaid'))
    },
    onError: fail('failedToUnpayPayslip'),
  })

  const mark = useMutation({
    ...markAttendanceMutation(),
    onSuccess: () => {
      refresh(getAttendanceQueryKey)
      invalidatePayslips()
    },
    onError: fail('failedToMarkAttendance'),
  })

  const postEntry = useMutation({
    ...postLedgerEntryMutation(),
    onSuccess: () => {
      invalidateEmployees()
      refresh(getPayslipsQueryKey)
      toast.success(t('ledgerEntryPosted'))
    },
    onError: fail('failedToPostLedgerEntry'),
  })

  const generate = useMutation({
    ...generatePayslipsMutation(),
    onSuccess: () => {
      invalidatePayslips()
      toast.success(t('payslipsGenerated'))
    },
    onError: fail('failedToGeneratePayslips'),
  })

  const pay = useMutation({
    ...payPayslipMutation(),
    onSuccess: () => {
      invalidatePayslips()
      toast.success(t('payslipPaid'))
    },
    onError: fail('failedToPayPayslip'),
  })

  const remove = useMutation({
    ...deletePayslipMutation(),
    onSuccess: () => {
      invalidatePayslips()
      toast.success(t('payslipDeleted'))
    },
    onError: fail('failedToDeletePayslip'),
  })

  return {
    hire: (body: HireEmployeeRequest) => hire.mutateAsync({ body, ...idempotent() }),
    update: (id: number, body: UpdateEmployeeRequest) => update.mutateAsync({ path: { id }, body }),
    setPayTerms: (id: number, body: PayTermsRequest) => setTerms.mutateAsync({ path: { id }, body }),
    leave: (id: number, endedOn: string) => leave.mutateAsync({ path: { id }, body: { endedOn } }),
    deleteEmployee: (id: number) => removeEmployee.mutateAsync({ path: { id } }),
    rehire: (id: number, startedOn: string) => rehire.mutateAsync({ path: { id }, body: { startedOn } }),
    markAttendance: (date: string, body: MarkAttendanceRequest) => mark.mutateAsync({ path: { date }, body }),
    postLedgerEntry: (id: number, body: LedgerEntryRequest) =>
      postEntry.mutateAsync({
        path: { id },
        body,
        ...idempotent(),
      }),
    generatePayslips: (body: GeneratePayslipsRequest) => generate.mutateAsync({ body, ...idempotent() }),
    payPayslip: (id: number, body: PayPayslipRequest) => pay.mutateAsync({ path: { id }, body, ...idempotent() }),
    deletePayslip: (id: number) => remove.mutateAsync({ path: { id } }),
    undoLeave: (id: number) => undoLeave.mutateAsync({ path: { id } }),
    removePayTerms: (id: number, effectiveFrom: string) => removeTerms.mutateAsync({ path: { id, effectiveFrom } }),
    voidLedgerEntry: (id: number, entryId: number, reason: string) =>
      voidEntry.mutateAsync({ path: { id, entryId }, body: { reason } }),
    unpayPayslip: (id: number, reason: string) => unpay.mutateAsync({ path: { id }, body: { reason } }),
    isCorrecting: undoLeave.isPending || removeTerms.isPending || voidEntry.isPending || unpay.isPending,
    isPending:
      hire.isPending ||
      update.isPending ||
      setTerms.isPending ||
      leave.isPending ||
      removeEmployee.isPending ||
      rehire.isPending ||
      mark.isPending ||
      postEntry.isPending ||
      generate.isPending ||
      pay.isPending ||
      remove.isPending,
  }
}
