import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ChevronRight, RefreshCw, Search, Users } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Input,
  LoadingState,
  PageHeader,
  SectionCard,
  Select,
} from '../components/ui'
import StudentProfileModal from '../components/StudentProfileModal'
import { referenceApi, studentsApi } from '../lib/api'
import { cn, formatNumber } from '../lib/format'
import { AT_RISK_THRESHOLD } from '../lib/roles'
import { useKeyboardShortcuts, SHORTCUTS } from '../hooks/useKeyboardShortcuts'

export default function StudentsPage() {
  const [students, setStudents] = useState([])
  const [grades, setGrades] = useState([])
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [gradeId, setGradeId] = useState('')
  const [classId, setClassId] = useState('')
  const [risk, setRisk] = useState('all')
  const [selectedId, setSelectedId] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    Promise.all([
      referenceApi.grades().catch(() => []),
      referenceApi.classes().catch(() => []),
    ]).then(([gradeList, classList]) => {
      setGrades(gradeList || [])
      setClasses(classList || [])
    })
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await studentsApi.list({
        gradeId: gradeId || undefined,
        classId: classId || undefined,
        search: debouncedSearch || undefined,
        pageSize: 200,
      })
      setStudents(result?.items || [])
    } catch (err) {
      setError(err?.message || 'Could not load students.')
      setStudents([])
    } finally {
      setLoading(false)
    }
  }, [gradeId, classId, debouncedSearch])

  useEffect(() => {
    load()
  }, [load])

  const classOptions = gradeId
    ? classes.filter((c) => String(c.gradeId) === String(gradeId))
    : classes

  // Keyboard shortcuts for student rows
  useKeyboardShortcuts([
    SHORTCUTS.OPEN_PROFILE(() => {
      // This will be handled by the row's onKeyDown
    }),
    SHORTCUTS.CLOSE_MODAL(() => setSelectedId(null)),
  ], [selectedId])

  const visible = useMemo(() => {
    const list = students.filter((student) => {
      const atRisk = Boolean(student.isAtRisk ?? Number(student.totalPoints) < AT_RISK_THRESHOLD)
      if (risk === 'risk') return atRisk
      if (risk === 'safe') return !atRisk
      return true
    })
    return [...list].sort((a, b) => (a.fullNameEn || '').localeCompare(b.fullNameEn || ''))
  }, [students, risk])

  const atRiskCount = students.filter(
    (student) => student.isAtRisk ?? Number(student.totalPoints) < AT_RISK_THRESHOLD,
  ).length

  return (
    <>
      <PageHeader
        title="Students"
        subtitle="Open any student to view their profile, balance and complete reward history."
        action={
          <Button variant="outline" onClick={load}>
            <RefreshCw size={15} /> Refresh
          </Button>
        }
      />

      <SectionCard
        title="Student directory"
        subtitle={`${formatNumber(visible.length)} students · ${formatNumber(atRiskCount)} below ${AT_RISK_THRESHOLD} points`}
        icon={Users}
        bodyClassName="p-0"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or email…"
                className="h-9 w-52 pl-9 text-xs"
              />
            </div>
            <Select
              value={gradeId}
              onChange={(event) => {
                setGradeId(event.target.value)
                setClassId('')
              }}
              className="h-9 w-36 text-xs"
            >
              <option value="">All grades</option>
              {grades.map((grade) => (
                <option key={grade.id} value={grade.id}>{grade.name}</option>
              ))}
            </Select>
            <Select
              value={classId}
              onChange={(event) => setClassId(event.target.value)}
              className="h-9 w-36 text-xs"
            >
              <option value="">All classes</option>
              {classOptions.map((cls) => (
                <option key={cls.id} value={cls.id}>{cls.name}</option>
              ))}
            </Select>
            <Select
              value={risk}
              onChange={(event) => setRisk(event.target.value)}
              className="h-9 w-32 text-xs"
            >
              <option value="all">All students</option>
              <option value="risk">At risk</option>
              <option value="safe">On track</option>
            </Select>
          </div>
        }
      >
        {loading ? (
          <LoadingState label="Loading students…" />
        ) : error ? (
          <EmptyState
            icon={AlertTriangle}
            title="Could not load students"
            description={error}
            action={
              <Button variant="outline" onClick={load}>
                <RefreshCw size={15} /> Retry
              </Button>
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState icon={Users} title="No students found" description="Try a different search or filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-100 text-left text-xs font-bold uppercase tracking-wide text-zinc-400 dark:border-zinc-800">
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Academic</th>
                  <th className="px-5 py-3">Practical</th>
                  <th className="px-5 py-3">Administrative</th>
                  <th className="px-5 py-3 text-right">Balance</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {visible.map((student) => {
                  const total = Number(student.totalPoints) || 0
                  const atRisk = Boolean(student.isAtRisk ?? total < AT_RISK_THRESHOLD)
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
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={student.fullNameEn} size={32} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-semibold text-zinc-800 dark:text-zinc-100">
                                {student.fullNameEn}
                              </span>
                              {atRisk && (
                                <Badge tone="danger" className="shrink-0">
                                  <AlertTriangle size={11} /> Risk
                                </Badge>
                              )}
                            </div>
                            <p className="truncate text-xs text-zinc-400">{student.email || '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-zinc-500">{student.className || '—'}</td>
                      <td className="px-5 py-3 text-zinc-500">{formatNumber(student.academicPoints)}</td>
                      <td className="px-5 py-3 text-zinc-500">{formatNumber(student.practicalPoints)}</td>
                      <td className="px-5 py-3 text-zinc-500">{formatNumber(student.administrativePoints ?? 0)}</td>
                      <td className="px-5 py-3 text-right">
                        <span
                          className={cn(
                            'text-base font-extrabold',
                            atRisk ? 'text-brand-600 dark:text-brand-400' : 'text-zinc-800 dark:text-zinc-100',
                          )}
                        >
                          {formatNumber(total)}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right text-zinc-300">
                        <ChevronRight size={16} className="ml-auto" />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {selectedId && (
        <StudentProfileModal studentId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </>
  )
}
