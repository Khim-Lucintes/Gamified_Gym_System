import { createClient } from '@/lib/supabase/server'
import {
  getWeeklyLeaderboard,
  getAllTimeLeaderboard,
  getTierLeaderboard,
  getFriendsLeaderboard,
  getMonthlyLeaderboard,
} from '@/lib/repositories/leaderboard'

// ---------------------------------------------------------
// LEADERBOARD SERVICE
// Composes raw repository data into structured leaderboard
// objects with podium, ranked list, and current user context.
// ---------------------------------------------------------

/**
 * Returns a fully composed leaderboard for the given period and scope.
 * Injects:
 *   - isCurrentUser flag on each row
 *   - xpGapToNext (XP difference to the row above)
 *   - Podium (top 3 extracted separately)
 *   - currentUserRow (always present even if outside top 100)
 *
 * @param {'weekly' | 'monthly' | 'alltime'} period
 * @param {'global' | 'rank' | 'friends'} scope
 * @param {string} userId
 * @param {string} [userRankTier] - Required when scope is 'rank'
 * @returns {Promise<LeaderboardResult>}
 */
export async function getLeaderboard(period, scope, userId, userRankTier = 'bronze') {
  // 1. Fetch raw rows from the correct source
  const rawRows = await fetchRawRows({ period, scope, userId, userRankTier })

  // 2. Enrich rows: add position, isCurrentUser, xpGapToNext
  const enrichedRows = rawRows.map((row, index) => {
    const position = index + 1
    const xpField  = period === 'weekly' || period === 'monthly' ? 'xp_this_period' : 'total_xp'
    const xpAbove  = index > 0 ? (rawRows[index - 1][xpField] ?? 0) : 0
    const xpThis   = row[xpField] ?? 0

    return {
      ...row,
      position,
      isCurrentUser: row.id === userId || row.user_id === userId,
      xpGapToNext:   index === 0 ? 0 : Math.max(0, xpAbove - xpThis),
    }
  })

  // 3. Separate podium (top 3) from the full list
  const podium = enrichedRows.slice(0, 3)

  // 4. Find current user's row (may be outside top 100)
  let currentUserRow = enrichedRows.find(r => r.isCurrentUser) ?? null

  // If user not in top-100 list, fetch their position separately
  if (!currentUserRow) {
    currentUserRow = await fetchCurrentUserRow({ period, scope, userId, userRankTier })
  }

  return {
    podium,
    rows: enrichedRows,
    currentUserRow,
    period,
    scope,
  }
}

// ---------------------------------------------------------
// PRIVATE HELPERS
// ---------------------------------------------------------

/**
 * Dispatches to the correct repository based on period + scope.
 */
async function fetchRawRows({ period, scope, userId, userRankTier }) {
  if (scope === 'rank') {
    return getTierLeaderboard(userRankTier)
  }

  if (scope === 'friends') {
    return getFriendsLeaderboard(userId)
  }

  // Global scope
  switch (period) {
    case 'weekly':  return getWeeklyLeaderboard()
    case 'monthly': return getMonthlyLeaderboard()
    case 'alltime': return getAllTimeLeaderboard()
    default:        return getWeeklyLeaderboard()
  }
}

/**
 * Fetches the current user's position when they are outside the top-100 list.
 * Returns a minimal row with their position and XP.
 */
async function fetchCurrentUserRow({ period, scope, userId, userRankTier }) {
  const supabase = await createClient()

  if (period === 'alltime' && scope === 'global') {
    // Count users with more total_xp than current user
    const { data: profile } = await supabase
      .from('profiles')
      .select('total_xp, rank_tier, rank_sub, username')
      .eq('id', userId)
      .single()

    if (!profile) return null

    const { count } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .gt('total_xp', profile.total_xp)

    return {
      user_id: userId,
      id: userId,
      username: profile.username,
      rank_tier: profile.rank_tier,
      rank_sub: profile.rank_sub,
      total_xp: profile.total_xp,
      position: (count ?? 0) + 1,
      isCurrentUser: true,
      xpGapToNext: 0, // not calculable without full list
    }
  }

  // Fallback — return null if we can't calculate position
  return null
}

/**
 * @typedef {Object} LeaderboardRow
 * @property {string}  user_id
 * @property {string}  username
 * @property {string}  rank_tier
 * @property {string}  rank_sub
 * @property {number}  total_xp
 * @property {number}  xp_this_period   - present for weekly/monthly
 * @property {number}  position
 * @property {boolean} isCurrentUser
 * @property {number}  xpGapToNext
 *
 * @typedef {Object} LeaderboardResult
 * @property {LeaderboardRow[]}      podium         - top 3, always 0-3 items
 * @property {LeaderboardRow[]}      rows           - full ranked list (max 100)
 * @property {LeaderboardRow | null} currentUserRow - always present
 * @property {string}                period
 * @property {string}                scope
 */
