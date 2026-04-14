import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { logSet } from '@/lib/repositories/workout'

// GET  — fetch current PR for an exercise (used by session client for PR detection)
export async function GET(request, { params }) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const exercise = searchParams.get('exercise')
    if (!exercise) return NextResponse.json({ pr: null })

    const { data: pr } = await supabase
      .from('personal_records')
      .select('weight_kg, reps')
      .eq('user_id', user.id)
      .eq('exercise_name', exercise)
      .maybeSingle()

    return NextResponse.json({ pr })
  } catch (err) {
    console.error('[GET /api/session/[id]/set]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

// POST — log a set
export async function POST(request, { params }) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id: sessionId } = await params
    const body = await request.json()
    const { exerciseName, setNumber, weightKg, reps, isPR } = body

    if (!exerciseName || setNumber == null || weightKg == null || reps == null) {
      return NextResponse.json({ error: 'exerciseName, setNumber, weightKg, reps are required' }, { status: 400 })
    }

    // Verify session belongs to this user
    const { data: session } = await supabase
      .from('workout_sessions').select('id').eq('id', sessionId).eq('user_id', user.id).maybeSingle()
    if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 })

    const set = await logSet(sessionId, exerciseName, setNumber, weightKg, reps, isPR ?? false)

    // If PR, upsert personal_records
    if (isPR) {
      await supabase.from('personal_records').upsert({
        user_id: user.id, exercise_name: exerciseName,
        weight_kg: weightKg, reps, achieved_at: new Date().toISOString()
      }, { onConflict: 'user_id,exercise_name' })
    }

    return NextResponse.json({ set }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/session/[id]/set]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
