import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BriefcaseBusiness,
  BookOpen,
  Coins,
  RefreshCw,
  Shield,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  LoadingState,
  PageHeader,
  SectionCard,
} from '../components/ui'
import StudentProfileModal from '../components/StudentProfileModal'
import { adminApi, rewardsApi } from '../lib/api'
import { cn, formatDateTime, formatNumber, formatSigned, relativeTime } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { AT_RISK_THRESHOLD } from '../lib/roles'

function MetricCard({ icon: Icon, label, value, hint, tone = 'brand' }) {
  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.06)] dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            'grid h-9 w-9 place-items-center rounded-xl',
            tone === 'brand' && 'bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400',
            tone === 'success' && 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
            tone === 'danger' && 'bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400',
            tone === 'neutral' && 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
          )}
        >
          <Icon size={18} />
        </span>
        <span className="text-xs font-bold uppercase tracking-wide text-zinc-400">{label}</span>
      </div>
      <p
        className={cn(
          'mt-3 text-3xl font-extrabold tracking-tight',
          tone === 'danger' ? 'text-brand-600 dark:text-brand-400' : 'text-zinc-900 dark:text-zinc-50',
        )}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-zinc-400">{hint}</p>
    </div>
  )
}

function reasonType(log) {
  const title = (log.rewardTitle || '').trim()
  if (title.toLowerCase().startsWith('status:')) return 'Status'
  return log.reasonType === 'Practical' ? 'Practical' : 'Academic'
}

function StudentRow({ student, onClick, showRisk }) {
  const total = Number(student.totalPoints) || 0
  const atRisk = showRisk && (student.isAtRisk ?? total < AT_RISK_THRESHOLD)
  return (
    <button
      type="button"
      onClick={() => onClick?.(student.id)}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50',
        atRisk && 'bg-brand-50/50 dark:bg-brand-950/20',
      )}
    >
      <Avatar name={student.fullNameEn || student.assignedToName} size={34} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-zinc-800 dark:text-zinc-100">
          {student.fullNameEn || student.assignedToName || `#${student.id ?? student.assignedToAccId}`}
        </p>
        <p className="truncate text-xs text-zinc-400">
          {student.className || student.gradeName || 'Student'}
        </p>
      </div>
      <span
        className={cn(
          'text-sm font-extrabold',
          atRisk ? 'text-brand-600 dark:text-brand-400' : 'text-zinc-700 dark:text-zinc-200',
        )}
      >
        {formatNumber(total)}
      </span>
      {atRisk && (
        <Badge tone="danger">
          <AlertTriangle size={11} /> Risk
        </Badge>
      )}
    </button>
  )
}

export default function DashboardPage({ onNavigate }) {
  const { user, role } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState(null)
  const [logs, setLogs] = useState([])
  const [selectedId, setSelectedId] = useState(null)

  const isStudent = role === 'Student'

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      if (isStudent) {
        const me = await rewardsApi.myPoints()
        setStats(me || null)
        setLogs(me?.logs || [])
      } else {
        const [dash, allLogs] = await Promise.all([
          adminApi.dashboard(),
          rewardsApi.logs().catch(() => []),
        ])
        setStats(dash)
        setLogs(allLogs || [])
      }
    } catch (err) {
      setError(err?.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }, [isStudent])

  useEffect(() => {
    load()
  }, [load])

  const atRiskStudents = stats?.atRiskStudents || []
  const topStudents = stats?.topStudents || []
  const recent = (stats?.recentLogs?.length ? stats.recentLogs : logs).slice(0, 8)

  const academic = Number(stats?.academicPoints) || 0
  const practical = Number(stats?.practicalPoints) || 0
  const administrative = Number(stats?.administrativePoints) || 0
  const splitTotal = academic + practical + administrative
  const academicPct = splitTotal ? Math.round((academic / splitTotal) * 100) : 34
  const practicalPct = splitTotal ? Math.round((practical / splitTotal) * 100) : 33

  const metrics = useMemo(() => {
    if (isStudent) {
      return [
        {
          icon: Coins,
          label: 'My balance',
          value: formatNumber(stats?.totalPoints),
          hint: `Starts at ${formatNumber(stats?.startingPoints ?? 100)} · red flag below ${formatNumber(stats?.atRiskThreshold ?? AT_RISK_THRESHOLD)}`,
          tone: stats?.isAtRisk ? 'danger' : 'brand',
        },
        {
          icon: TrendingUp,
          label: 'Earned',
          value: `+${formatNumber(stats?.addedPoints)}`,
          hint: 'All time',
          tone: 'success',
        },
        {
          icon: TrendingDown,
          label: 'Lost',
          value: `-${formatNumber(stats?.deductedPoints)}`,
          hint: 'All time',
          tone: 'danger',
        },
      ]
    }
    return [
      {
        icon: Users,
        label: 'Students',
        value: formatNumber(stats?.studentsCount),
        hint: 'Registered in the school',
        tone: 'neutral',
      },
      {
        icon: Coins,
        label: 'Total balance',
        value: formatNumber(stats?.totalPoints),
        hint: `Average ${formatNumber(
          stats?.studentsCount ? Math.round((stats?.totalPoints || 0) / stats.studentsCount) : 0,
        )} per student`,
        tone: 'brand',
      },
      {
        icon: AlertTriangle,
        label: 'At risk',
        value: formatNumber(stats?.atRiskStudentsCount),
        hint: `Below ${formatNumber(stats?.atRiskThreshold ?? AT_RISK_THRESHOLD)} points`,
        tone: 'danger',
      },
      {
        icon: TrendingUp,
        label: 'Points added',
        value: `+${formatNumber(stats?.pointsAdded)}`,
        hint: 'All time',
        tone: 'success',
      },
      {
        icon: TrendingDown,
        label: 'Points deducted',
        value: `-${formatNumber(stats?.pointsDeducted)}`,
        hint: 'All time',
        tone: 'danger',
      },
    ]
  }, [isStudent, stats])

  if (loading) return <LoadingState label="Loading your dashboard…" />

  if (error) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Reward activity at a glance" />
        <SectionCard>
          <EmptyState
            icon={Activity}
            title="Could not load dashboard"
            description={error}
            action={
              <Button variant="outline" onClick={load}>
                <RefreshCw size={15} /> Retry
              </Button>
            }
          />
        </SectionCard>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title={`Hi, ${user?.fullNameEn?.split(' ')[0] || user?.email || 'there'}`}
        subtitle={
          isStudent
            ? 'Your points, balance and latest rewards.'
            : 'A simple, school-wide view of points, at-risk students and recent activity.'
        }
        action={
          <Button variant="outline" onClick={load}>
            <RefreshCw size={15} /> Refresh
          </Button>
        }
      />

      <div
        className={cn(
          'mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2',
          isStudent ? 'xl:grid-cols-3' : 'xl:grid-cols-5',
        )}
      >
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <SectionCard
          title="Points breakdown"
          subtitle="How the current balance is split across evaluation types"
          icon={BookOpen}
          className="lg:col-span-1"
        >
          <div className="space-y-4">
            <div>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-semibold text-zinc-600 dark:text-zinc-300">
                  <BookOpen size={15} /> Academic
                </span>
                <span className="font-extrabold text-zinc-800 dark:text-zinc-100">{formatNumber(academic)}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400"
                  style={{ width: `${Math.max(2, academicPct)}%` }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-semibold text-zinc-600 dark:text-zinc-300">
                  <BriefcaseBusiness size={15} /> Practical
                </span>
                <span className="font-extrabold text-zinc-800 dark:text-zinc-100">{formatNumber(practical)}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400"
                  style={{ width: `${Math.max(2, practicalPct)}%` }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-semibold text-zinc-600 dark:text-zinc-300">
                  <Shield size={15} /> Administrative
                </span>
                <span className="font-extrabold text-zinc-800 dark:text-zinc-100">{formatNumber(administrative)}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-400"
                  style={{ width: `${Math.max(2, 100 - academicPct - practicalPct)}%` }}
                />
              </div>
            </div>
            <p className="rounded-xl bg-zinc-50 px-3 py-2 text-xs text-zinc-500 dark:bg-zinc-950/50 dark:text-zinc-400">
              Every student starts with {formatNumber(stats?.startingPoints ?? 100)} points, split among three
              evaluation types. A balance below {formatNumber(stats?.atRiskThreshold ?? AT_RISK_THRESHOLD)} is flagged
              in red.
            </p>
          </div>
        </SectionCard>

        {isStudent ? (
          <SectionCard
            title="My history"
            subtitle="Latest rewards and deductions"
            icon={Activity}
            className="lg:col-span-2"
            bodyClassName="p-3"
          >
            {recent.length === 0 ? (
              <EmptyState icon={Activity} title="No activity yet" description="Your point history will appear here." />
            ) : (
              <div className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
                {recent.map((log) => (
                  <div key={log.id} className="flex items-center gap-3 px-2 py-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800">
                      {(log.points ?? 0) >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                        {log.rewardTitle || log.notes || 'Adjustment'}
                      </p>
                      <p className="truncate text-xs text-zinc-400">
                        {reasonType(log)} · {relativeTime(log.logDate)}
                      </p>
                    </div>
                    <Badge tone={(log.points ?? 0) >= 0 ? 'success' : 'danger'}>{formatSigned(log.points)}</Badge>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        ) : (
          <SectionCard
            title="At-risk students"
            subtitle={`${formatNumber(atRiskStudents.length)} shown · below ${formatNumber(
              stats?.atRiskThreshold ?? AT_RISK_THRESHOLD,
            )} points`}
            icon={AlertTriangle}
            className="lg:col-span-2"
            bodyClassName="p-3"
          >
            {atRiskStudents.length === 0 ? (
              <EmptyState
                icon={Trophy}
                title="No at-risk students"
                description="Everyone is currently above the red-flag threshold."
              />
            ) : (
              <div className="flex flex-col gap-1">
                {atRiskStudents.map((student) => (
                  <StudentRow
                    key={student.id}
                    student={student}
                    showRisk
                    onClick={setSelectedId}
                  />
                ))}
              </div>
            )}
          </SectionCard>
        )}

        {!isStudent && (
          <>
            <SectionCard
              title="Top students"
              subtitle="Highest current balances"
              icon={Trophy}
              className="lg:col-span-1"
              bodyClassName="p-3"
              action={
                <Button variant="ghost" size="sm" onClick={() => onNavigate?.('students')}>
                  View all
                </Button>
              }
            >
              {topStudents.length === 0 ? (
                <EmptyState icon={Users} title="No students yet" />
              ) : (
                <div className="flex flex-col gap-1">
                  {topStudents.slice(0, 8).map((student) => (
                    <StudentRow key={student.id} student={student} onClick={setSelectedId} />
                  ))}
                </div>
              )}
            </SectionCard>

            <SectionCard
              title="Recent activity"
              subtitle="Latest point movements"
              icon={Activity}
              className="lg:col-span-2"
              bodyClassName="p-3"
            >
              {recent.length === 0 ? (
                <EmptyState icon={Activity} title="No activity yet" description="Point movements will appear here." />
              ) : (
                <div className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
                  {recent.map((log) => (
                    <button
                      key={log.id}
                      type="button"
                      onClick={() => log.assignedToAccId && setSelectedId(log.assignedToAccId)}
                      className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    >
                      <Avatar name={log.assignedToName || log.rewardTitle} size={34} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                          {log.assignedToName || `#${log.assignedToAccId}`}
                        </p>
                        <p className="truncate text-xs text-zinc-400">
                          {log.rewardTitle || log.notes || 'Points'} · {formatDateTime(log.logDate)}
                        </p>
                      </div>
                      <Badge tone={(log.points ?? 0) >= 0 ? 'success' : 'danger'}>{formatSigned(log.points)}</Badge>
                    </button>
                  ))}
                </div>
              )}
            </SectionCard>
          </>
        )}
      </div>

      {selectedId && (
        <StudentProfileModal studentId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </>
  )
}
