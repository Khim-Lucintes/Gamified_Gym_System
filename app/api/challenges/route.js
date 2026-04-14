import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getLiveChallenges, getUserChallengeEntries } from '@/lib/repositories/challenge'

// GET — active challenges + user participation
export async function GET(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const [challenges, entries] = await Promise.all([
      getLiveChallenges(),
      getUserChallengeEntries(user.id),
    ])

    const entryMap = Object.fromEntries(entries.map(e => [e.challenge_id, e]))
    const enriched = challenges.map(c => ({ ...c, userEntry: entryMap[c.id] ?? null }))

    return NextResponse.json({ challenges: enriched }, { status: 200 })
  } catch (err) {
    console.error('[GET /api/challenges]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
