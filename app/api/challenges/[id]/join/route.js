import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { joinChallenge, getChallengeById, getChallengeEntry } from '@/lib/repositories/challenge'

export async function POST(request, { params }) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id: challengeId } = await params

    // Validate challenge exists and is live
    const challenge = await getChallengeById(challengeId)
    if (!challenge) return NextResponse.json({ error: 'Challenge not found' }, { status: 404 })
    if (challenge.status !== 'live') return NextResponse.json({ error: 'Challenge is not active' }, { status: 400 })

    // Check if already joined
    const existing = await getChallengeEntry(user.id, challengeId)
    if (existing) return NextResponse.json({ error: 'Already joined' }, { status: 409 })

    const entry = await joinChallenge(user.id, challengeId)
    return NextResponse.json({ entry }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/challenges/[id]/join]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
