// What this feature changes on the server: the generated mutations and calls it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export { saveUserPreferencesMutation } from '@ninja/api/catalog/@tanstack/react-query.gen'
export { createOrderMutation } from '@ninja/api/ordering/@tanstack/react-query.gen'
