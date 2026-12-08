import { createOidc } from '@ninja/web-core/oidc'

export { getRealmRoles, loginPageParams } from '@ninja/web-core/oidc'

// The till signs in against its business's realm
const oidc = createOidc({
  clientId: 'pos-web',
  appUrl: import.meta.env.VITE_POS_URL || window.location.origin,
  // offline_access: signed in until signed out (a lasting session with no end date, src/Control.API Infra.cs)
  scope: 'openid profile email roles orders spaces catalog branches offline_access',
  brandRealm: true,
})

export const { getOidcConfig, getStoredUser } = oidc
