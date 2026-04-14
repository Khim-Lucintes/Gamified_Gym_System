import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile, error } = await supabase
      .from('profiles')
      .select(`
        id, username, rank_tier, rank_sub, total_xp, streak_days,
        body_goal, height_cm, weight_kg, bmi, role, onboarding_done,
        profile_focuses ( focus )
      `)
      .eq('id', user.id)
      .single()

    if (error || !profile) return NextResponse.json({ error: 'Profile not found' }, { status: 404 })

    // Badge count
    const { count: badgeCount } = await supabase
      .from('user_badges').select('id', { count: 'exact', head: true }).eq('user_id', user.id)

    // Session count
    const { count: sessionCount } = await supabase
      .from('workout_sessions').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).not('completed_at', 'is', null)

    return NextResponse.json({
      ...profile,
      email: user.email,
      badge_count:   badgeCount ?? 0,
      session_count: sessionCount ?? 0,
    }, { status: 200 })
  } catch (err) {
    console.error('[GET /api/user/me]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
