'use server'

import { createClient } from '@/lib/supabase/server'
import { joinChallenge, completeChallenge, getChallengeEntry, getChallengeById } from '@/lib/repositories/challenge'
import { awardChallengeXP } from '@/lib/services/xp.service'
import { revalidatePath } from 'next/cache'

/**
 * Server Action — Enroll the current user in a challenge.
 * @param {string} challengeId
 */
export async function joinChallengeAction(challengeId) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  try {
    // Guard: challenge must be live
    const challenge = await getChallengeById(challengeId)
    if (!challenge) return { error: 'Challenge not found.' }
    if (challenge.status !== 'live') return { error: 'This challenge is no longer active.' }

    // Guard: not already joined
    const existing = await getChallengeEntry(user.id, challengeId)
    if (existing) return { error: 'You have already joined this challenge.' }

    const entry = await joinChallenge(user.id, challengeId)
    revalidatePath('/challenges')
    return { success: true, entry }
  } catch (err) {
    console.error('[joinChallengeAction]', err.message)
    return { error: err.message ?? 'Failed to join challenge.' }
  }
}

/**
 * Server Action — Manually mark a challenge entry as completed.
 * Used when the challenge is self-reported (e.g. a photo submission type).
 * For goal-tracked challenges, completion fires automatically via the
 * gamification pipeline (updateChallengeProgress in gamification.service).
 *
 * @param {string} entryId   — challenge_entries.id (NOT challenge.id)
 */
export async function completeChallengeAction(entryId) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  try {
    // Fetch entry and validate ownership
    const { data: entry, error: entryErr } = await supabase
      .from('challenge_entries')
      .select('*, challenges(*)')
      .eq('id', entryId)
      .eq('user_id', user.id)
      .single()

    if (entryErr || !entry) return { error: 'Challenge entry not found.' }
    if (entry.completed)    return { error: 'Already completed.' }

    // Mark complete in DB
    const completed = await completeChallenge(entryId)

    // Award XP
    const xpReward = completed.challenges?.xp_reward ?? 0
    if (xpReward > 0) {
      await awardChallengeXP(user.id, xpReward)
    }

    // Notify (non-blocking)
    try {
      const { notifyChallengeComplete } = await import('@/lib/services/notification.service')
      await notifyChallengeComplete(user.id, completed.challenges?.title ?? 'Challenge', xpReward)
    } catch {}

    revalidatePath('/challenges')
    revalidatePath('/dashboard')
    return { success: true, xp: xpReward, title: completed.challenges?.title }
  } catch (err) {
    console.error('[completeChallengeAction]', err.message)
    return { error: err.message ?? 'Failed to complete challenge.' }
  }
}
