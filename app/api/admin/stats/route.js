import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET — get platform stats and recent activity for the admin panel
export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase
      .from('profiles').select('role').eq('id', user.id).single()
    if (!['admin', 'superadmin'].includes(profile?.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const weekStart = new Date()
    weekStart.setDate(weekStart.getDate() - weekStart.getDay())
    weekStart.setHours(0, 0, 0, 0)

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [totalUsers, activeUsers, sessionsThisWeek, prsToday, { data: rankRows }] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).gte('last_active_date', sevenDaysAgo.toISOString()),
      supabase.from('workout_sessions').select('id', { count: 'exact', head: true }).gte('started_at', weekStart.toISOString()).not('completed_at', 'is', null),
      supabase.from('personal_records').select('id', { count: 'exact', head: true }).gte('achieved_at', today.toISOString()),
      supabase.from('profiles').select('rank_tier'),
    ])

    const rankDistribution = {}
    for (const r of rankRows ?? []) {
      const t = r.rank_tier ?? 'bronze'
      rankDistribution[t] = (rankDistribution[t] ?? 0) + 1
    }

    return NextResponse.json({
      totalUsers:       totalUsers.count ?? 0,
      activeUsers:      activeUsers.count ?? 0,
      sessionsThisWeek: sessionsThisWeek.count ?? 0,
      prsToday:         prsToday.count ?? 0,
      rankDistribution,
    })
  } catch (err) {
    console.error('[GET /api/admin/stats]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
