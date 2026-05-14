import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------
// FOLLOW GRAPH
// ---------------------------------------------------------

/**
 * Follows a target user. Throws if already following.
 * @param {string} followerId
 * @param {string} followingId
 */
export async function followUser(followerId, followingId) {
  if (followerId === followingId) throw new Error('Cannot follow yourself.')

  const supabase = await createClient()
  const { error } = await supabase
    .from('follows')
    .insert({ follower_id: followerId, following_id: followingId })

  if (error) throw Object.assign(error, { context: 'followUser' })
}

/**
 * Unfollows a target user. No-op if not following.
 * @param {string} followerId
 * @param {string} followingId
 */
export async function unfollowUser(followerId, followingId) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('follows')
    .delete()
    .eq('follower_id', followerId)
    .eq('following_id', followingId)

  if (error) throw Object.assign(error, { context: 'unfollowUser' })
}

/**
 * Returns the follow relationship state between two users.
 * @param {string} viewerId   - The logged-in user
 * @param {string} targetId   - The profile they are viewing
 * @returns {Promise<'self' | 'friends' | 'following' | 'follower' | 'none'>}
 */
export async function getFollowStatus(viewerId, targetId) {
  if (viewerId === targetId) return 'self'

  const supabase = await createClient()

  const [a2b, b2a] = await Promise.all([
    supabase
      .from('follows')
      .select('follower_id', { count: 'exact', head: true })
      .eq('follower_id', viewerId)
      .eq('following_id', targetId),
    supabase
      .from('follows')
      .select('follower_id', { count: 'exact', head: true })
      .eq('follower_id', targetId)
      .eq('following_id', viewerId),
  ])

  const isFollowing = (a2b.count ?? 0) > 0
  const isFollower  = (b2a.count ?? 0) > 0

  if (isFollowing && isFollower) return 'friends'
  if (isFollowing) return 'following'
  if (isFollower)  return 'follower'
  return 'none'
}

/**
 * Returns follower and following counts for a profile page.
 * @param {string} userId
 * @returns {Promise<{ followers: number, following: number }>}
 */
export async function getFollowCounts(userId) {
  const supabase = await createClient()

  const [followers, following] = await Promise.all([
    supabase
      .from('follows')
      .select('follower_id', { count: 'exact', head: true })
      .eq('following_id', userId),
    supabase
      .from('follows')
      .select('following_id', { count: 'exact', head: true })
      .eq('follower_id', userId),
  ])

  return {
    followers: followers.count ?? 0,
    following: following.count ?? 0,
  }
}

// ---------------------------------------------------------
// FRIEND ACTIVITY FEED
// Aggregates recent events from users the viewer follows.
// Events sourced from: xp_events, user_badges, personal_records
// ---------------------------------------------------------

/**
 * Returns the friend activity feed for a user's dashboard.
 * Merges XP events and badge events from followed users into a
 * chronological feed, limited to the most recent `limit` items.
 *
 * @param {string} userId
 * @param {number} [limit=30]
 * @returns {Promise<FeedItem[]>}
 */
export async function getFriendFeed(userId, limit = 30) {
  const supabase = await createClient()

  // 1. Get followed user IDs
  const { data: follows } = await supabase
    .from('follows')
    .select('following_id')
    .eq('follower_id', userId)

  const followingIds = (follows ?? []).map(f => f.following_id)
  if (followingIds.length === 0) return []

  // 2. Fetch recent XP events from followed users
  const { data: xpEvents } = await supabase
    .from('xp_events')
    .select(`
      id, reason, amount, created_at, user_id,
      profiles!xp_events_user_id_fkey ( username, rank_tier, rank_sub )
    `)
    .in('user_id', followingIds)
    .in('reason', ['workout_complete', 'personal_record', 'streak_7d', 'streak_30d', 'rank_up_bonus', 'challenge_complete'])
    .order('created_at', { ascending: false })
    .limit(limit)

  // 3. Fetch recent badge awards from followed users
  const { data: badgeEvents } = await supabase
    .from('user_badges')
    .select(`
      id, earned_at, user_id,
      profiles!user_badges_user_id_fkey ( username, rank_tier, rank_sub ),
      badge_definitions ( slug, name )
    `)
    .in('user_id', followingIds)
    .order('earned_at', { ascending: false })
    .limit(limit)

  // 4. Normalise into FeedItem shape
  const feed = [
    ...(xpEvents ?? []).map(e => ({
      id:        `xp-${e.id}`,
      type:      e.reason,
      userId:    e.user_id,
      username:  e.profiles?.username,
      rankTier:  e.profiles?.rank_tier,
      rankSub:   e.profiles?.rank_sub,
      xpAmount:  e.amount,
      createdAt: e.created_at,
    })),
    ...(badgeEvents ?? []).map(b => ({
      id:        `badge-${b.id}`,
      type:      'badge_earned',
      userId:    b.user_id,
      username:  b.profiles?.username,
      rankTier:  b.profiles?.rank_tier,
      rankSub:   b.profiles?.rank_sub,
      badgeSlug: b.badge_definitions?.slug,
      badgeName: b.badge_definitions?.name,
      createdAt: b.earned_at,
    })),
  ]

  // 5. Sort merged feed chronologically and cap at limit
  return feed
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, limit)
}

/**
 * @typedef {Object} FeedItem
 * @property {string} id
 * @property {string} type         - xp_reason value or 'badge_earned'
 * @property {string} userId
 * @property {string} username
 * @property {string} rankTier
 * @property {string} rankSub
 * @property {number} [xpAmount]
 * @property {string} [badgeSlug]
 * @property {string} [badgeName]
 * @property {string} createdAt
 */

// ---------------------------------------------------------
// FOLLOWERS / FOLLOWING LISTS
// ---------------------------------------------------------

/**
 * Returns the list of users who follow `userId`.
 * @param {string} userId
 * @returns {Promise<Profile[]>}
 */
export async function getFollowers(userId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('follows')
    .select(`
      created_at,
      profiles!follows_follower_id_fkey ( id, username, rank_tier, rank_sub, total_xp )
    `)
    .eq('following_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw Object.assign(error, { context: 'getFollowers' })
  return (data ?? []).map(r => r.profiles).filter(Boolean)
}

/**
 * Returns the list of users that `userId` is following.
 * @param {string} userId
 * @returns {Promise<Profile[]>}
 */
export async function getFollowing(userId) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('follows')
    .select(`
      created_at,
      profiles!follows_following_id_fkey ( id, username, rank_tier, rank_sub, total_xp )
    `)
    .eq('follower_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw Object.assign(error, { context: 'getFollowing' })
  return (data ?? []).map(r => r.profiles).filter(Boolean)
}

// ---------------------------------------------------------
// RECENT SESSIONS (for profile activity feed)
// ---------------------------------------------------------

/**
 * Returns the most recent completed workout sessions for a user.
 * Used on public profile pages.
 *
 * @param {string} userId
 * @param {number} [limit=5]
 */
export async function getRecentSessions(userId, limit = 5) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('workout_sessions')
    .select('id, started_at, completed_at, duration_sec, total_volume_kg, xp_earned, workouts(title)')
    .eq('user_id', userId)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })
    .limit(limit)

  if (error) throw Object.assign(error, { context: 'getRecentSessions' })
  return data ?? []
}
