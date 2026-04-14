// ─────────────────────────────────────────────────────────────────────────────
// IRONQUEST — Session Service
// Business logic for starting, logging, and completing workout sessions.
// Route handlers should import from here, not from the repository directly.
// ─────────────────────────────────────────────────────────────────────────────
import { createClient } from '@/lib/supabase/server'

const RANK_ORDER = ['bronze', 'silver', 'gold', 'platinum', 'diamond', 'legend']

/**
 * Attempts to start a new session or return an existing open session.
 * Enforces rank gate — throws Error('RANK_LOCKED') if insufficient rank.
 *
 * @param {string} userId
 * @param {string} workoutId
 * @returns {Promise<{ session, workout, isNew: boolean }>}
 */
export async function startOrResumeSession(userId, workoutId) {
  const supabase = await createClient()

  // Fetch workout
  const { data: workout, error: wErr } = await supabase
    .from('workouts')
    .select('*, workout_exercises(*)')
    .eq('id', workoutId)
    .single()
  if (wErr || !workout) throw new Error('Workout not found')

  // Fetch user rank
  const { data: profile } = await supabase
    .from('profiles').select('rank_tier').eq('id', userId).single()
  const userRankIdx = RANK_ORDER.indexOf(profile?.rank_tier ?? 'bronze')
  const reqRankIdx  = RANK_ORDER.indexOf(workout.rank_required ?? 'bronze')
  if (reqRankIdx > userRankIdx) throw new Error('RANK_LOCKED')

  // Check for existing open session
  const { data: openSession } = await supabase
    .from('workout_sessions')
    .select('*, session_sets(*)')
    .eq('user_id', userId)
    .eq('workout_id', workoutId)
    .is('completed_at', null)
    .maybeSingle()

  if (openSession) return { session: openSession, workout, isNew: false }

  // Start new session
  const { data: newSession, error: sErr } = await supabase
    .from('workout_sessions')
    .insert({ user_id: userId, workout_id: workoutId })
    .select('*')
    .single()
  if (sErr) throw sErr

  return { session: { ...newSession, session_sets: [] }, workout, isNew: true }
}

/**
 * Abandons an open session (no XP awarded).
 * @param {string} sessionId
 * @param {string} userId
 */
export async function abandonSession(sessionId, userId) {
  const supabase = await createClient()

  const { error } = await supabase
    .from('workout_sessions')
    .update({ abandoned_at: new Date().toISOString() })
    .eq('id', sessionId)
    .eq('user_id', userId)
    .is('completed_at', null)

  if (error) throw Object.assign(error, { context: 'abandonSession' })
}

/**
 * Returns session history for a user (paginated).
 * @param {string} userId
 * @param {number} [limit=20]
 */
export async function getSessionHistory(userId, limit = 20) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('workout_sessions')
    .select(`
      id, completed_at, duration_sec, total_volume_kg, created_at,
      workouts ( id, title, difficulty )
    `)
    .eq('user_id', userId)
    .not('completed_at', 'is', null)
    .order('completed_at', { ascending: false })
    .limit(limit)

  if (error) throw Object.assign(error, { context: 'getSessionHistory' })
  return data ?? []
}

/**
 * Returns the 5 most recent exercises used by a user (for quick-start UX).
 * @param {string} userId
 */
export async function getRecentExercises(userId) {
  const supabase = await createClient()

  const { data } = await supabase
    .from('session_sets')
    .select('exercise_name, weight_kg, reps')
    .eq('workout_sessions.user_id', userId) // joined filter
    .order('created_at', { ascending: false })
    .limit(20)

  const seen = new Set()
  return (data ?? []).filter(s => {
    if (seen.has(s.exercise_name)) return false
    seen.add(s.exercise_name)
    return true
  }).slice(0, 5)
}
