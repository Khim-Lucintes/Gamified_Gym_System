import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------
// LIBRARY QUERIES
// ---------------------------------------------------------

export async function getWeeklyLeaderboard() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('v_leaderboard_weekly')
    .select('*')
    .limit(100)

  if (error) throw Object.assign(error, { context: 'getWeeklyLeaderboard' })
  return data
}

export async function getAllTimeLeaderboard() {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('v_leaderboard_alltime')
    .select('*')
    .limit(100)

  if (error) throw Object.assign(error, { context: 'getAllTimeLeaderboard' })
  return data
}

export async function getTierLeaderboard(rankTier) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('v_leaderboard_alltime')
    .select('*')
    .eq('rank_tier', rankTier)
    .limit(100)

  if (error) throw Object.assign(error, { context: 'getTierLeaderboard' })
  return data
}

// ---------------------------------------------------------
// FRIENDS LEADERBOARD
// Returns all-time XP for users that `userId` is following.
// ---------------------------------------------------------

export async function getFriendsLeaderboard(userId) {
  const supabase = await createClient()

  // Get the IDs of users this person follows
  const { data: follows, error: followsError } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', userId)

  if (followsError) throw Object.assign(followsError, { context: 'getFriendsLeaderboard:follows' })

  const followingIds = follows.map(f => f.following_id)

  // Include the current user in the friends leaderboard
  const userIds = [userId, ...followingIds]

  if (userIds.length === 0) return []

  const { data, error } = await supabase
    .from('v_leaderboard_alltime')
    .select('*')
    .in('id', userIds)
    .limit(100)

  if (error) throw Object.assign(error, { context: 'getFriendsLeaderboard:query' })
  return data
}

// ---------------------------------------------------------
// MONTHLY LEADERBOARD
// Sums XP from the last 4 leaderboard_snapshots entries per user.
// ---------------------------------------------------------

export async function getMonthlyLeaderboard() {
  const supabase = await createClient()

  // Get the last 4 Mondays
  const { data, error } = await supabase
    .from('leaderboard_snapshots')
    .select('user_id, xp_gained, week_start, profiles(username, rank_tier, rank_sub)')
    .order('week_start', { ascending: false })
    .limit(400) // up to 4 snapshots × 100 users

  if (error) throw Object.assign(error, { context: 'getMonthlyLeaderboard' })

  // Aggregate by user_id, summing the 4 most recent weeks
  const byUser = {}
  for (const row of data ?? []) {
    const uid = row.user_id
    if (!byUser[uid]) {
      byUser[uid] = {
        user_id:       uid,
        id:            uid,
        username:      row.profiles?.username,
        rank_tier:     row.profiles?.rank_tier,
        rank_sub:      row.profiles?.rank_sub,
        xp_this_period: 0,
        weeks:         0,
      }
    }
    if (byUser[uid].weeks < 4) {
      byUser[uid].xp_this_period += row.xp_gained ?? 0
      byUser[uid].weeks++
    }
  }

  return Object.values(byUser)
    .sort((a, b) => b.xp_this_period - a.xp_this_period)
    .slice(0, 100)
}

// ---------------------------------------------------------
// SNAPSHOT INSERT (called by Vercel Cron)
// ---------------------------------------------------------

/**
 * Inserts a leaderboard snapshot for the current week.
 * Should be called Monday 00:01 UTC by Vercel Cron.
 *
 * @returns {Promise<{ inserted: number }>}
 */
export async function insertWeeklySnapshot() {
  const supabase = await createClient()

  // Get the start of the current ISO week (Monday)
  const now       = new Date()
  const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay() // treat Sunday as 7
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() - (dayOfWeek - 1))
  weekStart.setHours(0, 0, 0, 0)

  // Fetch the current weekly leaderboard
  const weekly = await getWeeklyLeaderboard()

  const rows = weekly.map((row, index) => ({
    week_start:  weekStart.toISOString(),
    user_id:     row.user_id ?? row.id,
    rank_tier:   row.rank_tier,
    xp_gained:   row.xp_this_week ?? 0,
    position:    index + 1,
  }))

  if (rows.length === 0) return { inserted: 0 }

  const { error } = await supabase
    .from('leaderboard_snapshots')
    .insert(rows)

  if (error) throw Object.assign(error, { context: 'insertWeeklySnapshot' })

  return { inserted: rows.length }
}
