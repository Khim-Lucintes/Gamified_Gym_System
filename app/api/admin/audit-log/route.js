import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (authErr || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { data: profile } = await supabase
      .from('profiles').select('role').eq('id', user.id).single()
    if (!['admin', 'superadmin'].includes(profile?.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const page     = parseInt(searchParams.get('page') ?? '1', 10)
    const pageSize = parseInt(searchParams.get('pageSize') ?? '15', 10)
    const from = (page - 1) * pageSize
    const to   = from + pageSize - 1

    const { data, count, error } = await supabase
      .from('audit_log')
      .select('*, actor:actor_id(username)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ entries: data ?? [], total: count ?? 0 })
  } catch (err) {
    console.error('[GET /api/admin/audit-log]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
