import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { followUser, unfollowUser } from '@/lib/repositories/social'

// POST — follow or unfollow based on `action` body field
export async function POST(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json().catch(() => ({}))
    const targetUserId = body.targetUserId
    const action       = body.action ?? 'follow'

    if (!targetUserId) return NextResponse.json({ error: 'targetUserId required' }, { status: 400 })
    if (targetUserId === user.id) return NextResponse.json({ error: 'Cannot follow yourself' }, { status: 400 })

    if (action === 'unfollow') {
      await unfollowUser(user.id, targetUserId)
    } else {
      await followUser(user.id, targetUserId)
    }

    return NextResponse.json({ success: true, action }, { status: 200 })
  } catch (err) {
    console.error('[POST /api/follow]', err.message)
    const status = err.message?.includes('Cannot follow') ? 400
      : err.message?.includes('duplicate') ? 409 : 500
    return NextResponse.json({ error: err.message }, { status })
  }
}

// DELETE — unfollow
export async function DELETE(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { targetUserId } = await request.json()
    if (!targetUserId) return NextResponse.json({ error: 'targetUserId required' }, { status: 400 })

    await unfollowUser(user.id, targetUserId)
    return NextResponse.json({ success: true }, { status: 200 })
  } catch (err) {
    console.error('[DELETE /api/follow]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
