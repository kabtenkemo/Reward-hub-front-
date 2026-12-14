import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { authApi, tokenStorage } from '../lib/api'
import {
  BUSINESS_ENTITY_ID,
  clearSsoCallbackUrl,
  readSsoCallback,
  redirectToCas,
} from '../services/cas'

const BYPASS_CAS = import.meta.env.VITE_BYPASS_CAS === 'true'

const AuthContext = createContext(null)

export function resolveRole(roles, roleName) {
  const candidates = [...(roles || []), roleName]
  for (const r of candidates) {
    const n = (r || '').toLowerCase()
    if (n.includes('student')) return 'Student'
    if (n.includes('manager')) return 'Manager'
    if (n.includes('management') || n.includes('board')) return 'Management'
    if (
      n.includes('teacher') ||
      n.includes('instructor') ||
      n.includes('lead') ||
      n.includes('engineer') ||
      n.includes('supervisor') ||
      n.includes('reviewer')
    ) {
      return 'Teacher'
    }
    if (n.includes('admin') || n.includes('super') || n.includes('staff')) return 'Admin'
  }
  return 'Student'
}

function normalizeUser(data) {
  if (!data) return null
  return {
    accountId: data.accountId ?? data.AccountId ?? data.userId ?? data.UserId ?? data.id ?? data.Id,
    email: data.email || data.Email || '',
    fullNameEn: data.fullNameEn || data.FullNameEn || '',
    fullNameAr: data.fullNameAr || data.FullNameAr || '',
    role: data.role || data.Role || '',
    businessEntityId: data.businessEntityId ?? data.BusinessEntityId ?? BUSINESS_ENTITY_ID,
    businessEntityName: data.businessEntityName || data.BusinessEntityName || '',
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [booting, setBooting] = useState(true)
  const handledSsoCallback = useRef(false)

  useEffect(() => {
    // StrictMode remounts effects in development. The CAS token is one-time,
    // so never consume or re-validate it a second time.
    if (handledSsoCallback.current) {
      setBooting(false)
      return
    }

    // CAS sends the entity-scoped system JWT to /sso-callback as a one-time
    // query parameter. Persist it before it is stripped from the URL.
    const sso = readSsoCallback()
    if (sso?.token) {
      handledSsoCallback.current = true
      tokenStorage.saveSession({
        jwtToken: sso.token,
        ...(sso.ssoToken ? { ssoToken: sso.ssoToken } : {}),
        ...(sso.accountId ? { accountId: sso.accountId } : {}),
        ...(sso.role ? { role: sso.role } : {}),
        ...(sso.name ? { fullNameEn: sso.name } : {}),
        ...(sso.email ? { email: sso.email } : {}),
        businessEntityId: BUSINESS_ENTITY_ID,
      })
      clearSsoCallbackUrl()
      setUser(normalizeUser(tokenStorage.getUser()))
      setBooting(false)
      return
    }

    if (sso) {
      handledSsoCallback.current = true
      clearSsoCallbackUrl()
      setBooting(false)
      return
    }

    const jwt = tokenStorage.getJwtToken()
    const cached = tokenStorage.getUser()
    if (jwt && cached) {
      setUser(normalizeUser(cached))
      // Skip token validation in CAS bypass mode (mock token won't pass real API validation)
      if (!BYPASS_CAS) {
        authApi.validateToken().catch(() => {
          tokenStorage.clearSession()
          setUser(null)
        })
      }
    }
    setBooting(false)
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      tokenStorage.clearSession()
    } finally {
      setUser(null)
      // prompt=login makes CAS forget its SSO session so the user is not
      // silently signed straight back in.
      redirectToCas({ promptLogin: true })
    }
  }, [])

  const value = useMemo(() => {
    const role = resolveRole([user?.role], user?.role)
    return {
      user,
      role,
      isAuthenticated: Boolean(user),
      booting,
      logout,
    }
  }, [user, booting, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
