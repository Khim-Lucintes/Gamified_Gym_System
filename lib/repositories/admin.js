import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------
// PLATFORM STATS (Admin Overview)
// ---------------------------------------------------------

/**
 * Returns aggregate platform stats for the admin overview panel.
 * Runs 4 parallel count queries for maximum performance.
 *
 * @returns {Promise<PlatformStats>}
 */
export async function getPlatformStats() {
  const supabase = await createClient()

  const weekStart = new Date()
  weekStart.setDate(weekStart.getDate() - weekStart.getDay())
  weekStart.setHours(0, 0, 0, 0)

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const [totalUsers, activeUsers, sessionsThisWeek, prsToday, rankDistribution] = await Promise.all([
    // Total registered users
    supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true }),

    // Active in last 7 days
    supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .gte('last_active_date', sevenDaysAgo.toISOString()),

    // Sessions completed this week
    supabase
      .from('workout_sessions')
      .select('id', { count: 'exact', head: true })
      .gte('started_at', weekStart.toISOString())
      .not('completed_at', 'is', null),

    // PRs set today
    supabase
      .from('personal_records')
      .select('id', { count: 'exact', head: true })
      .gte('achieved_at', today.toISOString()),

    // Rank distribution (user count per tier)
    supabase
      .from('profiles')
      .select('rank_tier'),
  ])

  // Aggregate rank distribution
  const rankCounts = {}
  for (const row of rankDistribution.data ?? []) {
    const tier = row.rank_tier ?? 'bronze'
    rankCounts[tier] = (rankCounts[tier] ?? 0) + 1
  }

  return {
    totalUsers:       totalUsers.count ?? 0,
    activeUsers:      activeUsers.count ?? 0,
    sessionsThisWeek: sessionsThisWeek.count ?? 0,
    prsToday:         prsToday.count ?? 0,
    rankDistribution: rankCounts,
  }
}

// ---------------------------------------------------------
// USER MANAGEMENT (Admin)
// ---------------------------------------------------------

/**
 * Returns a paginated list of all users for the admin panel.
 * Supports filtering by status, rank tier, and text search.
 *
 * @param {Object}  opts
 * @param {string}  [opts.status]    - 'active' | 'banned' | 'flagged'
 * @param {string}  [opts.rankTier]  - rank tier enum value
 * @param {string}  [opts.search]    - username or email partial match
 * @param {number}  [opts.page=1]
 * @param {number}  [opts.pageSize=50]
 * @returns {Promise<{ users: Object[], total: number }>}
 */
export async function getAdminUsersList({ status, rankTier, search, page = 1, pageSize = 50 } = {}) {
  const supabase = await createClient()

  let query = supabase
    .from('v_admin_users')
    .select('*', { count: 'exact' })

  if (status)   query = query.eq('status', status)
  if (rankTier) query = query.eq('rank_tier', rankTier)
  if (search)   query = query.ilike('username', `%${search}%`)

  const from = (page - 1) * pageSize
  const to   = from + pageSize - 1

  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) throw Object.assign(error, { context: 'getAdminUsersList' })

  return { users: data ?? [], total: count ?? 0 }
}

/**
 * Returns a single user's full profile for the admin detail view.
 * @param {string} userId
 */
export async function getAdminUserDetail(userId) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('profiles')
    .select(`
      *,
      profile_focuses ( focus ),
      workout_sessions ( id, completed_at ),
      personal_records ( id, exercise_name, weight_kg, reps ),
      user_badges ( id, earned_at, badge_definitions ( slug, name ) )
    `)
    .eq('id', userId)
    .single()

  if (error) throw Object.assign(error, { context: 'getAdminUserDetail' })
  return data
}

// ---------------------------------------------------------
// REPORTS (Moderation Queue)
// ---------------------------------------------------------

/**
 * Returns paginated moderation reports for the superadmin panel.
 *
 * @param {Object}  opts
 * @param {string}  [opts.status='open']  - 'open' | 'reviewed' | 'resolved' | 'dismissed'
 * @param {number}  [opts.page=1]
 * @param {number}  [opts.pageSize=50]
 * @returns {Promise<{ reports: Object[], total: number }>}
 */
export async function getReports({ status = 'open', page = 1, pageSize = 50 } = {}) {
  const supabase = await createClient()

  const from = (page - 1) * pageSize
  const to   = from + pageSize - 1

  const { data, count, error } = await supabase
    .from('reports')
    .select(`
      *,
      reporter:reporter_id ( username ),
      target:target_id ( username )
    `, { count: 'exact' })
    .eq('status', status)
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) throw Object.assign(error, { context: 'getReports' })

  return { reports: data ?? [], total: count ?? 0 }
}

/**
 * Updates a report's status (reviewed / resolved / dismissed).
 *
 * @param {string} reportId
 * @param {'reviewed' | 'resolved' | 'dismissed'} status
 * @param {string} [reviewedBy]  - actor's userId
 */
export async function updateReportStatus(reportId, status, reviewedBy) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('reports')
    .update({
      status,
      reviewed_by: reviewedBy ?? null,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', reportId)
    .select('*')
    .single()

  if (error) throw Object.assign(error, { context: 'updateReportStatus' })
  return data
}

// ---------------------------------------------------------
// AUDIT LOG
// ---------------------------------------------------------

/**
 * Returns paginated audit log entries for the superadmin panel.
 *
 * @param {Object}  opts
 * @param {number}  [opts.page=1]
 * @param {number}  [opts.pageSize=50]
 * @returns {Promise<{ entries: Object[], total: number }>}
 */
export async function getAuditLog({ page = 1, pageSize = 50 } = {}) {
  const supabase = await createClient()

  const from = (page - 1) * pageSize
  const to   = from + pageSize - 1

  const { data, count, error } = await supabase
    .from('audit_log')
    .select(`
      *,
      actor:actor_id ( username )
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) throw Object.assign(error, { context: 'getAuditLog' })

  return { entries: data ?? [], total: count ?? 0 }
}

// ---------------------------------------------------------
// CRON — STREAK DECAY
// Daily cron: reset streak_days to 0 for users whose
// last_active_date is before yesterday.
// ---------------------------------------------------------

/**
 * Resets streak_days to 0 for all users who didn't log
 * any activity yesterday. Called by daily Vercel Cron.
 *
 * @returns {Promise<{ reset: number }>}
 */
export async function decayExpiredStreaks() {
  const supabase = await createClient()

  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  yesterday.setHours(0, 0, 0, 0)

  const { data, error } = await supabase
    .from('profiles')
    .update({ streak_days: 0, updated_at: new Date().toISOString() })
    .lt('last_active_date', yesterday.toISOString())
    .gt('streak_days', 0)  // only bother updating rows where streak was non-zero
    .select('id')

  if (error) throw Object.assign(error, { context: 'decayExpiredStreaks' })

  return { reset: data?.length ?? 0 }
}

/**
 * @typedef {Object} PlatformStats
 * @property {number} totalUsers
 * @property {number} activeUsers
 * @property {number} sessionsThisWeek
 * @property {number} prsToday
 * @property {Record<string, number>} rankDistribution
 */
