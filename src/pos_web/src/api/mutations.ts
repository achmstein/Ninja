// What the app changes on the server for code no single area owns (layout, lib, hooks): the generated mutations and calls it uses.
// Its screens and hooks import them from here, never from @ninja/api directly.
export { getPlace } from '@ninja/api/tenant'
