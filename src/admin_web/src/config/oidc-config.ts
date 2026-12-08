import { createOidc } from '@ninja/web-core/oidc'

export { getRealmRoles, isOwner, loginPageParams } from '@ninja/web-core/oidc'

// The back office signs in against its business's realm
const oidc = createOidc({
  clientId: 'admin-panel',
  appUrl: import.meta.env.VITE_ADMIN_URL || window.location.origin,
  // offline_access: signed in until signed out (a lasting session with no end date, src/Control.API Infra.cs)
  scope: 'openid profile email roles orders spaces catalog branches offline_access',
  brandRealm: true,
})

export const { getOidcConfig, getStoredUser } = oidc
