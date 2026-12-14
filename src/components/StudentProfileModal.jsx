import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  BriefcaseBusiness,
  History,
  Loader2,
  Trophy,
  X,
  Shield,
} from 'lucide-react'
import { Avatar, Badge, EmptyState } from './ui'
import { studentsApi } from '../lib/api'
import { cn, formatDateTime, formatNumber, formatSigned } from '../lib/format'
import { AT_RISK_THRESHOLD, TYPE_TONE } from '../lib/roles'

function reasonType(log) {
  const title = (log.rewardTitle || '').trim()
  if (title.toLowerCase().startsWith('status:')) return 'Status'
  const rt = log.reasonType
  if (rt === 'Practical') return 'Practical'
  if (rt === 'Administrative') return 'Administrative'
  return 'Academic'
}

function TypeBadge({ type }) {
  return <Badge tone={TYPE_TONE[type] || 'neutral'}>{type}</Badge>
}

export default function StudentProfileModal({ studentId, onClose }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!studentId) return
    let active = true
    setLoading(true)
    setError('')
    studentsApi
      .points(studentId)
      .then((result) => {
        if (active) setData(result)
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Could not load this student.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [studentId])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!studentId) return null

  const total = Number(data?.totalPoints) || 0
  const atRisk = Boolean(data?.isAtRisk ?? total < AT_RISK_THRESHOLD)
  const logs = data?.logs || []

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Student profile"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-zinc-900 sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={data?.fullNameEn || '?'} size={48} />
            <div className="min-w-0">
              <h2 className="truncate text-lg font-extrabold text-zinc-900 dark:text-zinc-50">
                {data?.fullNameEn || `Student #${studentId}`}
              </h2>
              <p className="truncate text-xs text-zinc-400">
                {[data?.className, data?.gradeName].filter(Boolean).join(' · ') || 'No class assigned'}
                {data?.email ? ` · ${data.email}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Close profile"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-sm text-zinc-500">
              <Loader2 size={18} className="animate-spin" /> Loading profile…
            </div>
          ) : error ? (
            <EmptyState icon={AlertTriangle} title="Could not load profile" description={error} />
          ) : (
            <>
              <div
                className={cn(
                  'rounded-2xl border p-4',
                  atRisk
                    ? 'border-brand-200 bg-brand-50 dark:border-brand-900/60 dark:bg-brand-950/40'
                    : 'border-emerald-200 bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/30',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Current balance
                    </p>
                    <p
                      className={cn(
                        'mt-1 text-4xl font-extrabold tracking-tight',
                        atRisk ? 'text-brand-600 dark:text-brand-400' : 'text-emerald-600 dark:text-emerald-400',
                      )}
                    >
                      {formatNumber(total)}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      Starts at {formatNumber(data?.startingPoints ?? 100)} points · red flag below{' '}
                      {formatNumber(data?.atRiskThreshold ?? AT_RISK_THRESHOLD)}
                    </p>
                  </div>
                  {atRisk ? (
                    <Badge tone="brand" className="px-3 py-1 text-sm">
                      <AlertTriangle size={14} /> At risk
                    </Badge>
                  ) : (
                    <Badge tone="success" className="px-3 py-1 text-sm">
                      On track
                    </Badge>
                  )}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-950/50">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    <BookOpen size={14} /> Academic
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-zinc-800 dark:text-zinc-100">
                    {formatNumber(data?.academicPoints)}
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-950/50">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    <BriefcaseBusiness size={14} /> Practical
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-zinc-800 dark:text-zinc-100">
                    {formatNumber(data?.practicalPoints)}
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-950/50">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    <Shield size={14} /> Administrative
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-zinc-800 dark:text-zinc-100">
                    {formatNumber(data?.administrativePoints ?? 0)}
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-950/50">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Added</p>
                  <p className="mt-1 text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                    +{formatNumber(data?.addedPoints)}
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-950/50">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Deducted</p>
                  <p className="mt-1 text-lg font-extrabold text-brand-600 dark:text-brand-400">
                    -{formatNumber(data?.deductedPoints)}
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-950/50">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    <Trophy size={13} /> Rank
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-zinc-800 dark:text-zinc-100">
                    {data?.rank ? `#${formatNumber(data.rank)}` : '—'}
                    <span className="ml-1 text-xs font-semibold text-zinc-400">
                      of {formatNumber(data?.studentsCount)}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-950/50">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Records</p>
                  <p className="mt-1 text-lg font-extrabold text-zinc-800 dark:text-zinc-100">
                    {formatNumber(logs.length)}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center gap-2">
                  <History size={16} className="text-zinc-400" />
                  <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Complete history</h3>
                </div>

                {logs.length === 0 ? (
                  <EmptyState
                    icon={History}
                    title="No history yet"
                    description="This student has not received or lost points yet."
                  />
                ) : (
                  <div className="overflow-hidden rounded-xl border border-zinc-100 dark:border-zinc-800">
                    <div className="max-h-[42vh] overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="sticky top-0 bg-zinc-50 text-left text-xs font-bold uppercase tracking-wide text-zinc-400 dark:bg-zinc-950">
                          <tr>
                            <th className="px-4 py-2.5">Reason</th>
                            <th className="px-4 py-2.5">Type</th>
                            <th className="hidden px-4 py-2.5 sm:table-cell">By</th>
                            <th className="px-4 py-2.5">Date</th>
                            <th className="px-4 py-2.5 text-right">Points</th>
                          </tr>
                        </thead>
                        <tbody>
                          {logs.map((log) => (
                            <tr
                              key={log.id}
                              className="border-t border-zinc-50 dark:border-zinc-800/60"
                            >
                              <td className="px-4 py-2.5">
                                <p className="font-semibold text-zinc-700 dark:text-zinc-200">
                                  {log.rewardTitle || log.notes || 'Adjustment'}
                                </p>
                                {log.notes && log.rewardTitle && (
                                  <p className="text-xs text-zinc-400">{log.notes}</p>
                                )}
                              </td>
                              <td className="px-4 py-2.5">
                                <TypeBadge type={reasonType(log)} />
                              </td>
                              <td className="hidden px-4 py-2.5 text-zinc-500 sm:table-cell">
                                {log.assignedByName || '—'}
                              </td>
                              <td className="px-4 py-2.5 text-zinc-400">{formatDateTime(log.logDate)}</td>
                              <td className="px-4 py-2.5 text-right">
                                <span
                                  className={cn(
                                    'font-bold',
                                    (log.points ?? 0) >= 0
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-brand-600 dark:text-brand-400',
                                  )}
                                >
                                  {formatSigned(log.points)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
