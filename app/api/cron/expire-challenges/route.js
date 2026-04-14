import { NextResponse } from 'next/server'
import { expireOverdueChallenges } from '@/lib/repositories/challenge'

export async function POST(request) {
  const secret = request.headers.get('x-cron-secret')
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const result = await expireOverdueChallenges()
    return NextResponse.json({ ok: true, ...result }, { status: 200 })
  } catch (err) {
    console.error('[POST /api/cron/expire-challenges]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
