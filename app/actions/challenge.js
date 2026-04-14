'use server'

import { createClient } from '@/lib/supabase/server'
import { joinChallenge } from '@/lib/repositories/challenge'
import { revalidatePath } from 'next/cache'

export async function joinChallengeAction(challengeId) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  try {
    const entry = await joinChallenge(user.id, challengeId)
    revalidatePath('/challenges')
    return { success: true, entry }
  } catch (err) {
    return { error: err.message ?? 'Failed to join challenge' }
  }
}
