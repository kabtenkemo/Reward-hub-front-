import { useEffect } from 'react'
import { redirectToCas } from '../services/cas'
import { useAuth } from '../context/AuthContext'

// Sub-systems do not own a login form. This page only hands the browser over
// to the central CAS portal, which authenticates for business entity 21 and
// returns the system JWT to /sso-callback.
export default function CasLoginRedirect() {
  const { login, booting } = useAuth()
  const isDevBypass = import.meta.env.VITE_BYPASS_CAS === 'true'

  useEffect(() => {
    if (!booting && !isDevBypass) {
      redirectToCas()
    }
  }, [booting])

  if (isDevBypass) {
    const handleMockLogin = (role) => {
      const configs = {
        Admin: { userId: '1001', accountId: '1001', role: 'Admin', name: 'Admin User', email: 'admin@test.com' },
        Teacher: { userId: '1002', accountId: '1002', role: 'Teacher', name: 'Teacher User', email: 'teacher@test.com' },
        Student: { userId: '1003', accountId: '1003', role: 'Student', name: 'Student User', email: 'student@test.com' },
      }
      const config = configs[role]
      if (config) {
        redirectToCas(config)
      }
    }

    return (
      <div className="grid min-h-screen place-items-center bg-white dark:bg-zinc-950 p-4">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-6 text-center text-xl font-bold text-zinc-900 dark:text-zinc-50">Development Mode</h2>
          <p className="mb-6 text-center text-sm text-zinc-500">
            CAS bypass is enabled. Click below to sign in as a mock user.
          </p>
          <button
            onClick={() => handleMockLogin('Admin')}
            className="w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
          >
            Sign in as Admin (Mock)
          </button>
          <div className="mt-4 flex justify-center gap-2">
            <button
              onClick={() => handleMockLogin('Teacher')}
              className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Sign in as Teacher
            </button>
            <button
              onClick={() => handleMockLogin('Student')}
              className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Sign in as Student
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="grid min-h-screen place-items-center bg-white dark:bg-zinc-950">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-zinc-200 border-t-brand-600 dark:border-zinc-800 dark:border-t-brand-400" />
        <p className="text-sm font-semibold text-zinc-500">Redirecting to secure sign-in…</p>
      </div>
    </div>
  )
}
