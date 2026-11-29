// What the app reads from the server for code no single area owns (layout, lib, hooks): the generated query options and keys it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export { getBranchesOptions, getTenantOptions } from '@ninja/api/tenant/@tanstack/react-query.gen'
export { listItemsOptions } from '@ninja/api/catalog/@tanstack/react-query.gen'
