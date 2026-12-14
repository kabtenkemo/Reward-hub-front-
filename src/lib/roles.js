// Shared role helpers. Keep these in sync with the backend RolePermissions
// keywords so the UI and API agree on who can do what.

export const STAFF_ROLES = ['Teacher', 'Admin', 'Management', 'Manager']

// Reads everything but never writes. The Manager role is the read-only tier.
export const VIEWER_ROLES = [...STAFF_ROLES]

// Roles allowed to award / deduct points.
export const POINT_EDITOR_ROLES = ['Teacher', 'Admin', 'Management']

// Roles allowed to manage reason rules and other school-wide settings.
export const ADMIN_ROLES = ['Admin', 'Management']

export const AT_RISK_THRESHOLD = 70

// Reason types for reward settings
export const REASON_TYPES = [
  { value: 'Academic', label: 'Academic' },
  { value: 'Practical', label: 'Practical' },
  { value: 'Administrative', label: 'Administrative' }
]

// Tone mapping for badges
export const TYPE_TONE = {
  Academic: 'success',
  Practical: 'warning',
  Administrative: 'info',
  Status: 'neutral'
}

export function isManager(role) {
  return role === 'Manager'
}

export function canManagePoints(role) {
  return POINT_EDITOR_ROLES.includes(role)
}

export function canAdminister(role) {
  return ADMIN_ROLES.includes(role)
}

export function canViewSchool(role) {
  return VIEWER_ROLES.includes(role)
}

export function isAtRisk(points) {
  return Number(points) < AT_RISK_THRESHOLD
}
