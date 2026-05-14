import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getChallengeEntry, completeChallenge } from '@/lib/repositories/challenge'
import { awardChallengeXP } from '@/lib/services/xp.service'

/**
 * POST /api/challenges/[id]/complete
 * Marks the calling user's entry for challenge [id] as completed.
 * Awards xp_reward and fires a notification.
 */
export async function POST(request, { params }) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: challengeId } = await params

    // Ensure the user has actually joined this challenge
    const entry = await getChallengeEntry(user.id, challengeId)
    if (!entry) {
      return NextResponse.json({ error: 'You have not joined this challenge.' }, { status: 404 })
    }
    if (entry.completed) {
      return NextResponse.json({ error: 'Challenge already completed.' }, { status: 409 })
    }

    // Mark as completed (repo sets completed=true + completed_at)
    const completed = await completeChallenge(entry.id)

    // Award XP
    const xpReward = completed.challenges?.xp_reward ?? 0
    if (xpReward > 0) {
      await awardChallengeXP(user.id, xpReward)
    }

    // Fire notification (non-blocking)
    try {
      const { notifyChallengeComplete } = await import('@/lib/services/notification.service')
      await notifyChallengeComplete(user.id, completed.challenges?.title ?? 'Challenge', xpReward)
    } catch (notifyErr) {
      console.warn('[complete challenge] notification skipped:', notifyErr.message)
    }

    return NextResponse.json(
      { success: true, xp: xpReward, title: completed.challenges?.title },
      { status: 200 }
    )
  } catch (err) {
    console.error('[POST /api/challenges/[id]/complete]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
