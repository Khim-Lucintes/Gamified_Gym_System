'use server'

import { createClient } from '@/lib/supabase/server'
import { processSessionCompletion } from '@/lib/services/gamification.service'

export async function completeSessionAction(sessionId, elapsedDurationSec) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

  try {
    // We pass elapsedDurationSec so that the service can inject it when completing
    const summary = await processSessionCompletion(user.id, sessionId, elapsedDurationSec)
    return { data: summary }
  } catch (err) {
    console.error('completeSessionAction error', err)
    return { error: err.message ?? 'Failed to complete session.' }
  }
}
