import { createClient } from '@/lib/supabase/server'
import { getWeeklyLeaderboard } from '@/lib/repositories/leaderboard'
import LeaderboardClient from './LeaderboardClient'

export const metadata = { title: 'Leaderboard — IronQuest' }

export default async function LeaderboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles').select('rank_tier, rank_sub').eq('id', user.id).single()

  const initialData = await getWeeklyLeaderboard().catch(() => [])

  return (
    <LeaderboardClient
      initialData={initialData}
      currentUserId={user.id}
      userRank={profile?.rank_tier ?? 'bronze'}
    />
  )
}
