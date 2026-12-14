import { useEffect, useMemo, useState } from 'react'
import { Award, Sparkles, Trophy, Medal, Star, Crown, Lock, ChevronRight } from 'lucide-react'
import { SectionCard, PageHeader, Avatar, Badge, EmptyState, LoadingState, SkeletonCard, SkeletonStatGrid } from '../components/ui'
import { adminApi, studentsApi } from '../lib/api'
import { cn, formatNumber } from '../lib/format'
import { useAuth } from '../context/AuthContext'
import { BADGES, BADGE_CATEGORIES, TIER_ORDER, evaluateBadges, getNextBadge, getTierColor } from '../lib/badges'
import { TYPE_TONE } from '../lib/roles'

export default function BadgesPage() {
  const { role, user } = useAuth()
  const isStudent = role === 'Student'
  const isStaff = ['Teacher', 'Admin', 'Management', 'Manager'].includes(role)

  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedStudentId, setSelectedStudentId] = useState(null)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [selectedBadge, setSelectedBadge] = useState(null)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [tierFilter, setTierFilter] = useState('all')
  const [showOnlyEarned, setShowOnlyEarned] = useState(false)

  // For students: load their own badges
  // For staff: load all students for selection
  useEffect(() => {
    if (isStudent) {
      loadMyBadges()
    } else if (isStaff) {
      loadStudents()
    }
  }, [isStudent, isStaff])

  const loadMyBadges = async () => {
    setLoading(true)
    try {
      const [me, logs] = await Promise.all([
        studentsApi.points(user?.id),
        studentsApi.pointsHistory(user?.id),
      ])
      setSelectedStudent({ ...me, logs: logs || [] })
      setLoading(false)
    } catch (err) {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    setLoading(true)
    try {
      const result = await studentsApi.list({ pageSize: 200 })
      setStudents(result?.items || [])
      setLoading(false)
    } catch (err) {
      setLoading(false)
    }
  }

  const loadStudentBadges = async (studentId) => {
    setLoading(true)
    try {
      const [me, logs] = await Promise.all([
        studentsApi.points(studentId),
        studentsApi.pointsHistory(studentId),
      ])
      setSelectedStudent({ ...me, logs: logs || [] })
      setSelectedStudentId(studentId)
      setLoading(false)
    } catch (err) {
      setLoading(false)
    }
  }

  const earnedBadges = useMemo(() => {
    if (!selectedStudent) return []
    return evaluateBadges(selectedStudent, selectedStudent.logs || [])
  }, [selectedStudent])

  const allBadgesWithStatus = useMemo(() => {
    if (!selectedStudent) return BADGES.map(b => ({ ...b, earned: false, progress: 0 }))
    const logs = selectedStudent.logs || []
    return BADGES.map(badge => ({
      ...badge,
      earned: badge.criteria(selectedStudent, logs),
      progress: Math.min(100, calculateProgress(selectedStudent, logs, badge)),
    }))
  }, [selectedStudent])

  const filteredBadges = useMemo(() => {
    return allBadgesWithStatus.filter(badge => {
      const catMatch = categoryFilter === 'all' || badge.category === categoryFilter
      const tierMatch = tierFilter === 'all' || badge.tier === tierFilter
      const earnedMatch = !showOnlyEarned || badge.earned
      return catMatch && tierMatch && earnedMatch
    })
  }, [allBadgesWithStatus, categoryFilter, tierFilter, showOnlyEarned])

  const nextBadge = useMemo(() => getNextBadge(selectedStudent, selectedStudent?.logs || []), [selectedStudent])

  const stats = useMemo(() => {
    const earned = allBadgesWithStatus.filter(b => b.earned).length
    const total = allBadgesWithStatus.length
    const byTier = {}
    Object.keys(TIER_ORDER).forEach(t => {
      byTier[t] = allBadgesWithStatus.filter(b => b.earned && b.tier === t).length
    })
    return { earned, total, byTier }
  }, [allBadgesWithStatus])

  function calculateProgress(student, logs, badge) {
    if (badge.id.startsWith('academic_')) {
      const target = parseInt(badge.id.split('_')[1])
      return Math.min(100, (student.academicPoints / target) * 100)
    }
    if (badge.id.startsWith('practical_')) {
      const target = parseInt(badge.id.split('_')[1])
      return Math.min(100, (student.practicalPoints / target) * 100)
    }
    if (badge.id.startsWith('admin_')) {
      const target = parseInt(badge.id.split('_')[1])
      return Math.min(100, (student.administrativePoints / target) * 100)
    }
    if (badge.id.startsWith('total_')) {
      const target = parseInt(badge.id.split('_')[1])
      return Math.min(100, (student.totalPoints / target) * 100)
    }
    return 0
  }

  if (loading && !isStudent) return <LoadingState label="Loading students…" />
  if (loading && isStudent && !selectedStudent) return <LoadingState label="Loading your badges…" />

  if (isStudent && !selectedStudent) {
    return (
      <>
        <PageHeader title="My Badges" subtitle="Track your achievements and progress" />
        <SectionCard>
          <SkeletonCard />
        </SectionCard>
      </>
    )
  }

  if (!isStudent && students.length === 0) {
    return (
      <>
        <PageHeader title="Student Badges" subtitle="Select a student to view their achievements" />
        <SectionCard>
          <EmptyState icon={Users} title="No students found" description="No students available in the system." />
        </SectionCard>
      </>
    )
  }

  const categoryOptions = [
    { value: 'all', label: 'All Categories' },
    ...Object.values(BADGE_CATEGORIES).map(c => ({ value: c.toLowerCase().replace(' ', '_'), label: c })),
  ]

  const tierOptions = [
    { value: 'all', label: 'All Tiers' },
    { value: 'bronze', label: 'Bronze' },
    { value: 'silver', label: 'Silver' },
    { value: 'gold', label: 'Gold' },
    { value: 'platinum', label: 'Platinum' },
  ]

  return (
    <>
      <PageHeader
        title={isStudent ? 'My Badges' : 'Student Badges'}
        subtitle={isStudent 
          ? 'Track your achievements, progress, and unlock rewards'
          : 'View and manage student achievements'
        }
        action={!isStudent && (
          <div className="flex items-center gap-2">
            <select
              value={selectedStudentId || ''}
              onChange={(e) => loadStudentBadges(e.target.value)}
              className="h-9 w-64 px-3 text-sm border border-zinc-200 rounded-xl bg-white dark:border-zinc-700 dark:bg-zinc-900"
            >
              <option value="">Select a student…</option>
              {students.map(s => (
                <option key={s.id} value={s.id}>{s.fullNameEn} — {s.className || 'No class'}</option>
              ))}
            </select>
          </div>
        )}
      />

      {!isStudent && !selectedStudent && (
        <div className="mb-6 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900/50">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Select a student from the dropdown above to view their badges and progress.
          </p>
        </div>
      )}

      {selectedStudent && (
        <>
          {/* Progress Summary */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
            <section className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/40">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">Badges Earned</p>
              <p className="mt-1 text-3xl font-extrabold text-emerald-800 dark:text-emerald-200">{stats.earned} / {stats.total}</p>
            </section>
            <section className="rounded-xl bg-amber-50 p-4 dark:bg-amber-950/40">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">Next Badge</p>
              <p className="mt-1 text-lg font-extrabold text-amber-800 dark:text-amber-200 truncate">
                {nextBadge ? nextBadge.name : 'All badges earned!'}
              </p>
            </section>
            <section className="rounded-xl bg-blue-50 p-4 dark:bg-blue-950/40">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">Progress to Next</p>
              <p className="mt-1 text-3xl font-extrabold text-blue-800 dark:text-blue-200">{nextBadge ? `${Math.round(nextBadge.progress)}%` : '100%'}</p>
            </section>
            <section className="rounded-xl bg-brand-50 p-4 dark:bg-brand-950/40">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-400">Total Points</p>
              <p className="mt-1 text-3xl font-extrabold text-brand-800 dark:text-brand-200">{formatNumber(selectedStudent.totalPoints)}</p>
            </section>
          </div>

          {/* Filters */}
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl bg-zinc-50 px-4 py-3 dark:bg-zinc-900/50">
            <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Filters:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 w-40 px-3 text-sm border border-zinc-200 rounded-xl bg-white dark:border-zinc-700 dark:bg-zinc-900"
            >
              <option value="all">All Categories</option>
              {Object.entries(BADGE_CATEGORIES).map(([key, value]) => (
                <option key={key} value={value.toLowerCase().replace(' ', '_')}>{value}</option>
              ))}
            </select>
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="h-9 w-32 px-3 text-sm border border-zinc-200 rounded-xl bg-white dark:border-zinc-700 dark:bg-zinc-900"
            >
              <option value="all">All Tiers</option>
              {tierOptions.slice(1).map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm font-semibold text-zinc-600 dark:text-zinc-400">
              <input
                type="checkbox"
                checked={showOnlyEarned}
                onChange={(e) => setShowOnlyEarned(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-brand-600 focus:ring-brand-500"
              />
              Earned only
            </label>
          </div>

          {/* Badge Grid */}
          <SectionCard title="All Badges" subtitle={`${filteredBadges.length} badges ${showOnlyEarned ? '(earned only)' : ''}`} icon={Award}>
            {filteredBadges.length === 0 ? (
              <EmptyState icon={Award} title="No badges found" description="Try adjusting your filters." />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredBadges.map(badge => (
                  <BadgeCard
                    key={badge.id}
                    badge={badge}
                    onClick={() => setSelectedBadge(badge)}
                  />
                ))}
              </div>
            )}
          </SectionCard>
        </>
      )}

      {/* Badge Detail Modal */}
      {selectedBadge && (
        <BadgeDetailModal badge={selectedBadge} student={selectedStudent} onClose={() => setSelectedBadge(null)} />
      )}

      {/* Student Selector Modal for Staff */}
      {!isStudent && !selectedStudent && (
        <StudentSelectorModal students={students} onSelect={loadStudentBadges} onClose={() => {}} />
      )}
    </>
  )
}

function BadgeCard({ badge, onClick }) {
  const Icon = getIconComponent(badge.icon)
  const tierColor = getTierColor(badge.tier)

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'relative group cursor-pointer rounded-2xl border p-4 transition-all',
        badge.earned
          ? 'border-transparent bg-gradient-to-br from-yellow-50 to-amber-50 dark:from-amber-950/40 dark:to-yellow-950/40 ring-2 ring-amber-300 dark:ring-amber-700'
          : 'border-zinc-200 bg-white hover:border-brand-300 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-brand-700'
      )}
    >
      {badge.earned && (
        <div className="absolute -top-2 -right-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white text-xs font-bold">
            ✓
          </span>
        </div>
      )}

      <div className="flex items-start gap-3">
        <div className={cn(
          'grid h-14 w-14 place-items-center rounded-xl shrink-0',
          badge.earned
            ? `bg-gradient-to-br from-${tierColor}-400 to-${tierColor}-600 text-white`
            : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'
        )}>
          <Icon size={24} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-zinc-900 dark:text-zinc-100 truncate">{badge.name}</h4>
            <Badge tone={TYPE_TONE[badge.category] || 'neutral'} className="text-[10px]">
              {badge.category}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-zinc-500 line-clamp-2">{badge.description}</p>
          <div className="mt-3 flex items-center justify-between">
            <Badge tone={badge.tier} className="text-xs capitalize">{badge.tier}</Badge>
            <div className="flex items-center gap-1 text-xs text-zinc-400">
              <span>{badge.pointsReward} pts</span>
              <Star size={12} className="text-amber-400" />
            </div>
          </div>
          {!badge.earned && badge.progress > 0 && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-zinc-500 mb-1">
                <span>Progress</span>
                <span>{Math.round(badge.progress)}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-600 transition-all duration-500"
                  style={{ width: `${badge.progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </button>
  )
}

function BadgeDetailModal({ badge, student, onClose }) {
  const Icon = getIconComponent(badge.icon)
  const earned = badge.criteria(student, student.logs || [])
  const tierColor = getTierColor(badge.tier)

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900" onClick={e => e.stopPropagation()}>
        <button className="absolute top-4 right-4 grid h-8 w-8 place-items-center rounded-xl text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800" onClick={onClose}>
          <ChevronRight size={18} className="rotate-45" />
        </button>

        <div className="text-center mb-6">
          <div className={cn(
            'inline-grid h-24 w-24 place-items-center rounded-2xl mx-auto mb-4',
            earned
              ? `bg-gradient-to-br from-${tierColor}-400 to-${tierColor}-600 text-white`
              : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800'
          )}>
            <Icon size={40} />
          </div>
          {earned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Earned
            </span>
          )}
          <h3 className="mt-3 text-xl font-extrabold text-zinc-900 dark:text-zinc-50">{badge.name}</h3>
          <Badge tone={badge.tier} className="mt-2 capitalize">{badge.tier} tier</Badge>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-950/50">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{badge.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-950/50">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Category</p>
              <p className="mt-1 font-semibold text-zinc-900 dark:text-zinc-100 capitalize">{badge.category.replace('_', ' ')}</p>
            </div>
            <div className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-950/50">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Reward</p>
              <p className="mt-1 font-extrabold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <Star size={16} /> {badge.pointsReward} points
              </p>
            </div>
          </div>

          {!earned && badge.progress > 0 && (
            <div className="rounded-xl bg-brand-50 p-4 dark:bg-brand-950/40">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-semibold text-brand-700 dark:text-brand-400">Progress to unlock</span>
                <span className="font-extrabold text-brand-700 dark:text-brand-400">{Math.round(badge.progress)}%</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-600"
                  style={{ width: `${badge.progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="text-center text-xs text-zinc-500">
            {earned ? 'Badge unlocked!' : `${100 - Math.round(badge.progress)}% more to go`}
          </div>
        </div>

        <button
          className="mt-6 w-full rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>
  )
}

function StudentSelectorModal({ students, onSelect, onClose }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-zinc-900" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 mb-4">Select a Student</h2>
        <div className="max-h-96 overflow-y-auto space-y-2">
          {students.map(s => (
            <button
              key={s.id}
              onClick={() => onSelect(s.id)}
              className="w-full flex items-center gap-3 rounded-xl p-3 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Avatar name={s.fullNameEn} size={40} />
              <div>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100">{s.fullNameEn}</p>
                <p className="text-xs text-zinc-400">{s.className || 'No class'} · {s.gradeName || 'No grade'}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function getIconComponent(name) {
  const icons = {
    Award: Award,
    Sparkles: Sparkles,
    Trophy: Trophy,
    Medal: Medal,
    Star: Star,
    Crown: Crown,
    Lock: Lock,
    ChevronRight: ChevronRight,
    Users: Users,
    GraduationCap: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 21l-6-6-6 6"/><path d="M17 17l-5-5-5 5"/><path d="M13 13l-3-3-3 3"/></svg>,
    BookOpen: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>,
    Crown: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l3 10h5l-4 4-3.5-3.5L19 22l-7-5-7 5 1.5 4-4-4 5-4z"/></svg>,
    Wrench: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>,
    Tool: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>,
    Hammer: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 12H9a4 4 0 0 0-4 4v4"/><path d="M12 2v20"/><path d="M8 10v14"/><path d="M16 10v14"/></svg>,
    Users: Users,
    UserCheck: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11v6a2 2 0 0 1-2 2h-4"/><polyline points="22 7 18 11 14 7"/></svg>,
    Coins: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="8" r="6"/><circle cx="16" cy="16" r="6"/></svg>,
    Star: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
    Gem: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12l4 9-10 13L2 12z"/><path d="M11 3v18"/><path d="M17 12h-6"/></svg>,
    Zap: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
    Calendar: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    Infinity: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4c-4.97 0-9 4.03-9 9s4.03 9 9 9c2.21 0 4.2-.8 5.81-2.19"/></svg>,
    Sparkles: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M4.93 19.07l2.83-2.83"/><path d="M16.24 7.76l2.83-2.83"/></svg>,
    CheckCircle: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
    Trophy: Trophy,
    Medal: Medal,
    Heart: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>,
    Scale: ({ size }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12V7H5"/><path d="M3 7v10"/><path d="M21 12a2 2 0 0 1-2 2H7"/><path d="M12 7v14"/><path d="M19 7v6"/></svg>,
  }
  return icons[name] || Award
}