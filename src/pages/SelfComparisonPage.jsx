import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, ArrowDownRight, Minus, TrendingUp, TrendingDown, Activity, Target, Trophy, Calendar, Clock, RefreshCw } from 'lucide-react'
import { SectionCard, PageHeader, Avatar, Badge, EmptyState, LoadingState, SkeletonCard, SkeletonChart } from '../components/ui'
import { studentsApi } from '../lib/api'
import { adminApi } from '../lib/api'
import { cn, formatNumber, formatSigned, formatDateTime, relativeTime } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { AT_RISK_THRESHOLD } from '../lib/roles'
import { LineChart, ComparisonBarChart, ProgressRing } from '../components/charts'
import { AreaChart } from '../components/charts'

export default function SelfComparisonPage() {
  const { user, role } = useAuth()
  const isStudent = role === 'Student'

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [period, setPeriod] = useState('weekly')
  const [weeks, setWeeks] = useState(12)

  const load = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    setError('')
    try {
      const [me, trend] = await Promise.all([
        studentsApi.points(user.id),
        isStudent 
          ? adminApi.studentTrend(user.id, { weeks })
          : adminApi.studentTrend(user.id, { weeks }),
      ])
      setData({ me, trend })
    } catch (err) {
      setError(err?.message || 'Could not load comparison data.')
    } finally {
      setLoading(false)
    }
  }, [user?.id, weeks, isStudent])

  useEffect(() => {
    load()
  }, [load])

  if (loading) return <LoadingState label="Loading your progress…" />
  if (error) return <EmptyState icon={AlertTriangle} title="Could not load data" description={error} action={<Button variant="outline" onClick={load}><RefreshCw size={15} /> Retry</Button>} />
  if (!data?.me) return <EmptyState icon={Activity} title="No data available" description="Start earning points to see your progress!" />

  const { me, trend } = data
  const total = Number(me.totalPoints) || 0
  const atRisk = total < AT_RISK_THRESHOLD

  const weeklyLabels = trend?.labels || []
  const weeklyPoints = trend?.weeklyPoints || []
  const cumulativePoints = trend?.cumulativePoints || []

  const thisWeek = weeklyPoints[weeklyPoints.length - 1] || 0
  const lastWeek = weeklyPoints[weeklyPoints.length - 2] || 0
  const weekChange = thisWeek - lastWeek
  const weekChangePct = lastWeek !== 0 ? Math.round((weekChange / Math.abs(lastWeek)) * 100) : 0

  const thisMonth = weeklyPoints.slice(-4).reduce((a, b) => a + b, 0)
  const lastMonth = weeklyPoints.slice(-8, -4).reduce((a, b) => a + b, 0)
  const monthChange = thisMonth - lastMonth
  const monthChangePct = lastMonth !== 0 ? Math.round((monthChange / Math.abs(lastMonth)) * 100) : 0

  const totalGained = weeklyPoints.reduce((a, b) => a + b, 0)
  const avgWeekly = weeklyPoints.length ? Math.round(totalGained / weeklyPoints.length) : 0
  const bestWeek = Math.max(...weeklyPoints, 0)
  const worstWeek = Math.min(...weeklyPoints, 0)

  const academic = Number(me.academicPoints) || 0
  const practical = Number(me.practicalPoints) || 0
  const administrative = Number(me.administrativePoints) || 0
  const splitTotal = academic + practical + administrative
  const academicPct = splitTotal ? Math.round((academic / splitTotal) * 100) : 34
  const practicalPct = splitTotal ? Math.round((practical / splitTotal) * 100) : 33
  const adminPct = splitTotal ? Math.round((administrative / splitTotal) * 100) : 33

  const chartData = weeklyLabels.map((label, i) => ({
    label,
    weekly: weeklyPoints[i],
    cumulative: cumulativePoints[i],
  }))

  const chartSeries = [
    { key: 'weekly', label: 'Weekly Points', color: '#e11d2a' },
    { key: 'cumulative', label: 'Cumulative', color: '#10b981' },
  ]

  const comparisonData = [
    { label: 'This Week', thisWeek, lastWeek },
    { label: 'This Month', thisMonth, lastMonth },
  ]

  return (
    <>
      <PageHeader
        title="Progress Tracker"
        subtitle={isStudent ? "Your weekly & monthly point trends" : `${me?.fullNameEn || 'Student'}'s progress overview`}
        action={
          <div className="flex items-center gap-2">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="h-9 w-32 px-3 text-sm border border-zinc-200 rounded-xl bg-white dark:border-zinc-700 dark:bg-zinc-900"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <select
              value={weeks}
              onChange={(e) => { setWeeks(Number(e.target.value)); load(); }}
              className="h-9 w-24 px-3 text-sm border border-zinc-200 rounded-xl bg-white dark:border-zinc-700 dark:bg-zinc-900"
            >
              <option value={4}>4 Weeks</option>
              <option value={8}>8 Weeks</option>
              <option value={12}>12 Weeks</option>
              <option value={24}>24 Weeks</option>
            </select>
            <Button variant="outline" onClick={load}><RefreshCw size={15} /> Refresh</Button>
          </div>
        }
      />

      {/* Key Metrics */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <SectionCard className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">This Week</p>
              <p className="mt-1 text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">{formatSigned(thisWeek)}</p>
            </div>
            <div className={cn('rounded-xl p-3', weekChange >= 0 ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'bg-brand-50 dark:bg-brand-950/40')}>
              {weekChange >= 0 ? (
                <TrendingUp size={20} className="text-emerald-600 dark:text-emerald-400" />
              ) : (
                <TrendingDown size={20} className="text-brand-600 dark:text-brand-400" />
              )}
            </div>
          </div>
          <p className="mt-2 text-sm font-semibold text-zinc-500">
            {weekChange >= 0 ? '+' : ''}{formatNumber(weekChange)} ({weekChangePct >= 0 ? '+' : ''}{weekChangePct}%)
          </p>
        </SectionCard>

        <SectionCard className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">This Month</p>
              <p className="mt-1 text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">{formatSigned(thisMonth)}</p>
            </div>
            <div className={cn('rounded-xl p-3', monthChange >= 0 ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'bg-brand-50 dark:bg-brand-950/40')}>
              {monthChange >= 0 ? <TrendingUp size={20} className="text-emerald-600 dark:text-emerald-400" /> : <TrendingDown size={20} className="text-brand-600 dark:text-brand-400" />}
            </div>
          </div>
          <p className="mt-2 text-sm font-semibold text-zinc-500">
            {monthChange >= 0 ? '+' : ''}{formatNumber(monthChange)} ({monthChangePct >= 0 ? '+' : ''}{monthChangePct}%)
          </p>
        </SectionCard>

        <SectionCard className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Avg / Week</p>
              <p className="mt-1 text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">{formatSigned(avgWeekly)}</p>
            </div>
            <div className="rounded-xl p-3 bg-blue-50 dark:bg-blue-950/40">
              <Target size={20} className="text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <p className="mt-2 text-sm font-semibold text-zinc-500">Best: {formatSigned(bestWeek)} | Worst: {formatSigned(worstWeek)}</p>
        </SectionCard>

        <SectionCard className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Total Gained</p>
              <p className="mt-1 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">+{formatNumber(totalGained)}</p>
            </div>
            <div className="rounded-xl p-3 bg-emerald-50 dark:bg-emerald-950/40">
              <Trophy size={20} className="text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <p className="mt-2 text-sm font-semibold text-zinc-500">Over {weeks} weeks</p>
        </SectionCard>

        <SectionCard className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Current Rank</p>
              <p className="mt-1 text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">#{formatNumber(me.rank || 0)}</p>
            </div>
            <div className="rounded-xl p-3 bg-amber-50 dark:bg-amber-950/40">
              <Trophy size={20} className="text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <p className="mt-2 text-sm font-semibold text-zinc-500">of {formatNumber(me.studentsCount || 0)} students</p>
        </SectionCard>
      </div>

      {/* Trend Chart */}
      <SectionCard title="Points Trend" subtitle={`Weekly points over the last ${weeks} weeks`} icon={Activity} className="mb-6">
        <div className="h-80">
          <AreaChart 
            data={chartData} 
            series={chartSeries} 
            height={280} 
          />
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[11px] font-semibold text-zinc-400">
          {chartData.filter((_, i) => i % Math.ceil(chartData.length / 8 || 1) === 0).map(d => (
            <span key={d.label}>{d.label}</span>
          ))}
        </div>
      </SectionCard>

      {/* Comparison Chart */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionCard title="Week vs Week" subtitle="This week compared to last week" icon={Calendar}>
          <ComparisonBarChart
            data={comparisonData}
            series={[
              { key: 'thisWeek', label: 'This Week', color: '#e11d2a' },
              { key: 'lastWeek', label: 'Last Week', color: '#fb7185' },
            ]}
            height={240}
          />
        </SectionCard>

        <SectionCard title="Month vs Month" subtitle="This month compared to last month" icon={Calendar}>
          <ComparisonBarChart
            data={comparisonData}
            series={[
              { key: 'thisMonth', label: 'This Month', color: '#10b981' },
              { key: 'lastMonth', label: 'Last Month', color: '#6ee7b7' },
            ]}
            height={240}
          />
        </SectionCard>
      </div>

      {/* Category Breakdown */}
      <SectionCard title="Points by Category" subtitle="How your points are distributed" icon={Target}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CategoryCard
            label="Academic"
            value={academic}
            percentage={academicPct}
            color="emerald"
            icon={<BookOpen size={20} />}
          />
          <CategoryCard
            label="Practical"
            value={practical}
            percentage={practicalPct}
            color="amber"
            icon={<BriefcaseBusiness size={20} />}
          />
          <CategoryCard
            label="Administrative"
            value={administrative}
            percentage={adminPct}
            color="blue"
            icon={<Shield size={20} />}
          />
        </div>
      </SectionCard>

      {/* Recent Activity */}
      <SectionCard title="Recent Activity" subtitle="Latest point movements" icon={Activity} className="mb-6" bodyClassName="p-3">
        {(me.logs || []).slice(0, 10).length === 0 ? (
          <EmptyState icon={Activity} title="No recent activity" description="Your point history will appear here." />
        ) : (
          <div className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
            {(me.logs || []).slice(0, 10).map(log => (
              <div key={log.id} className="flex items-center gap-3 px-2 py-2.5">
                <span className={cn('grid h-9 w-9 place-items-center rounded-xl', log.points >= 0 ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50' : 'bg-brand-50 text-brand-600 dark:bg-brand-950/50')}>
                  {log.points >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-zinc-800 dark:text-zinc-100">{log.rewardTitle || log.notes || 'Adjustment'}</p>
                  <p className="truncate text-xs text-zinc-400">{relativeTime(log.logDate)}</p>
                </div>
                <Badge tone={log.points >= 0 ? 'success' : 'danger'}>{formatSigned(log.points)}</Badge>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </>
  )
}

function CategoryCard({ label, value, percentage, color, icon }) {
  return (
    <div className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-950/50">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={cn('grid h-10 w-10 place-items-center rounded-xl', `bg-${color}-100 text-${color}-600 dark:bg-${color}-950/40 dark:text-${color}-400`)}>
            {icon}
          </span>
          <span className="text-sm font-semibold text-zinc-600 dark:text-zinc-400">{label}</span>
        </div>
        <Badge tone={color === 'emerald' ? 'success' : color === 'amber' ? 'warning' : 'info'}>{percentage}%</Badge>
      </div>
      <div className="mt-3">
        <p className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-100">{formatNumber(value)}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div className="h-full rounded-full" style={{ width: `${Math.max(2, percentage)}%`, backgroundColor: `var(--color-${color}-500)` }} />
        </div>
      </div>
    </div>
  )
}

// Import missing icons
import { BookOpen, BriefcaseBusiness, Shield, AlertTriangle } from 'lucide-react'