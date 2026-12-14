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

// Development bypass: when VITE_BYPASS_CAS=true, use mock authentication
const BYPASS_CAS = import.meta.env.VITE_BYPASS_CAS === 'true'

let isRedirectingToCas = false

// JWT secret matching the backend (from appsettings.json JWT:Key)
const JWT_SECRET = 'tbV/kbyLRqqoDCKJVwksaKqE07GNPkOcFTX7LN96nkY='

// Create a proper JWT for mock authentication using Web Crypto API
async function createMockJwt(payload) {
  const encoder = new TextEncoder()
  const secretKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(JWT_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )

  const header = { alg: 'HS256', typ: 'JWT' }
  const now = Math.floor(Date.now() / 1000)
  const claims = {
    ...payload,
    iat: now,
    exp: now + 3600, // 1 hour
    iss: 'CAS.Api',
    aud: 'CAS.Clients',
  }

  const encodedHeader = btoa(JSON.stringify(header)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
  const encodedPayload = btoa(JSON.stringify(claims)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
  const signature = await crypto.subtle.sign('HMAC', secretKey, encoder.encode(`${encodedHeader}.${encodedPayload}`))
  const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature))).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')

  return `${encodedHeader}.${encodedPayload}.${encodedSignature}`
}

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
export async function redirectToCas(options = {}) {
  if (isRedirectingToCas || typeof window === 'undefined') return
  isRedirectingToCas = true
  
  if (BYPASS_CAS) {
    // Development mock: redirect to local callback with a proper JWT
    const userId = options.userId || '1003'
    const role = options.role || 'Student'
    const name = options.name || 'Student User'
    const email = options.email || 'student@test.com'
    const accountId = options.accountId || userId

    const payload = {
      AccountId: userId,
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': userId,
      sub: userId,
      Email: email,
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': email,
      Name: name,
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': name,
      Role: role,
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': role,
      BusinessEntityId: BUSINESS_ENTITY_ID.toString(),
    }

    // Generate a valid JWT for the mock user
    const token = await createMockJwt(payload)

    const mockUrl = new URL(getSsoCallbackUrl())
    mockUrl.searchParams.set('token', token)
    mockUrl.searchParams.set('userId', userId)
    mockUrl.searchParams.set('accountId', accountId)
    mockUrl.searchParams.set('role', role)
    mockUrl.searchParams.set('name', name)
    mockUrl.searchParams.set('email', email)
    window.location.assign(mockUrl.toString())
  } else {
    window.location.assign(buildCasLoginUrl(options))
  }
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
