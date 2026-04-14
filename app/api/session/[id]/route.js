import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET — resume session state
export async function GET(request, { params }) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id: sessionId } = await params
    const { data: session, error } = await supabase
      .from('workout_sessions')
      .select(`*, session_sets(*)`)
      .eq('id', sessionId).eq('user_id', user.id).maybeSingle()

    if (error || !session) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    return NextResponse.json({ session }, { status: 200 })
  } catch (err) {
    console.error('[GET /api/session/[id]]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
