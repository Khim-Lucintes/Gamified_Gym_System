import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { completeSession } from '@/lib/repositories/workout'
import { processSessionCompletion } from '@/lib/services/gamification.service'

export async function POST(request, { params }) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id: sessionId } = await params
    const body = await request.json()
    const durationSec = body?.durationSec ?? 0

    // Verify ownership
    const { data: session } = await supabase
      .from('workout_sessions')
      .select('id, workout_id, completed_at')
      .eq('id', sessionId).eq('user_id', user.id).maybeSingle()

    if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    if (session.completed_at) return NextResponse.json({ error: 'Session already completed' }, { status: 409 })

    // Calculate total volume from logged sets
    const { data: allSets } = await supabase
      .from('session_sets').select('weight_kg, reps').eq('session_id', sessionId)
    const totalVolume = (allSets ?? []).reduce((sum, s) => sum + (s.weight_kg ?? 0) * (s.reps ?? 0), 0)

    // Mark session complete
    await completeSession(sessionId, durationSec, totalVolume)

    // Run full gamification pipeline
    const result = await processSessionCompletion(user.id, sessionId, supabase)

    return NextResponse.json(result, { status: 200 })
  } catch (err) {
    console.error('[POST /api/session/[id]/complete]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
