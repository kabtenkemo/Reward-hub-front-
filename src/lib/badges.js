// Badge/Achievement Definitions
// Each badge has criteria that can be evaluated against student data

export const BADGE_CATEGORIES = {
  ACADEMIC: 'Academic',
  PRACTICAL: 'Practical',
  ADMINISTRATIVE: 'Administrative',
  STREAK: 'Streak',
  MILESTONE: 'Milestone',
  SOCIAL: 'Social',
  SPECIAL: 'Special',
}

export const BADGES = [
  // Academic Milestones
  {
    id: 'academic_50',
    name: 'Academic Rising Star',
    description: 'Earned 50 Academic points',
    icon: 'Award',
    category: BADGE_CATEGORIES.ACADEMIC,
    color: 'emerald',
    criteria: (student) => (student?.academicPoints ?? 0) >= 50,
    pointsReward: 10,
    tier: 'bronze',
  },
  {
    id: 'academic_100',
    name: 'Academic Scholar',
    description: 'Earned 100 Academic points',
    icon: 'GraduationCap',
    category: BADGE_CATEGORIES.ACADEMIC,
    color: 'emerald',
    criteria: (student) => (student?.academicPoints ?? 0) >= 100,
    pointsReward: 25,
    tier: 'silver',
  },
  {
    id: 'academic_250',
    name: 'Academic Master',
    description: 'Earned 250 Academic points',
    icon: 'BookOpen',
    category: BADGE_CATEGORIES.ACADEMIC,
    color: 'emerald',
    criteria: (student) => (student?.academicPoints ?? 0) >= 250,
    pointsReward: 50,
    tier: 'gold',
  },
  {
    id: 'academic_500',
    name: 'Academic Legend',
    description: 'Earned 500 Academic points',
    icon: 'Crown',
    category: BADGE_CATEGORIES.ACADEMIC,
    color: 'emerald',
    criteria: (student) => (student?.academicPoints ?? 0) >= 500,
    pointsReward: 100,
    tier: 'platinum',
  },

  // Practical Milestones
  {
    id: 'practical_50',
    name: 'Hands-On Learner',
    description: 'Earned 50 Practical points',
    icon: 'Wrench',
    category: BADGE_CATEGORIES.PRACTICAL,
    color: 'amber',
    criteria: (student) => (student?.practicalPoints ?? 0) >= 50,
    pointsReward: 10,
    tier: 'bronze',
  },
  {
    id: 'practical_100',
    name: 'Practical Pro',
    description: 'Earned 100 Practical points',
    icon: 'Tool',
    category: BADGE_CATEGORIES.PRACTICAL,
    color: 'amber',
    criteria: (student) => (student?.practicalPoints ?? 0) >= 100,
    pointsReward: 25,
    tier: 'silver',
  },
  {
    id: 'practical_250',
    name: 'Master Builder',
    description: 'Earned 250 Practical points',
    icon: 'Hammer',
    category: BADGE_CATEGORIES.PRACTICAL,
    color: 'amber',
    criteria: (student) => (student?.practicalPoints ?? 0) >= 250,
    pointsReward: 50,
    tier: 'gold',
  },

  // Administrative Milestones
  {
    id: 'admin_50',
    name: 'Leadership Initiate',
    description: 'Earned 50 Administrative points',
    icon: 'Users',
    category: BADGE_CATEGORIES.ADMINISTRATIVE,
    color: 'blue',
    criteria: (student) => (student?.administrativePoints ?? 0) >= 50,
    pointsReward: 10,
    tier: 'bronze',
  },
  {
    id: 'admin_100',
    name: 'Team Coordinator',
    description: 'Earned 100 Administrative points',
    icon: 'UserCheck',
    category: BADGE_CATEGORIES.ADMINISTRATIVE,
    color: 'blue',
    criteria: (student) => (student?.administrativePoints ?? 0) >= 100,
    pointsReward: 25,
    tier: 'silver',
  },
  {
    id: 'admin_250',
    name: 'Student Leader',
    description: 'Earned 250 Administrative points',
    icon: 'Award',
    category: BADGE_CATEGORIES.ADMINISTRATIVE,
    color: 'blue',
    criteria: (student) => (student?.administrativePoints ?? 0) >= 250,
    pointsReward: 50,
    tier: 'gold',
  },

  // Total Points Milestones
  {
    id: 'total_200',
    name: 'Point Collector',
    description: 'Reached 200 total points',
    icon: 'Coins',
    category: BADGE_CATEGORIES.MILESTONE,
    color: 'brand',
    criteria: (student) => (student?.totalPoints ?? 0) >= 200,
    pointsReward: 20,
    tier: 'bronze',
  },
  {
    id: 'total_500',
    name: 'Point Master',
    description: 'Reached 500 total points',
    icon: 'Star',
    category: BADGE_CATEGORIES.MILESTONE,
    color: 'brand',
    criteria: (student) => (student?.totalPoints ?? 0) >= 500,
    pointsReward: 50,
    tier: 'silver',
  },
  {
    id: 'total_1000',
    name: 'Point Legend',
    description: 'Reached 1000 total points',
    icon: 'Gem',
    category: BADGE_CATEGORIES.MILESTONE,
    color: 'brand',
    criteria: (student) => (student?.totalPoints ?? 0) >= 1000,
    pointsReward: 100,
    tier: 'gold',
  },

  // Streak Badges (based on consecutive weeks with positive points)
  {
    id: 'streak_2',
    name: 'Consistency Starter',
    description: 'Positive points for 2 consecutive weeks',
    icon: 'Zap',
    category: BADGE_CATEGORIES.STREAK,
    color: 'yellow',
    criteria: (student, logs) => checkStreak(logs, 2),
    pointsReward: 15,
    tier: 'bronze',
  },
  {
    id: 'streak_4',
    name: 'Monthly Momentum',
    description: 'Positive points for 4 consecutive weeks',
    icon: 'Calendar',
    category: BADGE_CATEGORIES.STREAK,
    color: 'yellow',
    criteria: (student, logs) => checkStreak(logs, 4),
    pointsReward: 30,
    tier: 'silver',
  },
  {
    id: 'streak_8',
    name: 'Unstoppable Force',
    description: 'Positive points for 8 consecutive weeks',
    icon: 'Infinity',
    category: BADGE_CATEGORIES.STREAK,
    color: 'yellow',
    criteria: (student, logs) => checkStreak(logs, 8),
    pointsReward: 75,
    tier: 'gold',
  },

  // Special Badges
  {
    id: 'first_week',
    name: 'Welcome Aboard',
    description: 'Earned points in first week',
    icon: 'Sparkles',
    category: BADGE_CATEGORIES.SPECIAL,
    color: 'purple',
    criteria: (student, logs) => checkFirstWeek(logs),
    pointsReward: 10,
    tier: 'bronze',
  },
  {
    id: 'perfect_attendance_month',
    name: 'Perfect Attendance',
    description: 'No deductions for a full month',
    icon: 'CheckCircle',
    category: BADGE_CATEGORIES.SPECIAL,
    color: 'emerald',
    criteria: (student, logs) => checkPerfectAttendance(logs),
    pointsReward: 25,
    tier: 'silver',
  },
  {
    id: 'top_10',
    name: 'Top 10 Rank',
    description: 'Reached top 10 in school ranking',
    icon: 'Trophy',
    category: BADGE_CATEGORIES.SPECIAL,
    color: 'amber',
    criteria: (student) => (student?.rank ?? 0) > 0 && (student?.rank ?? 0) <= 10,
    pointsReward: 50,
    tier: 'gold',
  },
  {
    id: 'top_3',
    name: 'Podium Finisher',
    description: 'Reached top 3 in school ranking',
    icon: 'Medal',
    category: BADGE_CATEGORIES.SPECIAL,
    color: 'amber',
    criteria: (student) => (student?.rank ?? 0) > 0 && (student?.rank ?? 0) <= 3,
    pointsReward: 100,
    tier: 'platinum',
  },
  {
    id: 'balanced_achiever',
    name: 'Balanced Achiever',
    description: 'At least 100 points in all three categories',
    icon: 'Scale',
    category: BADGE_CATEGORIES.SPECIAL,
    color: 'purple',
    criteria: (student) => (student?.academicPoints ?? 0) >= 100 && (student?.practicalPoints ?? 0) >= 100 && (student?.administrativePoints ?? 0) >= 100,
    pointsReward: 75,
    tier: 'gold',
  },
  {
    id: 'recovery_hero',
    name: 'Recovery Hero',
    description: 'Came back from at-risk to safe zone',
    icon: 'Heart',
    category: BADGE_CATEGORIES.SPECIAL,
    color: 'red',
    criteria: (student, logs) => checkRecovery(logs),
    pointsReward: 50,
    tier: 'gold',
  },
]

// Tier order for sorting
export const TIER_ORDER = {
  bronze: 1,
  silver: 2,
  gold: 3,
  platinum: 4,
}

// Helper functions for streak/badge criteria
function checkStreak(logs, requiredWeeks) {
  if (!logs || logs.length === 0) return false
  
  const weeklyTotals = {}
  logs.forEach(log => {
    if (log.points > 0) {
      const weekKey = getWeekKey(log.logDate)
      weeklyTotals[weekKey] = (weeklyTotals[weekKey] || 0) + log.points
    }
  })
  
  const sortedWeeks = Object.keys(weeklyTotals).sort().reverse()
  let streak = 0
  let lastWeek = null
  
  for (const week of sortedWeeks) {
    if (weeklyTotals[week] > 0) {
      if (lastWeek === null || isConsecutiveWeek(lastWeek, week)) {
        streak++
        lastWeek = week
      } else {
        break
      }
    } else {
      break
    }
  }
  
  return streak >= requiredWeeks
}

function getWeekKey(date) {
  const d = new Date(date)
  const year = d.getFullYear()
  const week = getWeekNumber(d)
  return `${year}-W${week.toString().padStart(2, '0')}`
}

function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7)
}

function isConsecutiveWeek(week1, week2) {
  const [y1, w1] = week1.split('-W').map(Number)
  const [y2, w2] = week2.split('-W').map(Number)
  
  if (y1 === y2) return w1 === w2 + 1
  if (y1 === y2 + 1) return w1 === 1 && w2 >= 52
  return false
}

function checkFirstWeek(logs) {
  if (!logs || logs.length === 0) return false
  const firstLog = logs.reduce((earliest, log) => 
    new Date(log.logDate) < new Date(earliest.logDate) ? log : earliest
  )
  const firstDate = new Date(firstLog.logDate)
  const now = new Date()
  const diffWeeks = Math.floor((now - firstDate) / (7 * 24 * 60 * 60 * 1000))
  return diffWeeks <= 1
}

function checkPerfectAttendance(logs) {
  if (!logs || logs.length === 0) return false
  const now = new Date()
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const recentLogs = logs.filter(l => new Date(l.logDate) >= monthAgo)
  return recentLogs.length > 0 && recentLogs.every(l => l.points >= 0)
}

function checkRecovery(logs) {
  if (!logs || logs.length < 2) return false
  // Check if student was at-risk and recovered
  let runningTotal = 100 // Starting points
  let wasAtRisk = false
  
  const sortedLogs = [...logs].sort((a, b) => new Date(a.logDate) - new Date(b.logDate))
  
  for (const log of sortedLogs) {
    runningTotal += log.points || 0
    if (runningTotal < 70) {
      wasAtRisk = true
    } else if (wasAtRisk && runningTotal >= 70) {
      return true
    }
  }
  
  return false
}

// Evaluate all badges for a student
export function evaluateBadges(student, logs = []) {
  return BADGES.map(badge => ({
    ...badge,
    earned: badge.criteria(student, logs),
    earnedAt: null, // Would be set when badge is first earned
  })).filter(b => b.earned)
}

// Get next badge to work towards
export function getNextBadge(student, logs = []) {
  const unearned = BADGES.map(badge => ({
    ...badge,
    earned: badge.criteria(student, logs),
    progress: calculateProgress(student, logs, badge),
  })).filter(b => !b.earned)
  
  if (unearned.length === 0) return null
  
  // Sort by progress (closest to completion)
  return unearned.sort((a, b) => b.progress - a.progress)[0]
}

function calculateProgress(student, logs, badge) {
  // Simplified progress calculation based on badge type
  if (badge.id.startsWith('academic_')) {
    const target = parseInt(badge.id.split('_')[1])
    return Math.min(100, ((student?.academicPoints ?? 0) / target) * 100)
  }
  if (badge.id.startsWith('practical_')) {
    const target = parseInt(badge.id.split('_')[1])
    return Math.min(100, ((student?.practicalPoints ?? 0) / target) * 100)
  }
  if (badge.id.startsWith('admin_')) {
    const target = parseInt(badge.id.split('_')[1])
    return Math.min(100, ((student?.administrativePoints ?? 0) / target) * 100)
  }
  if (badge.id.startsWith('total_')) {
    const target = parseInt(badge.id.split('_')[1])
    return Math.min(100, ((student?.totalPoints ?? 0) / target) * 100)
  }
  return 0
}

// Get badge by ID
export function getBadgeById(id) {
  return BADGES.find(b => b.id === id)
}

// Get badges by category
export function getBadgesByCategory(category) {
  return BADGES.filter(b => b.category === category)
}

// Get badge tier color
export function getTierColor(tier) {
  const colors = {
    bronze: 'amber',
    silver: 'zinc',
    gold: 'yellow',
    platinum: 'purple',
  }
  return colors[tier] || 'gray'
}