import { redirectToCas } from './cas'

function normalizeBaseUrl(value) {
  return String(value || '').trim().replace(/\/+$/, '')
}

// True for developer-machine / LAN addresses that must never be used by a
// production bundle served from a public domain.
function isLocalOrPrivateHost(value) {
  try {
    const hostname = new URL(value, window.location.origin).hostname.toLowerCase()
    return (
      hostname === 'localhost' ||
      hostname === '0.0.0.0' ||
      hostname === '::1' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') ||
      /^127\./.test(hostname) ||
      /^10\./.test(hostname) ||
      /^192\.168\./.test(hostname) ||
      /^169\.254\./.test(hostname) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
    )
  } catch {
    return false
  }
}

function resolveApiBaseUrl() {
  const configured = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL)
  if (!configured) return '/api'

  // A production build must call the public API. If a local/LAN URL leaked
  // into the build (for example via .env.local), fall back to the API served
  // from the same origin, e.g. https://rewards.sewedy.com.eg/api.
  if (import.meta.env.PROD && isLocalOrPrivateHost(configured)) {
    console.warn(
      `[api] Ignoring local API base URL "${configured}" in a production build. Using same-origin /api instead.`,
    )
    return '/api'
  }

  return configured
}

const API_BASE_URL = resolveApiBaseUrl()

const TOKEN_KEYS = {
  SSO: 'cas_sso_token',
  JWT: 'cas_jwt_token',
  USER: 'cas_user_info',
}

export function getCookie(name) {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'))
  return match ? decodeURIComponent(match[3]) : null
}

export const tokenStorage = {
  getSsoToken: () => localStorage.getItem(TOKEN_KEYS.SSO) || localStorage.getItem('ssoToken') || getCookie('cas_sso_token') || getCookie('ssoToken'),
  getJwtToken: () => localStorage.getItem(TOKEN_KEYS.JWT) || localStorage.getItem('token') || localStorage.getItem('accessToken'),
  getUser: () => {
    try {
      const raw = localStorage.getItem(TOKEN_KEYS.USER)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  },
  saveSession: (data) => {
    const ssoToken = data?.ssoToken || data?.SsoToken
    const jwtToken = data?.jwtToken || data?.JwtToken
    if (ssoToken) {
      localStorage.setItem(TOKEN_KEYS.SSO, ssoToken)
      localStorage.setItem('ssoToken', ssoToken)
    }
    if (jwtToken) {
      localStorage.setItem(TOKEN_KEYS.JWT, jwtToken)
      localStorage.setItem('token', jwtToken)
      localStorage.setItem('accessToken', jwtToken)
    }

    const accountId = data?.accountId ?? data?.AccountId ?? data?.userId ?? data?.UserId ?? data?.id ?? data?.Id
    const role = data?.role || data?.Role
    const name = data?.fullNameEn || data?.FullNameEn || data?.fullNameAr || data?.FullNameAr
    const email = data?.email || data?.Email

    if (role) localStorage.setItem('userRole', role)
    if (name) {
      localStorage.setItem('userName', name)
      localStorage.setItem('name', name)
    }
    if (email) {
      localStorage.setItem('userEmail', email)
      localStorage.setItem('email', email)
    }
    if (accountId != null) {
      localStorage.setItem('userId', String(accountId))
      localStorage.setItem('accountId', String(accountId))
      localStorage.setItem('id', String(accountId))
      localStorage.setItem('studentId', String(accountId))
    }

    const userInfo = {
      accountId: accountId,
      userId: accountId,
      id: accountId,
      email: email,
      fullNameEn: data?.fullNameEn || data?.FullNameEn,
      fullNameAr: data?.fullNameAr || data?.FullNameAr,
      role: role,
      businessEntityId: data?.businessEntityId ?? data?.BusinessEntityId,
      businessEntityName: data?.businessEntityName || data?.BusinessEntityName,
      ssoExpiresAt: data?.ssoExpiresAt || data?.SsoExpiresAt,
      jwtExpiresAt: data?.jwtExpiresAt || data?.JwtExpiresAt,
    }
    localStorage.setItem(TOKEN_KEYS.USER, JSON.stringify(userInfo))
  },
  clearSession: () => {
    localStorage.removeItem(TOKEN_KEYS.SSO)
    localStorage.removeItem(TOKEN_KEYS.JWT)
    localStorage.removeItem(TOKEN_KEYS.USER)
    localStorage.removeItem('ssoToken')
    localStorage.removeItem('token')
    localStorage.removeItem('accessToken')
    localStorage.removeItem('userRole')
    localStorage.removeItem('userName')
    localStorage.removeItem('name')
    localStorage.removeItem('userEmail')
    localStorage.removeItem('email')
    localStorage.removeItem('userId')
    localStorage.removeItem('accountId')
    localStorage.removeItem('id')
    localStorage.removeItem('studentId')
    localStorage.removeItem('rh_token')
  },
}

async function request(endpoint, options = {}) {
  const { skipCasRedirect = false, ...fetchOptions } = options
  const url = `${API_BASE_URL}${endpoint}`
  const headers = {
    'Content-Type': 'application/json',
    ...(fetchOptions.headers || {}),
  }

  const jwt = fetchOptions.token || tokenStorage.getJwtToken() || tokenStorage.getSsoToken()
  const isMockToken = jwt === 'mock-dev-token'
  const isBypassMode = import.meta.env.VITE_BYPASS_CAS === 'true'
  
  // In CAS bypass mode with mock token, don't send Authorization header
  // as the mock token is not a valid JWT and will be rejected by the backend
  if (jwt && !headers['Authorization'] && !(isBypassMode && isMockToken)) {
    headers['Authorization'] = `Bearer ${jwt}`
  }

  const response = await fetch(url, {
    ...fetchOptions,
    headers,
  })

  if (response.status === 401) {
    tokenStorage.clearSession()
    // Loop-safe: a rejected/expired CAS token goes back to CAS for a fresh one.
    if (!skipCasRedirect) redirectToCas()
    const error = new Error('Session expired. Please sign in again.')
    error.status = 401
    throw error
  }

  const responseData = await response.json().catch(() => null)

  if (!response.ok) {
    const errorMessage =
      responseData?.message ||
      responseData?.title ||
      flattenValidationErrors(responseData?.errors) ||
      `Request failed with status ${response.status}`
    const error = new Error(errorMessage)
    error.status = response.status
    error.data = responseData
    throw error
  }

  return responseData
}

function flattenValidationErrors(errors) {
  if (!errors) return null
  if (Array.isArray(errors)) return errors[0] || null
  if (typeof errors === 'object') {
    const values = Object.values(errors).flat()
    if (values.length) return values[0]
  }
  return null
}

export const authApi = {
  // Local credential login is intentionally absent: Reward Hub authenticates
  // exclusively through the CAS portal (see services/cas.js).
  validateToken: async () => {
    return await request('/Auth/validate', {
      method: 'POST',
    })
  },

  logout: async () => {
    const token = tokenStorage.getJwtToken()
    try {
      return await request('/Auth/logout', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        skipCasRedirect: true,
      })
    } finally {
      tokenStorage.clearSession()
    }
  },

  getBusinessEntities: async () => {
    return await request('/BusinessEntity', {
      method: 'GET',
    })
  },

  getPublicBusinessEntities: async () => {
    const result = await request('/BusinessEntity/public', {
      method: 'GET',
    })
    return result?.data || result || []
  },

  getProfile: async () => {
    const result = await request('/Account/profile', {
      method: 'GET',
    })
    return result?.data || result
  },

  getMyBusinessEntities: async () => {
    return await request('/BusinessEntity/my-entities', {
      method: 'GET',
    })
  },

  verifyIdentity: async (data) => {
    return await request('/Account/verify-identity', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  resetPassword: async ({ email, resetToken, newPassword, confirmPassword }) => {
    return await request('/Account/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, resetToken, newPassword, confirmPassword }),
    })
  },
}

export const rewardsApi = {
  myPoints: () => request('/rewards/me'),
  students: () => request('/rewards/students'),
  logs: (query = {}) => request(`/rewards?${new URLSearchParams(query).toString()}`),
  assignPoints: (payload) => request('/rewards', { method: 'POST', body: JSON.stringify(payload) }),
  settings: () => request('/rewards/settings'),
  updateSetting: (id, payload) =>
    request(`/rewards/settings/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  stats: () => request('/rewards/stats'),

  deductAbsencesAndLateSubmissions: () => request('/rewards/deduct-absences-late', { method: 'POST' }),
  applyStatusPoints: () => request('/rewards/apply-status-points', { method: 'POST' }),
}

export const studentsApi = {
  list: async ({ gradeId, classId, search, page = 1, pageSize = 50 } = {}) => {
    const params = new URLSearchParams()
    if (gradeId) params.set('gradeId', gradeId)
    if (classId) params.set('classId', classId)
    if (search) params.set('search', search)
    params.set('page', page)
    params.set('pageSize', pageSize)

    const result = await request(`/Students?${params.toString()}`, { method: 'GET' })
    return result?.data || { items: [], totalCount: 0, page: 1, pageSize, totalPages: 0 }
  },

  leaderboard: async ({ gradeId, classId, page = 1, pageSize = 25 } = {}) => {
    const params = new URLSearchParams()
    if (gradeId) params.set('gradeId', gradeId)
    if (classId) params.set('classId', classId)
    params.set('page', page)
    params.set('pageSize', pageSize)

    const result = await request(`/Students/leaderboard?${params.toString()}`, { method: 'GET' })
    return result?.data || { items: [], totalCount: 0, page: 1, pageSize, totalPages: 0 }
  },

  byId: async (id) => {
    const result = await request(`/Students/${id}`, { method: 'GET' })
    return result?.data || null
  },

  points: async (id) => {
    const result = await request(`/Students/${id}/points`, { method: 'GET' })
    return result?.data || null
  },

  pointsHistory: async (id) => {
    const result = await request(`/Students/${id}/points/history`, { method: 'GET' })
    return result?.data || []
  },

  rank: async (id) => {
    const result = await request(`/Students/${id}/rank`, { method: 'GET' })
    return result?.data || null
  },
}

export const referenceApi = {
  grades: async () => {
    const result = await request('/ReferenceData/grades', { method: 'GET' })
    return result?.data || []
  },

  classes: async (gradeId) => {
    const query = gradeId ? `?gradeId=${gradeId}` : ''
    const result = await request(`/ReferenceData/classes${query}`, { method: 'GET' })
    return result?.data || []
  },
}

export const teachersApi = {
  classOverview: async (classId) => {
    const query = classId ? `?classId=${classId}` : ''
    const result = await request(`/Teachers/class-overview${query}`, { method: 'GET' })
    return result?.data || null
  },
}

export const appealsApi = {
  list: async () => (await request('/Appeals', { method: 'GET' })) || [],
  mine: async () => {
    const result = await request('/Appeals/mine', { method: 'GET' })
    return result || []
  },
  create: async (payload) =>
    (await request('/Appeals', { method: 'POST', body: JSON.stringify(payload) })) || null,
  resolve: async (id, payload) =>
    (await request(`/Appeals/${id}`, { method: 'PUT', body: JSON.stringify(payload) })) || null,
}

export const adminApi = {
  dashboard: async () => (await request('/Admin/dashboard', { method: 'GET' }))?.data || null,
  pointsSummary: async () => (await request('/Admin/points/summary', { method: 'GET' }))?.data || null,
  topStudents: async (take = 10) =>
    (await request(`/Admin/top-students?take=${take}`, { method: 'GET' }))?.data || [],
  rules: async () =>
    (await request('/Admin/points/rules', { method: 'GET' }))?.data || [],
  createRule: async (payload) =>
    (await request('/Admin/points/rules', {
      method: 'POST',
      body: JSON.stringify(payload),
    }))?.data || null,
  updateRule: async (id, payload) =>
    (await request(`/Admin/points/rules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }))?.data || null,
  deleteRule: async (id) => {
    await request(`/Admin/points/rules/${id}`, { method: 'DELETE' })
    return true
  },
  recentActivity: async (take = 20) =>
    (await request(`/Admin/points/recent-activity?take=${take}`, { method: 'GET' }))?.data || [],
  additionReasons: async () =>
    (await request('/Admin/charts/addition-reasons', { method: 'GET' }))?.data || [],
  deductionReasons: async () =>
    (await request('/Admin/charts/deduction-reasons', { method: 'GET' }))?.data || [],

  // New Analytics Endpoints
  pointsTrend: async ({ period = 'weekly', weeks = 12, months = 6 } = {}) => {
    const params = new URLSearchParams()
    params.set('period', period)
    if (period === 'weekly') params.set('weeks', weeks)
    else params.set('months', months)
    const result = await request(`/Admin/analytics/points-trend?${params.toString()}`, { method: 'GET' })
    return result?.data || { labels: [], datasets: [] }
  },

  classComparison: async () => {
    const result = await request('/Admin/analytics/class-comparison', { method: 'GET' })
    return result?.data || { classes: [], summary: {} }
  },

  gradeComparison: async () => {
    const result = await request('/Admin/analytics/grade-comparison', { method: 'GET' })
    return result?.data || { grades: [], summary: {} }
  },

  reasonTypeDistribution: async () => {
    const result = await request('/Admin/analytics/reason-type-distribution', { method: 'GET' })
    return result?.data || { academic: 0, practical: 0, administrative: 0, details: [] }
  },

  atRiskStudents: async (threshold = 70) => {
    const result = await request(`/Admin/analytics/at-risk?threshold=${threshold}`, { method: 'GET' })
    return result?.data || { students: [], count: 0, threshold }
  },

  studentTrend: async (studentId, { weeks = 12 } = {}) => {
    const result = await request(`/Admin/analytics/student-trend/${studentId}?weeks=${weeks}`, { method: 'GET' })
    return result?.data || { labels: [], weeklyPoints: [], cumulativePoints: [] }
  },
}

export const api = {
  get: (endpoint, options = {}) => request(endpoint, options),
  post: (endpoint, body, options = {}) =>
    request(endpoint, { method: 'POST', body: JSON.stringify(body), ...options }),
}
