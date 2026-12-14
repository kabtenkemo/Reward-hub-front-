import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertTriangle, Trophy, Medal, TrendingUp, Users, ChevronDown } from 'lucide-react'
import { SectionCard, PageHeader, Avatar, Badge, EmptyState, LoadingState, Pagination, Select } from '../components/ui'
import StudentProfileModal from '../components/StudentProfileModal'
import ExportMenu from '../components/ExportMenu'
import { Sparkline } from '../components/charts'
import { studentsApi, referenceApi } from '../lib/api'
import { exportFilename, exportReport } from '../lib/export'
import { cn, formatNumber } from '../lib/format'
import { AT_RISK_THRESHOLD, VIEWER_ROLES } from '../lib/roles'
import { useAuth } from '../context/AuthContext'
import { usePaginationNavigation } from '../hooks/useKeyboardShortcuts'

const EXPORT_COLUMNS = [
  { key: 'rank', header: 'Rank' },
  { key: 'fullNameEn', header: 'Student' },
  { key: 'className', header: 'Class' },
  { key: 'gradeName', header: 'Grade' },
  { key: 'totalPoints', header: 'Points' },
]

const PODIUM = [
  { ring: 'ring-amber-400', bg: 'from-amber-400 to-amber-600', order: 'order-2 sm:translate-y-0', h: 'h-32' },
  { ring: 'ring-zinc-300', bg: 'from-zinc-300 to-zinc-500', order: 'order-1 sm:translate-y-6', h: 'h-24' },
  { ring: 'ring-orange-400', bg: 'from-orange-400 to-orange-600', order: 'order-3 sm:translate-y-6', h: 'h-24' },
]

const PAGE_SIZE = 25

export default function LeaderboardPage() {
  const { role } = useAuth()
  const isStudent = role === 'Student'
  const isStaff = VIEWER_ROLES.includes(role)

  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [grades, setGrades] = useState([])
  const [classes, setClasses] = useState([])
  const [gradeId, setGradeId] = useState('')
  const [classId, setClassId] = useState('')

  const load = useCallback(async (pageNum = 1) => {
    setLoading(true)
    try {
      const data = await studentsApi.leaderboard({ 
        gradeId: gradeId || undefined, 
        classId: classId || undefined, 
        page: pageNum, 
        pageSize: PAGE_SIZE 
      })
      setStudents(data?.items || [])
      setTotalPages(data?.totalPages || 1)
      setTotalCount(data?.totalCount || 0)
      setPage(pageNum)
    } catch {
      setStudents([])
      setTotalPages(1)
      setTotalCount(0)
    } finally {
      setLoading(false)
    }
  }, [gradeId, classId])

  useEffect(() => {
    load(1)
  }, [load])

  // Load grades and classes for staff filter
  useEffect(() => {
    if (!isStaff) return
    Promise.all([
      referenceApi.grades().catch(() => []),
      referenceApi.classes().catch(() => []),
    ]).then(([gradeList, classList]) => {
      setGrades(gradeList || [])
      setClasses(classList || [])
    })
  }, [isStaff])

  // Reset to page 1 when filters change
  useEffect(() => {
    if (page !== 1) setPage(1)
    else load(1)
  }, [gradeId, classId, load, page])

  // Keyboard navigation for pagination
  usePaginationNavigation({
    onNext: () => page < totalPages && load(page + 1),
    onPrev: () => page > 1 && load(page - 1),
    onFirst: () => page !== 1 && load(1),
    onLast: () => page !== totalPages && load(totalPages),
    enabled: totalPages > 1,
  })

  const classOptions = gradeId
    ? classes.filter((c) => String(c.gradeId) === String(gradeId))
    : classes

  const ranked = useMemo(
    () => [...students].sort((a, b) => (b.totalPoints || 0) - (a.totalPoints || 0)),
    [students],
  )
  const top = ranked.slice(0, 3)
  const max = ranked[0]?.totalPoints || 1

  const exportRows = ranked.map((student, index) => ({ ...student, rank: index + 1 + (page - 1) * PAGE_SIZE }))
  const handleExport = (format) =>
    exportReport(format, {
      filename: exportFilename('leaderboard'),
      title: 'Leaderboard',
      subtitle: `${totalCount} students`,
      columns: EXPORT_COLUMNS,
      rows: exportRows,
      summary: [{ label: 'Students', value: totalCount }],
    })

  if (loading) return <LoadingState label="Building the leaderboard…" />

  if (!ranked.length) {
    return (
      <>
        <PageHeader 
          title="Leaderboard" 
          subtitle={isStudent 
            ? "Your class ranking." 
            : "Select a class to view the leaderboard."} 
        />
        <SectionCard>
          <EmptyState icon={Trophy} title="No students yet" description={isStudent ? "No students in your class have points yet." : "Select a class and grade to view the leaderboard."} />
        </SectionCard>
      </>
    )
  }

  const subtitle = isStudent
    ? `Your class ranking — ${formatNumber(totalCount)} students`
    : `${formatNumber(totalCount)} students${gradeId ? ` in ${grades.find(g => g.id === Number(gradeId))?.name || 'selected grade'}` : ''}${classId ? ` / ${classOptions.find(c => c.id === Number(classId))?.name || 'selected class'}` : ''}`

  return (
    <>
      <PageHeader
        title="Leaderboard"
        subtitle={subtitle}
        action={
          <>
            {!isStaff && <span className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
              <Users size={14} /> Your class
            </span>}
            <ExportMenu onExport={handleExport} disabled={!ranked.length} />
          </>
        }
      />

      {isStaff && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-900/50">
          <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Filter by:</span>
          <div className="relative">
            <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <Select
              value={gradeId}
              onChange={(e) => {
                setGradeId(e.target.value)
                setClassId('')
              }}
              className="h-9 w-48 pl-3 pr-8 text-xs appearance-none"
            >
              <option value="">All grades</option>
              {grades.map((grade) => (
                <option key={grade.id} value={grade.id}>{grade.name}</option>
              ))}
            </Select>
          </div>
          <div className="relative">
            <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
            <Select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="h-9 w-48 pl-3 pr-8 text-xs appearance-none"
              disabled={!gradeId}
            >
              <option value="">All classes</option>
              {classOptions.map((cls) => (
                <option key={cls.id} value={cls.id}>{cls.name}</option>
              ))}
            </Select>
          </div>
        </div>
      )}

      <div className="mb-6 grid grid-cols-3 items-end gap-3 sm:gap-5">
        {top.map((student, i) => {
          const style = PODIUM[i]
          const total = Number(student.totalPoints) || 0
          const atRisk = student.isAtRisk ?? total < AT_RISK_THRESHOLD
          const globalRank = i + 1 + (page - 1) * PAGE_SIZE
          return (
            <motion.button
              key={student.id}
              type="button"
              onClick={() => setSelectedId(student.id)}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className={cn('flex flex-col items-center text-left', style.order)}
            >
              <Avatar name={student.fullNameEn} size={i === 0 ? 68 : 56} className={cn('ring-4', style.ring)} />
              <div className="mt-2 flex items-center gap-1 text-xs font-bold">
                {i === 0 ? <Trophy size={14} className="text-amber-500" /> : <Medal size={14} className="text-zinc-400" />}
                <span className="text-zinc-500">#{globalRank}</span>
              </div>
              <p className="mt-0.5 max-w-full truncate text-center text-sm font-bold text-zinc-800 dark:text-zinc-100">
                {student.fullNameEn}
              </p>
              <p className="text-xs text-zinc-400">{student.className || '—'}</p>
              {atRisk && (
                <Badge tone="danger" className="mt-1">
                  <AlertTriangle size={11} /> Risk
                </Badge>
              )}
              <div
                className={cn(
                  'mt-3 flex w-full flex-col items-center justify-center rounded-t-2xl bg-gradient-to-b text-white',
                  style.bg,
                  style.h,
                )}
              >
                <span className="text-2xl font-extrabold">{formatNumber(student.totalPoints)}</span>
                <span className="text-[11px] font-semibold uppercase tracking-wide opacity-80">points</span>
              </div>
            </motion.button>
          )
        })}
      </div>

      <SectionCard title="Full ranking" subtitle={subtitle} icon={TrendingUp} bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 text-left text-xs font-bold uppercase tracking-wide text-zinc-400 dark:border-zinc-800">
                <th className="px-5 py-3.5">#</th>
                <th className="px-5 py-3.5">Student</th>
                <th className="px-5 py-3.5">Class</th>
                <th className="px-5 py-3.5">Progress</th>
                <th className="px-5 py-3.5 text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((student, i) => {
                const total = Number(student.totalPoints) || 0
                const atRisk = student.isAtRisk ?? total < AT_RISK_THRESHOLD
                const globalRank = i + 1 + (page - 1) * PAGE_SIZE
                return (
                  <tr
                    key={student.id}
                    tabIndex={0}
                    role="button"
                    onClick={() => setSelectedId(student.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setSelectedId(student.id)
                      }
                    }}
                    className={cn(
                      'cursor-pointer border-b border-zinc-50 transition-colors last:border-0 hover:bg-zinc-50 dark:border-zinc-800/60 dark:hover:bg-zinc-800/40',
                      atRisk && 'bg-brand-50/40 dark:bg-brand-950/20',
                    )}
                  >
                    <td className="px-5 py-3.5 font-bold text-zinc-400">{globalRank}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={student.fullNameEn} size={32} />
                        <span className="font-semibold text-zinc-800 dark:text-zinc-100">{student.fullNameEn}</span>
                        {atRisk && (
                          <Badge tone="danger">
                            <AlertTriangle size={11} /> Risk
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-500">{student.className || '—'}</td>
                    <td className="w-56 px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                          <div
                            className={cn(
                              'h-full rounded-full bg-gradient-to-r',
                              atRisk ? 'from-brand-500 to-rose-500' : 'from-emerald-500 to-teal-400',
                            )}
                            style={{ width: `${Math.max(2, (total / max) * 100)}%` }}
                          />
                        </div>
                        <Sparkline data={[0, total]} width={40} height={20} color={atRisk ? '#e11d2a' : '#10b981'} />
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Badge tone={atRisk ? 'danger' : 'success'}>{formatNumber(total)}</Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={load} />
      </SectionCard>

      {selectedId && (
        <StudentProfileModal studentId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </>
  )
}
