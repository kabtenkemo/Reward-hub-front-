import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, ArrowUpRight, Download, RefreshCw, Shield, UserCheck, Users, TrendingUp, Target } from 'lucide-react'
import { SectionCard, PageHeader, Avatar, Badge, EmptyState, LoadingState, Button, Select, Pagination } from '../components/ui'
import StudentProfileModal from '../components/StudentProfileModal'
import ExportMenu from '../components/ExportMenu'
import { adminApi } from '../lib/api'
import { exportFilename, exportReport } from '../lib/export'
import { cn, formatNumber, formatDateTime } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { AT_RISK_THRESHOLD } from '../lib/roles'
import { usePaginationNavigation } from '../hooks/useKeyboardShortcuts'

const PAGE_SIZE = 20

export default function AtRiskDashboardPage() {
  const { role } = useAuth()
  const isStaff = ['Teacher', 'Admin', 'Management', 'Manager'].includes(role)

  if (!isStaff) {
    return (
      <>
        <PageHeader title="Access Denied" subtitle="This page is for staff only." />
        <SectionCard>
          <EmptyState icon={Shield} title="Insufficient permissions" description="Only teachers and administrators can view the at-risk dashboard." />
        </SectionCard>
      </>
    )
  }

  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [threshold, setThreshold] = useState(70)
  const [selectedId, setSelectedId] = useState(null)
  const [summary, setSummary] = useState(null)

  const load = useCallback(async (pageNum = 1) => {
    setLoading(true)
    setError('')
    try {
      const [data, sum] = await Promise.all([
        adminApi.atRiskStudents({ threshold, page: pageNum, pageSize: PAGE_SIZE }),
        adminApi.atRiskStudents({ threshold, page: 1, pageSize: 1 }) // Just for summary
      ])
      setStudents(data?.students || [])
      setTotalPages(data?.totalPages || 1)
      setTotalCount(data?.count || 0)
      setPage(pageNum)
      setSummary({
        count: data?.count || 0,
        threshold: data?.threshold || threshold
      })
    } catch (err) {
      setError(err?.message || 'Could not load at-risk students.')
      setStudents([])
    } finally {
      setLoading(false)
    }
  }, [threshold])

  useEffect(() => {
    load(1)
  }, [load])

  // Reset to page 1 when threshold changes
  useEffect(() => {
    if (page !== 1) setPage(1)
    else load(1)
  }, [threshold, load])

  // Keyboard navigation
  usePaginationNavigation({
    onNext: () => page < totalPages && load(page + 1),
    onPrev: () => page > 1 && load(page - 1),
    onFirst: () => page !== 1 && load(1),
    onLast: () => page !== totalPages && load(totalPages),
    enabled: totalPages > 1,
  })

  const riskLevels = [
    { label: 'Critical (< 40)', value: 40, color: 'danger' },
    { label: 'High (40-54)', value: 54, color: 'danger' },
    { label: 'Medium (55-69)', value: 69, color: 'warning' },
    { label: 'Standard (70)', value: 70, color: 'neutral' },
  ]

  const exportRows = students.map((student, index) => ({
    rank: index + 1 + (page - 1) * PAGE_SIZE,
    student: student.FullNameEn,
    class: student.ClassName || '—',
    grade: student.GradeName || '—',
    totalPoints: student.TotalPoints,
    academic: student.AcademicPoints,
    practical: student.PracticalPoints,
    administrative: student.AdministrativePoints,
    pointsToThreshold: threshold - student.TotalPoints
  }))

  const handleExport = (format) =>
    exportReport(format, {
      filename: exportFilename('at-risk-students'),
      title: 'At-Risk Students Report',
      subtitle: `${totalCount} students below ${threshold} points`,
      columns: [
        { key: 'rank', header: 'Rank' },
        { key: 'student', header: 'Student' },
        { key: 'class', header: 'Class' },
        { key: 'grade', header: 'Grade' },
        { key: 'totalPoints', header: 'Total Points' },
        { key: 'academic', header: 'Academic' },
        { key: 'practical', header: 'Practical' },
        { key: 'administrative', header: 'Administrative' },
        { key: 'pointsToThreshold', header: 'Points to Safe' },
      ],
      rows: exportRows,
      summary: [
        { label: 'Total At-Risk', value: totalCount },
        { label: 'Threshold', value: threshold },
        { label: 'Generated', value: new Date().toLocaleDateString() },
      ],
    })

  if (loading) return <LoadingState label="Loading at-risk dashboard…" />

  if (error) {
    return (
      <>
        <PageHeader title="At-Risk Dashboard" subtitle="Students below the safety threshold" />
        <SectionCard>
          <EmptyState icon={AlertTriangle} title="Could not load data" description={error} action={<Button variant="outline" onClick={() => load(page)}><RefreshCw size={15} /> Retry</Button>} />
        </SectionCard>
      </>
    )
  }

  const criticalCount = students.filter(s => s.TotalPoints < 40).length
  const highCount = students.filter(s => s.TotalPoints >= 40 && s.TotalPoints < 55).length
  const mediumCount = students.filter(s => s.TotalPoints >= 55 && s.TotalPoints < 70).length

  return (
    <>
      <PageHeader
        title="At-Risk Dashboard"
        subtitle={`${formatNumber(totalCount)} students below ${threshold} points · Requiring intervention`}
        action={
          <div className="flex items-center gap-2">
            <ExportMenu onExport={handleExport} disabled={students.length === 0} />
          </div>
        }
      />

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <SectionCard className="p-4" title="Total At Risk" subtitle={`${formatNumber(criticalCount + highCount + mediumCount)} students`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-extrabold text-brand-600 dark:text-brand-400">{formatNumber(totalCount)}</p>
              <p className="text-xs text-zinc-400">Below {threshold} points</p>
            </div>
            <div className="grid h-14 w-14 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <AlertTriangle size={24} />
            </div>
          </div>
        </SectionCard>
        <SectionCard className="p-4" title="Critical" subtitle="< 40 points">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-extrabold text-red-600 dark:text-red-400">{formatNumber(criticalCount)}</p>
              <p className="text-xs text-zinc-400">Immediate action needed</p>
            </div>
            <div className="grid h-14 w-14 place-items-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400">
              <Shield size={24} />
            </div>
          </div>
        </SectionCard>
        <SectionCard className="p-4" title="High Risk" subtitle="40-54 points">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-extrabold text-orange-600 dark:text-orange-400">{formatNumber(highCount)}</p>
              <p className="text-xs text-zinc-400">Close monitoring</p>
            </div>
            <div className="grid h-14 w-14 place-items-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400">
              <Target size={24} />
            </div>
          </div>
        </SectionCard>
        <SectionCard className="p-4" title="Medium Risk" subtitle="55-69 points">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-400">{formatNumber(mediumCount)}</p>
              <p className="text-xs text-zinc-400">Preventive support</p>
            </div>
            <div className="grid h-14 w-14 place-items-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
              <TrendingUp size={24} />
            </div>
          </div>
        </SectionCard>
        <SectionCard className="p-4" title="Threshold" subtitle="Adjust safety line">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">{threshold}</p>
              <p className="text-xs text-zinc-400">Current safety threshold</p>
            </div>
            <Select
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="w-28"
            >
              {riskLevels.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </Select>
          </div>
        </SectionCard>
      </div>

      {/* Risk Distribution */}
      <SectionCard title="Risk Distribution" subtitle="Breakdown by severity level" icon={Target} className="mb-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {[
            { label: 'Critical', count: criticalCount, color: 'red', icon: Shield, bg: 'bg-red-50 dark:bg-red-950/40', text: 'text-red-600 dark:text-red-400' },
            { label: 'High', count: highCount, color: 'orange', icon: Target, bg: 'bg-orange-50 dark:bg-orange-950/40', text: 'text-orange-600 dark:text-orange-400' },
            { label: 'Medium', count: mediumCount, color: 'amber', icon: TrendingUp, bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-600 dark:text-amber-400' },
            { label: 'Safe', count: totalCount - criticalCount - highCount - mediumCount, color: 'emerald', icon: UserCheck, bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'text-emerald-600 dark:text-emerald-400' },
          ].map((r) => (
            <div key={r.label} className={cn('rounded-xl p-4 text-center', r.bg)}>
              <div className={cn('grid h-12 w-12 place-items-center rounded-xl mx-auto mb-2', r.text)}>
                <r.icon size={24} />
              </div>
              <p className={cn('text-2xl font-extrabold', r.text)}>{formatNumber(r.count)}</p>
              <p className="text-xs text-zinc-500">{r.label}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Student Table */}
      <SectionCard title="At-Risk Students" subtitle={`${formatNumber(students.length)} shown of ${formatNumber(totalCount)} total`} icon={Users} bodyClassName="p-0">
        {students.length === 0 ? (
          <EmptyState icon={UserCheck} title="No at-risk students" description="All students are above the threshold." />
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-100 text-left text-xs font-bold uppercase tracking-wide text-zinc-400 dark:border-zinc-800">
                    <th className="px-5 py-3">Rank</th>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">Class</th>
                    <th className="px-5 py-3">Academic</th>
                    <th className="px-5 py-3">Practical</th>
                    <th className="px-5 py-3">Admin</th>
                    <th className="px-5 py-3 text-right">Total</th>
                    <th className="px-5 py-3 text-right">To Safe</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, i) => {
                    const total = Number(student.TotalPoints) || 0
                    const pointsToSafe = threshold - total
                    const globalRank = i + 1 + (page - 1) * PAGE_SIZE
                    const isCritical = total < 40
                    const isHigh = total >= 40 && total < 55
                    const isMedium = total >= 55 && total < 70

                    return (
                    <tr
                      key={student.Id}
                      tabIndex={0}
                      role="button"
                      onClick={() => setSelectedId(student.Id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          setSelectedId(student.Id)
                        }
                      }}
                      className={cn(
                        'cursor-pointer border-b border-zinc-50 transition-colors last:border-0 hover:bg-zinc-50 dark:border-zinc-800/60 dark:hover:bg-zinc-800/40',
                        isCritical && 'bg-red-50/50 dark:bg-red-950/20',
                        isHigh && 'bg-orange-50/50 dark:bg-orange-950/20',
                        isMedium && 'bg-amber-50/50 dark:bg-amber-950/20',
                      )}
                    >
                      <td className="px-5 py-3 font-bold text-zinc-400">{globalRank}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={student.FullNameEn} size={32} />
                          <span className="font-semibold text-zinc-800 dark:text-zinc-100">{student.FullNameEn}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-zinc-500">{student.ClassName || '—'}</td>
                      <td className="px-5 py-3 text-zinc-500">{formatNumber(student.AcademicPoints)}</td>
                      <td className="px-5 py-3 text-zinc-500">{formatNumber(student.PracticalPoints)}</td>
                      <td className="px-5 py-3 text-zinc-500">{formatNumber(student.AdministrativePoints)}</td>
                      <td className="px-5 py-3 text-right">
                        <span className={cn('font-extrabold', total < threshold ? 'text-brand-600 dark:text-brand-400' : 'text-zinc-800 dark:text-zinc-100')}>
                          {formatNumber(total)}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Badge tone={pointsToSafe > 30 ? 'danger' : pointsToSafe > 15 ? 'warning' : 'success'}>
                          +{formatNumber(pointsToSafe)}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-right text-zinc-300">
                        {isCritical && <Badge tone="danger" className="text-xs"><Shield size={10} /> Critical</Badge>}
                        {isHigh && <Badge tone="warning" className="text-xs">High</Badge>}
                        {isMedium && <Badge tone="neutral" className="text-xs">Medium</Badge>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800">
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={load} />
            </div>
          </div>
        </SectionCard>

      {selectedId && (
        <StudentProfileModal studentId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </>
  )
}