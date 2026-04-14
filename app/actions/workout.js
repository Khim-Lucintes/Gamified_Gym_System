'use server'

import { createClient } from '@/lib/supabase/server'
import { startWorkoutSession, logSetWithPRCheck } from '@/lib/services/session.service'
import { awardSetXP, awardPRBonus } from '@/lib/services/xp.service'
import { processSessionCompletion } from '@/lib/services/gamification.service'
import { revalidatePath } from 'next/cache'

// ---------------------------------------------------------
// START WORKOUT SESSION
// Validates rank gate before creating the session row.
// ---------------------------------------------------------

/**
 * Starts a new workout session for the authenticated user.
 * Returns the created session or an error object.
 *
 * @param {string} workoutId
 * @returns {Promise<{ session?: Object, error?: string }>}
 */
export async function startWorkoutAction(workoutId) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  try {
    const session = await startWorkoutSession(user.id, workoutId)
    return { session }
  } catch (err) {
    return { error: err.message ?? 'Failed to start session' }
  }
}

// ---------------------------------------------------------
// LOG A SET (with PR detection)
// Logs the set, checks for PRs, and immediately awards XP.
// ---------------------------------------------------------

/**
 * Logs a single set during an active workout session.
 * Automatically awards +25 XP per set.
 * Automatically awards +200 XP bonus (with multiplier) if a PR is hit.
 *
 * @param {string} sessionId
 * @param {string} exerciseName
 * @param {number} setNumber
 * @param {number} weightKg
 * @param {number} reps
 * @returns {Promise<{ set?: Object, isPR?: boolean, xpAwarded?: number, error?: string }>}
 */
export async function logSetAction(sessionId, exerciseName, setNumber, weightKg, reps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  try {
    // Log set + PR check
    const { set, isPR } = await logSetWithPRCheck(
      user.id,
      sessionId,
      exerciseName,
      setNumber,
      weightKg,
      reps
    )

    // Award per-set XP (flat +25, no multiplier)
    const { xpAwarded: setXP } = await awardSetXP(user.id, sessionId)

    // Award PR bonus if applicable (+200 × multiplier)
    let prXP = 0
    if (isPR) {
      const { xpAwarded } = await awardPRBonus(user.id, sessionId)
      prXP = xpAwarded
    }

    return {
      set,
      isPR,
      xpAwarded: setXP + prXP,
    }
  } catch (err) {
    return { error: err.message ?? 'Failed to log set' }
  }
}

// ---------------------------------------------------------
// COMPLETE WORKOUT SESSION
// Triggers the full gamification pipeline and returns a summary.
// ---------------------------------------------------------

/**
 * Ends a workout session and runs the complete gamification pipeline:
 *   - Marks session complete
 *   - Awards completion XP (with multipliers)
 *   - Checks streak milestones
 *   - Checks and awards badges
 *   - Detects rank changes
 *
 * Returns a full SessionCompletionSummary for the result modal.
 *
 * @param {string} sessionId
 * @param {number} durationSec
 * @param {number} totalVolumeKg
 * @returns {Promise<{ summary?: import('@/lib/services/gamification.service').SessionCompletionSummary, error?: string }>}
 */
export async function completeWorkoutAction(sessionId, durationSec, totalVolumeKg) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  try {
    const summary = await processSessionCompletion(
      user.id,
      sessionId,
      durationSec,
      totalVolumeKg
    )

    revalidatePath('/', 'layout')
    return { summary }
  } catch (err) {
    return { error: err.message ?? 'Failed to complete session' }
  }
}
