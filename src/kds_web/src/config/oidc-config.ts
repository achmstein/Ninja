import { createOidc } from '@ninja/web-core/oidc'

export { getRealmRoles, loginPageParams } from '@ninja/web-core/oidc'

// The kitchen signs in against its business's realm, and reads orders and nothing else
const oidc = createOidc({
  clientId: 'kds-web',
  appUrl: import.meta.env.VITE_KDS_URL || window.location.origin,
  // offline_access: signed in until signed out (a lasting session with no end date, src/Control.API Infra.cs)
  scope: 'openid profile email roles orders branches offline_access',
  brandRealm: true,
})

export const { getOidcConfig, getStoredUser } = oidc
