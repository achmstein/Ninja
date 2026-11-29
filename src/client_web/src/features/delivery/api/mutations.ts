// What this feature changes on the server: the generated mutations and calls it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export {
  addMyAddressMutation,
  deleteMyAddressMutation,
  updateMyAddressMutation,
} from '@ninja/api/ordering/@tanstack/react-query.gen'
export { shareLocationMutation } from '@ninja/api/ordering/@tanstack/react-query.gen'
export { getPlace } from '@ninja/api/tenant'
