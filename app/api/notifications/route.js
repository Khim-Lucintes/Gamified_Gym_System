import { createClient } from '@/lib/supabase/server'
import { getUserNotifications, getUnreadCount } from '@/lib/repositories/notification'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const [notifications, unreadCount] = await Promise.all([
      getUserNotifications(user.id, 5),
      getUnreadCount(user.id)
    ])

    return NextResponse.json({ notifications, unreadCount })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
