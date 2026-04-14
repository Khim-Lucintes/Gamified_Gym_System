// ─────────────────────────────────────────────────────────────────────────────
// IRONQUEST — XP Service
// Thin orchestration layer above the workout repository.
// All XP award logic goes via this service; never call fn_award_xp directly
// from route handlers.
// ─────────────────────────────────────────────────────────────────────────────
import { createClient } from '@/lib/supabase/server'
import { XP_AWARDS } from '@/lib/utils/constants'

/**
 * Awards XP to a user for a specific action.
 * Automatically applies any active system multipliers from system_config.
 *
 * @param {string}  userId
 * @param {number}  amount       - Base XP before multiplier
 * @param {string}  reason       - xp_reason enum (e.g. 'workout_complete')
 * @param {number}  [multiplier=1.0]
 * @param {string|null} [sessionId=null]
 */
export async function grantXP(userId, amount, reason, multiplier = 1.0, sessionId = null) {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('fn_award_xp', {
    p_user_id:    userId,
    p_amount:     Math.round(amount),
    p_reason:     reason,
    p_multiplier: multiplier,
    p_session_id: sessionId,
  })

  if (error) throw Object.assign(error, { context: 'grantXP' })
  return data
}

/**
 * Awards the workout completion base XP.
 * @param {string} userId
 * @param {number} workoutXpReward - from workouts.xp_reward column
 * @param {string} sessionId
 * @param {number} [multiplier=1.0]
 */
export async function awardWorkoutXP(userId, workoutXpReward, sessionId, multiplier = 1.0) {
  return grantXP(userId, workoutXpReward ?? XP_AWARDS.WORKOUT_COMPLETE, 'workout_complete', multiplier, sessionId)
}

/**
 * Awards PR bonus XP (one call per PR set).
 * @param {string} userId
 * @param {string|null} sessionId
 */
export async function awardPRBonus(userId, sessionId = null) {
  return grantXP(userId, XP_AWARDS.PERSONAL_RECORD, 'personal_record', 1.0, sessionId)
}

/**
 * Awards streak milestone XP.
 * @param {string} userId
 * @param {7|30}   days
 */
export async function awardStreakBonus(userId, days) {
  const amount = days >= 30 ? XP_AWARDS.STREAK_30D : XP_AWARDS.STREAK_7D
  const reason = days >= 30 ? 'streak_30d' : 'streak_7d'
  return grantXP(userId, amount, reason, 1.0, null)
}

/**
 * Awards challenge completion XP.
 * @param {string} userId
 * @param {number} xpReward
 */
export async function awardChallengeXP(userId, xpReward) {
  return grantXP(userId, xpReward, 'challenge_complete', 1.0, null)
}

/**
 * Returns a user's XP event history, paginated.
 * @param {string} userId
 * @param {number} [limit=50]
 */
export async function getXPHistory(userId, limit = 50) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('xp_events')
    .select('id, amount, reason, multiplier, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw Object.assign(error, { context: 'getXPHistory' })
  return data ?? []
}
