// What this feature reads from the server: the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  getCourierCallsOptions,
  getCourierConnectionOptions,
  getCourierProvidersOptions,
  getCourierProvidersQueryKey,
} from '@ninja/api/ordering/@tanstack/react-query.gen'
export {
  getCourierBalancesOptions,
  getCourierBalancesQueryKey,
  getCourierJobsOptions,
  getCourierPayoutsOptions,
} from '@ninja/api/sales/@tanstack/react-query.gen'
