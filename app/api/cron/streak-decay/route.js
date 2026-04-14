import { NextResponse } from 'next/server'
import { decayExpiredStreaks } from '@/lib/repositories/admin'

export async function POST(request) {
  const secret = request.headers.get('x-cron-secret')
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const result = await decayExpiredStreaks()
    return NextResponse.json({ ok: true, ...result }, { status: 200 })
  } catch (err) {
    console.error('[POST /api/cron/streak-decay]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
