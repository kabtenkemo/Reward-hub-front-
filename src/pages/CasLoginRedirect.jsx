import { useEffect } from 'react'
import { redirectToCas } from '../services/cas'

// Sub-systems do not own a login form. This page only hands the browser over
// to the central CAS portal, which authenticates for business entity 21 and
// returns the system JWT to /sso-callback.
export default function CasLoginRedirect() {
  useEffect(() => {
    redirectToCas()
  }, [])

  return (
    <div className="grid min-h-screen place-items-center bg-white dark:bg-zinc-950">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-zinc-200 border-t-brand-600 dark:border-zinc-800 dark:border-t-brand-400" />
        <p className="text-sm font-semibold text-zinc-500">Redirecting to secure sign-in…</p>
      </div>
    </div>
  )
}
