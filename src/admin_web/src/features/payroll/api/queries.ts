// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  getAttendanceOptions,
  getAttendanceQueryKey,
  getEmployeeLedgerOptions,
  getEmployeeLedgerQueryKey,
  getEmployeeOptions,
  getEmployeeQueryKey,
  getEmployeesOptions,
  getEmployeesQueryKey,
  getPayslipQueryKey,
  getPayslipsOptions,
  getPayslipsQueryKey,
} from '@ninja/api/payroll/@tanstack/react-query.gen'
