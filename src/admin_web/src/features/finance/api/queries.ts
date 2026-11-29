// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  getExpenseCategoriesOptions,
  getExpenseCategoriesQueryKey,
  getExpenseReceiptQueryKey,
  getExpensesOptions,
  getExpensesQueryKey,
  getPartnerLedgerOptions,
  getPartnerLedgerQueryKey,
  getPartnersOptions,
  getPartnersQueryKey,
  getProfitOptions,
  getProfitTrendOptions,
  getRecurringExpensesOptions,
  getRecurringExpensesQueryKey,
  getSupplierLedgerOptions,
  getSupplierLedgerQueryKey,
  getSuppliersOptions,
  getSuppliersQueryKey,
  getTillPartnersQueryKey,
  getTillSuppliersQueryKey,
} from '@ninja/api/finance/@tanstack/react-query.gen'
