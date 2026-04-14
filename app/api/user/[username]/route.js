import { createClient } from '@/lib/supabase/server'
import { requireUser, ok, apiError } from '@/lib/api-auth'
import { getFollowCounts, getFollowStatus } from '@/lib/repositories/social'

/**
 * GET /api/user/[username]
 * Returns a public profile view for any user.
 * Includes: rank, badges, recent sessions, follow counts, and
 * the viewer's follow relationship with this profile.
 */
export async function GET(request, { params }) {
  try {
    const viewer   = await requireUser()
    const supabase = await createClient()
    const { username } = await params

    // Look up the profile by username
    const { data: profile, error } = await supabase
      .from('profiles')
      .select(`
        id, username, rank_tier, rank_sub, total_xp,
        body_goal, streak_days, created_at,
        user_badges (
          earned_at,
          badge_definitions ( slug, name )
        ),
        workout_sessions (
          id, completed_at, started_at,
          workouts ( title )
        )
      `)
      .eq('username', username)
      .single()

    if (error || !profile) {
      return apiError('User not found', 404, 'USER_NOT_FOUND')
    }

    const [follows, followStatus] = await Promise.all([
      getFollowCounts(profile.id),
      getFollowStatus(viewer.id, profile.id),
    ])

    // Shape the sessions to only include the 5 most recent completed ones
    const recentSessions = (profile.workout_sessions ?? [])
      .filter(s => s.completed_at)
      .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))
      .slice(0, 5)

    return ok({
      profile: {
        id:          profile.id,
        username:    profile.username,
        rankTier:    profile.rank_tier,
        rankSub:     profile.rank_sub,
        totalXP:     profile.total_xp,
        bodyGoal:    profile.body_goal,
        streakDays:  profile.streak_days,
        memberSince: profile.created_at,
      },
      badges:         profile.user_badges ?? [],
      recentSessions,
      follows,
      followStatus,  // 'self' | 'friends' | 'following' | 'follower' | 'none'
    })
  } catch (err) {
    if (err instanceof Response) return err
    return apiError(err.message, 500, 'INTERNAL_ERROR')
  }
}
