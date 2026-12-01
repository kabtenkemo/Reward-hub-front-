// Central Authentication Service (CAS) integration helpers.
// Reward Hub is a CAS sub-system: it never renders a local email/password form.
// Unauthenticated users are sent to CAS with the Reward Hub business entity ID,
// and CAS returns the system JWT to /sso-callback.

const configuredEntityId = Number(import.meta.env.VITE_BUSINESS_ENTITY_ID)
export const BUSINESS_ENTITY_ID =
  Number.isFinite(configuredEntityId) && configuredEntityId > 0 ? configuredEntityId : 21

// Real CAS portal. Use VITE_CAS_LOGIN_URL only when deliberately pointing at
// a local/mock CAS instance (for example http://localhost:5174).
const defaultCasUrl = 'https://centerlizedlogin.sewedy.com.eg'
const CAS_URL = (import.meta.env.VITE_CAS_LOGIN_URL || defaultCasUrl).replace(/\/+$/, '')
export const SSO_CALLBACK_PATH = '/sso-callback'

let isRedirectingToCas = false

export function getSsoCallbackUrl() {
  return `${window.location.origin}${SSO_CALLBACK_PATH}`
}

export function buildCasLoginUrl({ promptLogin = false } = {}) {
  const url = new URL(CAS_URL)
  url.searchParams.set('businessEntityId', String(BUSINESS_ENTITY_ID))
  url.searchParams.set('redirect', getSsoCallbackUrl())
  if (promptLogin) url.searchParams.set('prompt', 'login')
  return url.toString()
}

// Guard against redirect loops when an expired/rejected token triggers several
// 401 responses in the same page lifecycle.
export function redirectToCas(options = {}) {
  if (isRedirectingToCas || typeof window === 'undefined') return
  isRedirectingToCas = true
  window.location.assign(buildCasLoginUrl(options))
}

export function isSsoCallbackRoute() {
  return window.location.pathname.replace(/\/+$/, '') === SSO_CALLBACK_PATH
}

export function readSsoCallback() {
  if (!isSsoCallbackRoute()) return null

  const params = new URLSearchParams(window.location.search)
  return {
    token: params.get('token') || params.get('accessToken') || params.get('jwtToken') || '',
    ssoToken: params.get('ssoToken') || '',
    accountId: params.get('userId') || params.get('accountId') || params.get('id') || '',
    role: params.get('role') || '',
    name: params.get('name') || params.get('userName') || '',
    email: params.get('email') || '',
  }
}

// Remove the one-time token from the address bar as soon as it is consumed.
export function clearSsoCallbackUrl() {
  window.history.replaceState(null, document.title, '/')
}
