import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  getWeeklyLeaderboard,
  getAllTimeLeaderboard,
  getMonthlyLeaderboard,
  getTierLeaderboard,
  getFriendsLeaderboard,
} from '@/lib/repositories/leaderboard'

export async function GET(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') ?? 'weekly'   // weekly | monthly | alltime
    const scope  = searchParams.get('scope')  ?? 'global'   // global | rank | friends

    // Fetch user rank for tier filter
    let userRankTier = null
    if (scope === 'rank') {
      const { data: profile } = await supabase
        .from('profiles').select('rank_tier').eq('id', user.id).single()
      userRankTier = profile?.rank_tier ?? 'bronze'
    }

    let rows = []

    if (scope === 'friends') {
      rows = await getFriendsLeaderboard(user.id)
    } else if (scope === 'rank' && userRankTier) {
      rows = await getTierLeaderboard(userRankTier)
    } else if (period === 'weekly') {
      rows = await getWeeklyLeaderboard()
    } else if (period === 'monthly') {
      rows = await getMonthlyLeaderboard()
    } else {
      rows = await getAllTimeLeaderboard()
    }

    return NextResponse.json({ rows, period, scope }, { status: 200 })
  } catch (err) {
    console.error('[GET /api/leaderboard]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
